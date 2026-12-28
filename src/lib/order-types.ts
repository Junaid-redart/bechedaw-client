import type { ListingCondition } from "./marketplace-types";

export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "cancelled" | "refunded";

export interface OrderParticipant {
  id: string;
  name: string;
  image: string | null;
  businessName: string | null;
  phone: string | null;
}

export interface MarketplaceOrder {
  id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  reviewSubmitted?: boolean;
  shippingAddress: string;
  listing: {
    title: string;
    images: string[];
    condition: ListingCondition;
    location: string;
    categoryName: string | null;
  };
  statusHistory?: Array<{ status: OrderStatus; at: string; actorId: string }>;
  createdAt: string;
  updatedAt: string;
  buyer: OrderParticipant | null;
  seller: OrderParticipant | null;
}

export interface BuyerOverview {
  totalOrders: number;
  totalAmountSpent: number;
  wishlistCount: number;
  recentOrders: MarketplaceOrder[];
  recentReviews: Array<{
    id: string;
    orderId: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    listing: { id: string; title: string };
  }>;
  monthlyOrdersAndSpend: DashboardMonthMetric[];
}

export interface DashboardMonthMetric {
  _id: string;
  label: string;
  orders: number;
  revenue: number;
  applications: number;
  approvals: number;
  listings: number;
}

export interface SellerOverview {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  soldListings: number;
  totalOrdersReceived: number;
  totalSalesRevenue: number;
  pendingShipments: number;
  recentOrders: MarketplaceOrder[];
  monthlyOrdersAndRevenue: DashboardMonthMetric[];
}

export interface ProfileRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "user" | "seller";
  sellerStatus: "none" | "pending" | "approved" | "rejected";
  phone?: string;
  address?: string;
  businessName?: string;
  businessDescription?: string;
}
