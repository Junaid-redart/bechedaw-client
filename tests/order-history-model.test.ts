import assert from "node:assert/strict";
import test from "node:test";
import { getOrderHistoryRequestPath, hasOrderHistoryFilters } from "../src/lib/order-history-model";

test("buyer and seller order histories request a bounded page", () => {
  assert.equal(getOrderHistoryRequestPath("buyer", 2, "all", "all"), "/orders/mine?page=2&limit=12");
  assert.equal(getOrderHistoryRequestPath("seller", 1, "all", "all"), "/orders/sales?page=1&limit=12");
});

test("order history filters are encoded into the owner-scoped request", () => {
  assert.equal(
    getOrderHistoryRequestPath("buyer", 1, "delivered", "paid"),
    "/orders/mine?page=1&limit=12&status=delivered&paymentStatus=paid",
  );
  assert.equal(hasOrderHistoryFilters("delivered", "all"), true);
  assert.equal(hasOrderHistoryFilters("all", "paid"), true);
  assert.equal(hasOrderHistoryFilters("all", "all"), false);
});
