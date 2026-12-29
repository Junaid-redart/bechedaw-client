export const ORDER_HISTORY_PAGE_SIZE = 12;

export type OrderStatusFilter = "all" | "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentStatusFilter = "all" | "unpaid" | "pending" | "paid" | "failed" | "cancelled" | "refunded";

export function getOrderHistoryRequestPath(
  mode: "buyer" | "seller",
  page: number,
  status: OrderStatusFilter,
  paymentStatus: PaymentStatusFilter,
): string {
  const params = new URLSearchParams({ page: String(page), limit: String(ORDER_HISTORY_PAGE_SIZE) });
  if (status !== "all") params.set("status", status);
  if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);
  return `${mode === "buyer" ? "/orders/mine" : "/orders/sales"}?${params.toString()}`;
}

export function hasOrderHistoryFilters(status: OrderStatusFilter, paymentStatus: PaymentStatusFilter): boolean {
  return status !== "all" || paymentStatus !== "all";
}
