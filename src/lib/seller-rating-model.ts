export interface SellerRatingSummary {
  rating: number | null;
  reviewCount: number;
}

export function parseSellerRatingSummary(value: unknown): SellerRatingSummary | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.rating !== null && (typeof candidate.rating !== "number" || candidate.rating < 1 || candidate.rating > 5)) return null;
  if (!Number.isInteger(candidate.reviewCount) || (candidate.reviewCount as number) < 0) return null;
  if (candidate.rating === null && candidate.reviewCount !== 0) return null;
  if (typeof candidate.rating === "number" && candidate.reviewCount === 0) return null;
  return { rating: candidate.rating as number | null, reviewCount: candidate.reviewCount as number };
}

export function getSellerRatingLabel(summary: SellerRatingSummary): string {
  if (summary.rating === null) return "No delivered buyer reviews yet.";
  const countLabel = summary.reviewCount === 1 ? "review" : "reviews";
  return `${summary.rating.toFixed(1)} average from ${summary.reviewCount} delivered buyer ${countLabel}`;
}
