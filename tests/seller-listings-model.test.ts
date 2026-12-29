import assert from "node:assert/strict";
import { test } from "node:test";
import { formatSellerListingDate, getSellerListingsRequestPath } from "../src/lib/seller-listings-model";

test("seller inventory requests a bounded backend page including all moderation states", () => {
  assert.equal(
    getSellerListingsRequestPath(3),
    "/listings/seller/mine?page=3&limit=12&status=all",
  );
});

test("seller inventory sends status and search filters to the owned-listings API", () => {
  assert.equal(
    getSellerListingsRequestPath(2, "rejected", " chair "),
    "/listings/seller/mine?page=2&limit=12&status=rejected&q=chair",
  );
});

test("seller inventory request falls back to page one for invalid page values", () => {
  assert.equal(getSellerListingsRequestPath(0), "/listings/seller/mine?page=1&limit=12&status=all");
  assert.equal(getSellerListingsRequestPath(Number.NaN), "/listings/seller/mine?page=1&limit=12&status=all");
});

test("seller listing creation date has a clear fallback for invalid API data", () => {
  assert.equal(formatSellerListingDate("invalid-date"), "Date unavailable");
  assert.notEqual(formatSellerListingDate("2026-12-28T00:00:00.000Z"), "Date unavailable");
});
