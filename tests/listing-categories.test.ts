import assert from "node:assert/strict";
import test from "node:test";
import { fetchListingCategories } from "../src/lib/listing-categories";

test("listing category loader requests current categories from the API", async () => {
  const categories = [{ id: "cat-1", name: "Furniture", description: "", image: null, isActive: true, createdAt: "2026-01-01" }];
  const paths: string[] = [];
  const result = await fetchListingCategories(async (path) => {
    paths.push(path);
    return { categories };
  });

  assert.deepEqual(paths, ["/categories"]);
  assert.equal(result, categories);
});

test("listing category loader preserves request failures for the retry state", async () => {
  const expected = new Error("Category service unavailable");
  await assert.rejects(fetchListingCategories(async () => { throw expected; }), expected);
});
