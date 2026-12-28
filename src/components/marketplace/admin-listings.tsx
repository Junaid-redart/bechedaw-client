"use client";

import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { PaginatedListings, ListingStatus } from "@/lib/marketplace-types";
import { formatPrice } from "./listing-card";

type ModerationFilter = "all" | ListingStatus;
type ListingSort = "newest" | "price-asc" | "price-desc" | "popularity";

const statusLabels: Record<string, string> = {
  pending: "Awaiting review",
  approved: "Approved",
  rejected: "Rejected",
  sold: "Sold",
  active: "Active",
};

export function AdminListings() {
  const [results, setResults] = useState<PaginatedListings | null>(null);
  const [status, setStatus] = useState<ModerationFilter>("pending");
  const [sort, setSort] = useState<ListingSort>("newest");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [savingId, setSavingId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ status, sort, page: String(page), limit: "12" });
    if (appliedSearch) {
      params.set("q", appliedSearch);
    }
    authenticatedApiRequest<PaginatedListings>(`/listings/admin?${params}`)
      .then((response) => {
        if (active) {
          setResults(response);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "The moderation queue could not be loaded.");
          setResults(null);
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
  }, [appliedSearch, page, refreshKey, sort, status]);

  function refreshListings() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setPage(1);
    setAppliedSearch(search.trim());
    setRefreshKey((current) => current + 1);
  }

  async function moderate(id: string, title: string, nextStatus: "approved" | "rejected") {
    const decision = nextStatus === "approved" ? "Approve" : "Reject";
    if (!window.confirm(`${decision} "${title}"?`)) {
      return;
    }
    setSavingId(id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/listings/${id}/moderation`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setNotice(`Listing ${nextStatus}.`);
      refreshListings();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The moderation decision could not be saved.");
    } finally {
      setSavingId("");
    }
  }

  async function toggleFeatured(id: string, isFeatured: boolean) {
    setSavingId(id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/listings/${id}/featured`, {
        method: "PATCH",
        body: JSON.stringify({ isFeatured: !isFeatured }),
      });
      setNotice(`Listing ${isFeatured ? "unfeatured" : "featured"}.`);
      refreshListings();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The featured status could not be updated.");
    } finally {
      setSavingId("");
    }
  }

  async function removeListing(id: string, title: string) {
    if (!window.confirm(`Remove "${title}" from the marketplace?`)) {
      return;
    }
    setSavingId(id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest<void>(`/listings/admin/${id}`, { method: "DELETE" });
      setNotice("Listing removed from public browse. Order history was preserved.");
      refreshListings();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The listing could not be removed.");
    } finally {
      setSavingId("");
    }
  }

  return (
    <section className="market-admin-manager">
      <div className="market-manager-heading">
        <div>
          <p className="eyebrow">Marketplace oversight</p>
          <h2>Listing moderation</h2>
        </div>
      </div>
      <div className="market-admin-filters">
        <label className="market-field" htmlFor="admin-listing-status">
          <span>Moderation status</span>
          <select
            id="admin-listing-status"
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setStatus(event.target.value as ModerationFilter);
            }}
            value={status}
          >
            <option value="pending">Awaiting review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="sold">Sold</option>
            <option value="active">Active</option>
            <option value="all">All available listings</option>
          </select>
        </label>
        <label className="market-field" htmlFor="admin-listing-sort">
          <span>Sort results</span>
          <select
            id="admin-listing-sort"
            onChange={(event) => {
              setIsLoading(true);
              setPage(1);
              setSort(event.target.value as ListingSort);
            }}
            value={sort}
          >
            <option value="newest">Newest first</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="popularity">Most viewed</option>
          </select>
        </label>
        <form className="market-admin-search" onSubmit={applySearch}>
          <label className="market-field" htmlFor="admin-listing-search">
            <span>Search title or description</span>
            <input id="admin-listing-search" maxLength={120} onChange={(event) => setSearch(event.target.value)} value={search} />
          </label>
          <button className="market-action market-action-primary" type="submit">Search</button>
        </form>
      </div>

      {notice ? <div className="phase7-toast" role="status">{notice}</div> : null}
      {error ? (
        <div className="market-message market-message-error" role="alert">
          <span>{error}</span>
          <button className="market-action" onClick={refreshListings} type="button">Try again</button>
        </div>
      ) : isLoading ? (
        <div aria-label="Loading moderation queue" className="market-listing-grid">
          {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="market-category-skeleton" key={index} />)}
        </div>
      ) : results?.items.length ? (
        <>
          <div className="market-management-list">
            {results.items.map((listing) => (
              <article className="market-management-card" key={listing.id}>
                <div className="market-management-copy">
                  <span className={`market-status market-status-${listing.status}`}>{statusLabels[listing.status] ?? listing.status}</span>
                  <h3>{listing.title}</h3>
                  <p>{formatPrice(listing.price)} · {listing.category?.name ?? "Category unavailable"} · {listing.location}</p>
                  <small>Seller: {listing.seller?.businessName || listing.seller?.name || "Seller unavailable"} · {listing.views.toLocaleString()} views</small>
                  <p className="market-management-description">{listing.description}</p>
                </div>
                <div className="market-management-actions">
                  {listing.status === "pending" ? (
                    <>
                      <button className="market-action market-action-primary" disabled={savingId === listing.id} onClick={() => void moderate(listing.id, listing.title, "approved")} type="button">Approve</button>
                      <button className="market-action market-action-danger" disabled={savingId === listing.id} onClick={() => void moderate(listing.id, listing.title, "rejected")} type="button">Reject</button>
                    </>
                  ) : null}
                  {listing.status === "approved" ? (
                    <button className="market-action" disabled={savingId === listing.id} onClick={() => void toggleFeatured(listing.id, listing.isFeatured)} type="button">
                      {listing.isFeatured ? "Unfeature" : "Feature"}
                    </button>
                  ) : null}
                  <button className="market-action market-action-danger" disabled={savingId === listing.id} onClick={() => void removeListing(listing.id, listing.title)} type="button">Remove</button>
                </div>
              </article>
            ))}
          </div>
          {results.pagination.totalPages > 1 ? (
            <nav aria-label="Moderation queue pages" className="market-pagination">
              <button className="market-action" disabled={!results.pagination.hasPreviousPage} onClick={() => { setIsLoading(true); setPage(page - 1); }} type="button">Previous</button>
              <span>Page {results.pagination.page} of {results.pagination.totalPages}</span>
              <button className="market-action" disabled={!results.pagination.hasNextPage} onClick={() => { setIsLoading(true); setPage(page + 1); }} type="button">Next</button>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="inventory-empty">
          <p className="empty-title">No listings in this queue.</p>
          <p className="empty-copy">New seller submissions will appear here for review.</p>
        </div>
      )}
    </section>
  );
}
