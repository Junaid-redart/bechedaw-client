"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ListingCard, ListingCardSkeleton } from "./listing-card";
import { publicApiRequest } from "@/lib/public-api";
import type { MarketplaceCategory, PaginatedListings } from "@/lib/marketplace-types";
import { getListingPriceRangeError, hasAppliedListingFilters } from "@/lib/listing-filter-validation";
import { fetchListingCategories } from "@/lib/listing-categories";

type Props = {
  initialCategoryId?: string;
};

const emptyResult: PaginatedListings = {
  items: [],
  pagination: {
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  },
};

export function ListingsExplorer({ initialCategoryId }: Props) {
  return (
    <Suspense fallback={<ListingsSkeleton />}>
      <ListingsExplorerWithSearch initialCategoryId={initialCategoryId} />
    </Suspense>
  );
}

function ListingsExplorerWithSearch({ initialCategoryId }: Props) {
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  return (
    <ListingsExplorerContent
      initialCategoryId={initialCategoryId}
      initialSearchKey={searchKey}
      key={`${searchKey}:${initialCategoryId ?? ""}`}
    />
  );
}

function ListingsExplorerContent({
  initialCategoryId,
  initialSearchKey,
}: Props & { initialSearchKey: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [results, setResults] = useState<PaginatedListings>(emptyResult);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [categoriesError, setCategoriesError] = useState("");
  const [categoryRetryKey, setCategoryRetryKey] = useState(0);
  const [filters, setFilters] = useState(() => {
    const query = new URLSearchParams(initialSearchKey);
    return {
      q: query.get("q") ?? "",
      categoryId: query.get("categoryId") ?? initialCategoryId ?? "",
      minPrice: query.get("minPrice") ?? "",
      maxPrice: query.get("maxPrice") ?? "",
      condition: query.get("condition") ?? "",
      location: query.get("location") ?? "",
      sort: query.get("sort") ?? "newest",
    };
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const searchKey = initialSearchKey;
  const hasAppliedFilters = hasAppliedListingFilters(searchKey, initialCategoryId);

  useEffect(() => {
    let active = true;
    fetchListingCategories(publicApiRequest<{ categories: MarketplaceCategory[] }>)
      .then((available) => {
        if (active) {
          setCategories(available);
          setCategoriesError("");
        }
      })
      .catch(() => {
        if (active) {
          setCategoriesError("Active categories could not be loaded. Search by another filter or try again later.");
        }
      });
    return () => {
      active = false;
    };
  }, [categoryRetryKey]);

  function retryCategories() {
    setCategoriesError("");
    setCategoryRetryKey((current) => current + 1);
  }

  useEffect(() => {
    let active = true;
    const requestParams = new URLSearchParams(searchKey);
    if (initialCategoryId && !requestParams.has("categoryId")) {
      requestParams.set("categoryId", initialCategoryId);
    }
    publicApiRequest<PaginatedListings>(`/listings${requestParams.toString() ? `?${requestParams}` : ""}`)
      .then((result) => {
        if (active) {
          setResults(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Listings could not be loaded.");
          setResults(emptyResult);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [initialCategoryId, retryKey, searchKey]);

  function navigateTo(params: URLSearchParams) {
    const search = params.toString();
    router.push(search ? `${pathname}?${search}` : pathname);
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validationError = getListingPriceRangeError(filters.minPrice, filters.maxPrice);
    if (validationError) {
      setFilterError(validationError);
      return;
    }
    setFilterError("");
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value.trim()) {
        params.set(key, value.trim());
      }
    }
    if (initialCategoryId && !params.has("categoryId")) {
      params.set("categoryId", initialCategoryId);
    }
    params.delete("page");
    navigateTo(params);
  }

  function updatePriceFilter(field: "minPrice" | "maxPrice", value: string) {
    const nextFilters = { ...filters, [field]: value };
    setFilters(nextFilters);
    setFilterError(getListingPriceRangeError(nextFilters.minPrice, nextFilters.maxPrice) ?? "");
  }

  function changePage(page: number) {
    const params = new URLSearchParams(searchKey);
    params.set("page", String(page));
    navigateTo(params);
  }

  function clearFilters() {
    router.push(initialCategoryId ? "/browse" : pathname);
  }

  function retryListings() {
    setError("");
    setIsLoading(true);
    setRetryKey((current) => current + 1);
  }

  return (
    <div className="marketplace-layout">
      <form className="market-filter-panel" onSubmit={applyFilters}>
        <div className="market-filter-heading">
          <div>
            <p className="eyebrow"><SlidersHorizontal aria-hidden="true" size={15} /> Refine your search</p>
            <p>Find something that fits.</p>
          </div>
          <button aria-label="Clear filters" className="market-clear-button" onClick={clearFilters} type="button">
            <X aria-hidden="true" size={16} /> Clear
          </button>
        </div>
        {categoriesError ? (
          <div className="market-filter-warning" role="status">
            <span>{categoriesError}</span>
            <button className="market-action" onClick={retryCategories} type="button">Retry categories</button>
          </div>
        ) : null}
        <label className="market-field market-field-search">
          <span>Search listings</span>
          <span className="market-search-input">
            <Search aria-hidden="true" size={17} />
            <input
              maxLength={120}
              onChange={(event) => setFilters({ ...filters, q: event.target.value })}
              placeholder="Title or description"
              type="search"
              value={filters.q}
            />
          </span>
        </label>
        <div className="market-filter-grid">
          <label className="market-field">
            <span>Category</span>
            <select onChange={(event) => setFilters({ ...filters, categoryId: event.target.value })} value={filters.categoryId}>
              <option value="">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="market-field">
            <span>Condition</span>
            <select onChange={(event) => setFilters({ ...filters, condition: event.target.value })} value={filters.condition}>
              <option value="">Any condition</option>
              <option value="new">New</option>
              <option value="like-new">Like new</option>
              <option value="used">Used</option>
              <option value="refurbished">Refurbished</option>
            </select>
          </label>
          <label className="market-field">
            <span>Minimum price (BDT)</span>
            <input
              min="0"
              aria-invalid={Boolean(filterError)}
              onChange={(event) => updatePriceFilter("minPrice", event.target.value)}
              placeholder="0"
              step="0.01"
              type="number"
              value={filters.minPrice}
            />
          </label>
          <label className="market-field">
            <span>Maximum price (BDT)</span>
            <input
              min="0"
              aria-invalid={Boolean(filterError)}
              onChange={(event) => updatePriceFilter("maxPrice", event.target.value)}
              placeholder="Any"
              step="0.01"
              type="number"
              value={filters.maxPrice}
            />
          </label>
          <label className="market-field">
            <span>Location</span>
            <input
              maxLength={120}
              onChange={(event) => setFilters({ ...filters, location: event.target.value })}
              placeholder="City or area"
              value={filters.location}
            />
          </label>
          <label className="market-field">
            <span>Sort by</span>
            <select onChange={(event) => setFilters({ ...filters, sort: event.target.value })} value={filters.sort}>
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="popularity">Most viewed</option>
            </select>
          </label>
        </div>
        {filterError ? <p className="market-message market-message-error" role="alert">{filterError}</p> : null}
        <div className="market-filter-actions">
          <button className="market-action market-action-primary" type="submit">Apply filters</button>
          {hasAppliedFilters ? <button className="market-action" onClick={clearFilters} type="button">Clear filters</button> : null}
        </div>
      </form>

      <section aria-live="polite" className="market-results">
        <div className="market-results-heading">
          <div>
            <p className="eyebrow">Community finds</p>
            <h2>{results.pagination.total} {results.pagination.total === 1 ? "listing" : "listings"}</h2>
          </div>
          {results.pagination.totalPages > 1 ? (
            <p className="market-page-count">Page {results.pagination.page} of {results.pagination.totalPages}</p>
          ) : null}
        </div>

        {error ? (
          <div className="market-message market-message-error" role="alert">
            <p>{error}</p>
            <button className="market-action" onClick={retryListings} type="button">Try again</button>
          </div>
        ) : isLoading ? (
          <ListingsSkeleton />
        ) : results.items.length === 0 ? (
          <div className="inventory-empty">
            <div className="empty-mark"><Search aria-hidden="true" size={21} /></div>
            <p className="empty-title">No listings match just yet.</p>
            <p className="empty-copy">Try adjusting your search, or check back as more approved finds are added.</p>
          </div>
        ) : (
          <>
            <div className="market-listing-grid">
              {results.items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
            </div>
            <nav aria-label="Listing pages" className="market-pagination">
              <button
                className="market-action"
                disabled={!results.pagination.hasPreviousPage}
                onClick={() => changePage(results.pagination.page - 1)}
                type="button"
              >
                Previous
              </button>
              <span>Page {results.pagination.page} of {results.pagination.totalPages}</span>
              <button
                className="market-action"
                disabled={!results.pagination.hasNextPage}
                onClick={() => changePage(results.pagination.page + 1)}
                type="button"
              >
                Next
              </button>
            </nav>
          </>
        )}
      </section>
    </div>
  );
}

function ListingsSkeleton() {
  return (
    <div aria-label="Loading listings" className="market-listing-grid">
      {Array.from({ length: 4 }, (_, index) => <ListingCardSkeleton key={index} />)}
    </div>
  );
}
