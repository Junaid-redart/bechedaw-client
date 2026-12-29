export const SELLER_LISTING_PAGE_SIZE = 12;

export function getSellerListingsRequestPath(page: number): string {
  const safePage = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const params = new URLSearchParams({ page: String(safePage), limit: String(SELLER_LISTING_PAGE_SIZE), status: "all" });
  return `/listings/seller/mine?${params.toString()}`;
}
