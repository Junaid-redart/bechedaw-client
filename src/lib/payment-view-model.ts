import type { PaymentTransaction } from "./payment-types";

export interface PaymentDetailRow {
  label: string;
  value: string;
}

const paymentStatusLabels: Record<PaymentTransaction["status"], string> = {
  pending: "Awaiting confirmation",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function formatAmount(amount: number): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function getAdminPaymentDetailRows(payment: PaymentTransaction): PaymentDetailRow[] {
  const rows: PaymentDetailRow[] = [
    { label: "Transaction ID", value: payment.transactionId },
    { label: "Order ID", value: payment.orderId },
    { label: "Buyer", value: payment.buyer?.name ?? payment.buyerId },
    { label: "Seller", value: payment.seller?.name ?? payment.sellerId },
    { label: "Amount", value: formatAmount(payment.amount) },
    { label: "Method", value: payment.method === "stripe" ? "Stripe Checkout" : payment.method },
    { label: "Payment status", value: paymentStatusLabels[payment.status] },
    { label: "Order status", value: payment.order?.status ?? "Order unavailable" },
    { label: "Created", value: formatDate(payment.createdAt) },
  ];

  if (payment.paidAt) rows.push({ label: "Paid", value: formatDate(payment.paidAt) });
  if (payment.refundStatus) rows.push({ label: "Refund status", value: payment.refundStatus });
  if (payment.refundedAt) rows.push({ label: "Refunded", value: formatDate(payment.refundedAt) });
  if (payment.lastFailureCode) rows.push({ label: "Last card attempt", value: payment.lastFailureCode });
  return rows;
}
