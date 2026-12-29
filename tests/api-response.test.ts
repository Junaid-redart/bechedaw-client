import assert from "node:assert/strict";
import { test } from "node:test";
import { parseApiResponsePayload } from "../src/lib/api-response";

test("API response parser accepts JSON payloads", () => {
  assert.deepEqual(parseApiResponsePayload('{"message":"ok"}'), { message: "ok" });
});

test("API response parser safely marks empty and malformed responses unreadable", () => {
  assert.equal(parseApiResponsePayload(""), undefined);
  assert.equal(parseApiResponsePayload("{not-json"), undefined);
});
