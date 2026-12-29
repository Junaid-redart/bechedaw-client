import assert from "node:assert/strict";
import test from "node:test";
import { getSellerRatingLabel, parseSellerRatingSummary } from "../src/lib/seller-rating-model";

test("seller rating summary accepts only a valid backend score and count", () => {
  assert.deepEqual(parseSellerRatingSummary({ rating: 4.3, reviewCount: 7 }), { rating: 4.3, reviewCount: 7 });
  assert.deepEqual(parseSellerRatingSummary({ rating: null, reviewCount: 0 }), { rating: null, reviewCount: 0 });
  assert.equal(parseSellerRatingSummary({ rating: 6, reviewCount: 2 }), null);
  assert.equal(parseSellerRatingSummary({ rating: 4, reviewCount: -1 }), null);
  assert.equal(parseSellerRatingSummary({ rating: null, reviewCount: 2 }), null);
});

test("seller rating labels distinguish no reviews and singular counts", () => {
  assert.equal(getSellerRatingLabel({ rating: null, reviewCount: 0 }), "No delivered buyer reviews yet.");
  assert.equal(getSellerRatingLabel({ rating: 5, reviewCount: 1 }), "5.0 average from 1 delivered buyer review");
});
