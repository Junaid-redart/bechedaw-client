import type { PaginatedListings } from "./marketplace-types";

/**
 * Prefer editorially featured listings, then fill the homepage from the same
 * public listings endpoint when none are featured. The server owns visibility
 * rules, so this fallback can only return listings already public to buyers.
 */
export async function fetchHomepageListings(
  request: (path: string) => Promise<PaginatedListings>,
): Promise<PaginatedListings> {
  const featured = await request("/listings?featured=true&limit=4");
  if (featured.items.length > 0) return featured;
  return request("/listings?limit=4");
}
