export type PaymentRecordStatus = "pending" | "paid" | "failed" | "cancelled" | "refunded";

export interface PaymentTransaction {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  transactionId: string;
  amount: number;
  currency: "bdt";
  method: "stripe";
  status: PaymentRecordStatus;
  refundStatus?: string;
  lastFailureCode?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
  refundedAt?: string;
  order: {
    id: string;
    listingTitle: string;
    status: string;
  } | null;
  buyer: { id: string; name: string } | null;
  seller: { id: string; name: string } | null;
}
