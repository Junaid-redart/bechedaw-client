import assert from "node:assert/strict";
import test from "node:test";
import { getListingPriceRangeError } from "../src/lib/listing-filter-validation";

test("listing price range accepts empty bounds and ordered values", () => {
  assert.equal(getListingPriceRangeError("", ""), null);
  assert.equal(getListingPriceRangeError("100", ""), null);
  assert.equal(getListingPriceRangeError("100", "250"), null);
  assert.equal(getListingPriceRangeError("0", "0"), null);
});

test("listing price range explains inverted or invalid bounds before a request", () => {
  assert.equal(getListingPriceRangeError("251", "250"), "Minimum price cannot be greater than maximum price.");
  assert.equal(getListingPriceRangeError("-1", "250"), "Enter valid non-negative price limits.");
});
