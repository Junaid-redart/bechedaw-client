export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus = "pending" | "approved" | "rejected" | "sold" | "active";

export interface MarketplaceCategory {
  id: string;
  name: string;
  description: string;
  image: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface MarketplaceListing {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  condition: ListingCondition;
  location: string;
  status: ListingStatus;
  isFeatured: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; image: string | null } | null;
  seller: { id: string; name: string; businessName: string | null; image: string | null } | null;
}

export interface PaginatedListings {
  items: MarketplaceListing[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
}
