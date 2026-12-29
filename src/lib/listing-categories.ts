import type { MarketplaceCategory } from "./marketplace-types";

export async function fetchListingCategories(
  request: (path: string) => Promise<{ categories: MarketplaceCategory[] }>,
): Promise<MarketplaceCategory[]> {
  const result = await request("/categories");
  return result.categories;
}
