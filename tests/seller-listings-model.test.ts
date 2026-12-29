import assert from "node:assert/strict";
import { test } from "node:test";
import { getSellerListingsRequestPath } from "../src/lib/seller-listings-model";

test("seller inventory requests a bounded backend page including all moderation states", () => {
  assert.equal(
    getSellerListingsRequestPath(3),
    "/listings/seller/mine?page=3&limit=12&status=all",
  );
});

test("seller inventory request falls back to page one for invalid page values", () => {
  assert.equal(getSellerListingsRequestPath(0), "/listings/seller/mine?page=1&limit=12&status=all");
  assert.equal(getSellerListingsRequestPath(Number.NaN), "/listings/seller/mine?page=1&limit=12&status=all");
});
