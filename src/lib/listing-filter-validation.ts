export function getListingPriceRangeError(minPrice: string, maxPrice: string): string | null {
  if (!minPrice.trim() || !maxPrice.trim()) return null;
  const minimum = Number(minPrice);
  const maximum = Number(maxPrice);
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum < 0 || maximum < 0) {
    return "Enter valid non-negative price limits.";
  }
  return minimum > maximum ? "Minimum price cannot be greater than maximum price." : null;
}

export function hasAppliedListingFilters(searchKey: string, initialCategoryId?: string): boolean {
  const params = new URLSearchParams(searchKey);
  params.delete("page");
  return Boolean(initialCategoryId) || params.size > 0;
}
