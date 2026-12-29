import assert from "node:assert/strict";
import { test } from "node:test";
import { getAdminPaymentDetailRows, getAdminTransactionsRequestPath } from "../src/lib/payment-view-model";
import type { PaymentTransaction } from "../src/lib/payment-types";

const payment: PaymentTransaction = {
  id: "payment-1",
  orderId: "order-1",
  buyerId: "buyer-1",
  sellerId: "seller-1",
  transactionId: "cs_test_123",
  amount: 1250,
  currency: "bdt",
  method: "stripe",
  status: "refunded",
  refundStatus: "succeeded",
  lastFailureCode: "card_declined",
  createdAt: "2026-12-28T12:00:00.000Z",
  updatedAt: "2026-12-29T12:00:00.000Z",
  paidAt: "2026-12-28T12:05:00.000Z",
  refundedAt: "2026-12-29T12:00:00.000Z",
  order: { id: "order-1", listingTitle: "Used camera", status: "refunded" },
  buyer: { id: "buyer-1", name: "Buyer One" },
  seller: { id: "seller-1", name: "Seller One" },
};

test("admin payment details include transaction participants, trusted amount, method and states", () => {
  const rows = getAdminPaymentDetailRows(payment);
  const details = Object.fromEntries(rows.map(({ label, value }) => [label, value]));

  assert.equal(details["Transaction ID"], "cs_test_123");
  assert.equal(details["Order ID"], "order-1");
  assert.equal(details.Buyer, "Buyer One");
  assert.equal(details.Seller, "Seller One");
  assert.match(details.Amount, /1,250/);
  assert.equal(details.Method, "Stripe Checkout");
  assert.equal(details["Payment status"], "Refunded");
  assert.equal(details["Order status"], "refunded");
  assert.equal(details["Refund status"], "succeeded");
  assert.equal(details["Last card attempt"], "card_declined");
});

test("admin payment details mark unavailable order data and invalid dates safely", () => {
  const rows = getAdminPaymentDetailRows({
    ...payment,
    order: null,
    buyer: null,
    seller: null,
    createdAt: "invalid-date",
    paidAt: undefined,
    refundedAt: undefined,
    refundStatus: undefined,
    lastFailureCode: undefined,
  });
  const details = Object.fromEntries(rows.map(({ label, value }) => [label, value]));

  assert.equal(details.Buyer, "buyer-1");
  assert.equal(details.Seller, "seller-1");
  assert.equal(details["Order status"], "Order unavailable");
  assert.equal(details.Created, "Date unavailable");
  assert.equal("Refund status" in details, false);
});

test("admin transaction search requests a bounded backend page with active filters", () => {
  assert.equal(
    getAdminTransactionsRequestPath(2, "paid", " cs_test_123 "),
    "/payments/admin?page=2&limit=20&status=paid&search=cs_test_123",
  );
  assert.equal(
    getAdminTransactionsRequestPath(0, "all", "  "),
    "/payments/admin?page=1&limit=20",
  );
});
