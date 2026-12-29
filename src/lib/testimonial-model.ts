export interface CommunityTestimonial {
  rating: number;
  comment: string;
  createdAt: string;
  listingTitle: string;
  reviewerName: string;
  sellerName: string;
}

export function parseTestimonialsResponse(value: unknown): CommunityTestimonial[] | null {
  if (!value || typeof value !== "object" || !Array.isArray((value as { items?: unknown }).items)) return null;
  const items = (value as { items: unknown[] }).items;
  if (!items.every((item) => {
    if (!item || typeof item !== "object") return false;
    const candidate = item as Record<string, unknown>;
    return Number.isInteger(candidate.rating) && (candidate.rating as number) >= 1 && (candidate.rating as number) <= 5 &&
      ["comment", "createdAt", "listingTitle", "reviewerName", "sellerName"].every((key) => typeof candidate[key] === "string") &&
      typeof candidate.createdAt === "string" && Number.isFinite(Date.parse(candidate.createdAt));
  })) return null;
  return items as CommunityTestimonial[];
}
