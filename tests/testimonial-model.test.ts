import assert from "node:assert/strict";
import test from "node:test";
import { parseTestimonialsResponse } from "../src/lib/testimonial-model";

const item = {
  rating: 5,
  comment: "A useful and accurate purchase.",
  createdAt: "2026-12-01T12:00:00.000Z",
  listingTitle: "Desk lamp",
  reviewerName: "Buyer",
  sellerName: "Seller",
};

test("community testimonials accept the real public response fields", () => {
  assert.deepEqual(parseTestimonialsResponse({ items: [item] }), [item]);
  assert.deepEqual(parseTestimonialsResponse({ items: [] }), []);
});

test("community testimonials reject malformed ratings, dates, and response shapes", () => {
  assert.equal(parseTestimonialsResponse(null), null);
  assert.equal(parseTestimonialsResponse({ entries: [item] }), null);
  assert.equal(parseTestimonialsResponse({ items: [{ ...item, rating: 6 }] }), null);
  assert.equal(parseTestimonialsResponse({ items: [{ ...item, createdAt: "not a date" }] }), null);
});
