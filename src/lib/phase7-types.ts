import type { OrderStatus, PaymentStatus } from "./order-types";
import type { ListingStatus } from "./marketplace-types";

export interface PageInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface PageResult<T> {
  items: T[];
  pagination: PageInfo;
}

export interface MarketplaceReview {
  id: string;
  orderId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  removedAt: string | null;
  removalReason?: string;
  reviewer: { id: string; name: string; email?: string } | null;
  seller: { id: string; name: string; businessName: string | null } | null;
  listing: { id: string; title: string };
  order: { status: OrderStatus | "unavailable"; amount: number };
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user" | "seller";
  sellerStatus: "none" | "pending" | "approved" | "rejected";
  sellerApplicationStatus: "pending" | "approved" | "rejected" | null;
  isBanned: boolean;
  image: string | null;
  businessName: string | null;
  orderCount: number;
  createdAt: string | null;
}

export interface AdminOrderSummary {
  id: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  listingTitle: string;
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface AdminUserDetails extends Omit<AdminUserSummary, "image" | "businessName" | "orderCount"> {
  image: string | null;
  phone: string | null;
  address: string | null;
  businessName: string | null;
  businessDescription: string | null;
  orderCount: number;
  recentOrders: Array<{
    id: string;
    title: string;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    amount: number;
    createdAt: string;
  }>;
}

export interface AdminSellerSummary {
  id: string;
  name: string;
  email: string;
  role: "user" | "seller";
  sellerStatus: "none" | "pending" | "approved" | "rejected";
  isBanned: boolean;
  businessName: string | null;
  application: {
    status: "pending" | "approved" | "rejected";
    businessName: string;
    businessDescription: string;
    createdAt: string;
    reviewedAt: string | null;
    hasDocument: boolean;
  } | null;
  listingCount: number;
  orderCount: number;
  createdAt: string | null;
}

export interface AdminSellerDetails {
  id: string;
  name: string;
  email: string;
  role: "user" | "seller";
  sellerStatus: "none" | "pending" | "approved" | "rejected";
  isBanned: boolean;
  businessName: string | null;
  businessDescription: string | null;
  application: {
    status: "pending" | "approved" | "rejected";
    createdAt: string;
    reviewedAt: string | null;
    hasDocument: boolean;
  } | null;
  listings: Array<{
    id: string;
    title: string;
    price: number;
    status: ListingStatus;
    isFeatured: boolean;
    deleted: boolean;
    createdAt: string;
  }>;
  sales: Array<{
    id: string;
    title: string;
    amount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    createdAt: string;
  }>;
}
