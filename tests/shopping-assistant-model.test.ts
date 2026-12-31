import assert from "node:assert/strict";
import { test } from "node:test";
import { hasAssistantSearchResults, requestAssistantAnswer, type AssistantApiResponse } from "../src/lib/shopping-assistant-model";

test("assistant request sends the natural-language prompt and bounded conversation history to the backend", async () => {
  let path = "";
  let init: RequestInit | undefined;
  let options: { timeoutMs?: number } | undefined;
  const expected: AssistantApiResponse = { answer: "No matching listing.", recommendations: [], categorySuggestions: [] };
  const request = async <T>(requestPath: string, requestInit?: RequestInit, requestOptions?: { timeoutMs?: number }): Promise<T> => {
    path = requestPath;
    init = requestInit;
    options = requestOptions;
    return expected as T;
  };

  const result = await requestAssistantAnswer("used camera in Dhaka", [{ role: "user", content: "under 20000 BDT" }], request);
  assert.equal(path, "/assistant");
  assert.equal(init?.method, "POST");
  assert.deepEqual(JSON.parse(String(init?.body)), {
    message: "used camera in Dhaka",
    history: [{ role: "user", content: "under 20000 BDT" }],
  });
  assert.equal(options?.timeoutMs, 150_000);
  assert.deepEqual(result, expected);
});

test("assistant API failures remain failures and are available to the retry UI", async () => {
  const request = async <T>(): Promise<T> => { throw new Error("Assistant temporarily unavailable."); };
  await assert.rejects(requestAssistantAnswer("Find a camera", [], request), /temporarily unavailable/);
});

test("assistant listing state is derived only from canonical API recommendations", () => {
  const empty: AssistantApiResponse = { answer: "No match.", recommendations: [], categorySuggestions: [] };
  const found: AssistantApiResponse = {
    answer: "One eligible listing was found.",
    recommendations: [{
      id: "listing-1",
      href: "/listings/listing-1",
      title: "Used camera",
      price: 18000,
      condition: "good",
      location: "Dhaka",
      category: "Cameras",
      sellerName: "Seller",
    }],
    categorySuggestions: [],
  };
  assert.equal(hasAssistantSearchResults(empty), false);
  assert.equal(hasAssistantSearchResults(found), true);
  assert.equal(found.recommendations[0]?.href, "/listings/listing-1");
  assert.equal(found.recommendations[0]?.price, 18000);
});
