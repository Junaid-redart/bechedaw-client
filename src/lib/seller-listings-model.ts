export const SELLER_LISTING_PAGE_SIZE = 12;

export type SellerListingStatusFilter = "all" | "pending" | "approved" | "rejected" | "sold" | "active";

export function getSellerListingsRequestPath(page: number, status: SellerListingStatusFilter = "all", search = ""): string {
  const safePage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const params = new URLSearchParams({ page: String(safePage), limit: String(SELLER_LISTING_PAGE_SIZE), status });
  if (search.trim()) params.set("q", search.trim());
  return `/listings/seller/mine?${params.toString()}`;
}

export function formatSellerListingDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(date);
}
