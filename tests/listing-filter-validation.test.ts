import assert from "node:assert/strict";
import test from "node:test";
import { getListingPriceRangeError, hasAppliedListingFilters } from "../src/lib/listing-filter-validation";

test("listing price range accepts empty bounds and ordered values", () => {
  assert.equal(getListingPriceRangeError("", ""), null);
  assert.equal(getListingPriceRangeError("100", ""), null);
  assert.equal(getListingPriceRangeError("100", "250"), null);
  assert.equal(getListingPriceRangeError("0", "0"), null);
});

test("applied filters can be cleared while a page-only query is not a filter", () => {
  assert.equal(hasAppliedListingFilters("q=chair&page=2"), true);
  assert.equal(hasAppliedListingFilters("page=2"), false);
  assert.equal(hasAppliedListingFilters("", "furniture"), true);
});

test("listing price range explains inverted or invalid bounds before a request", () => {
  assert.equal(getListingPriceRangeError("251", "250"), "Minimum price cannot be greater than maximum price.");
  assert.equal(getListingPriceRangeError("-1", "250"), "Enter valid non-negative price limits.");
});
