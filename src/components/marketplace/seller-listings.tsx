"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { PaginatedListings } from "@/lib/marketplace-types";
import { formatSellerListingDate, getSellerListingsRequestPath, type SellerListingStatusFilter } from "@/lib/seller-listings-model";
import { formatPrice } from "./listing-card";

const statusLabels: Record<string, string> = {
  pending: "Awaiting review",
  approved: "Approved",
  rejected: "Rejected",
  sold: "Sold",
  active: "Active",
};

export function SellerListings() {
  const [result, setResult] = useState<PaginatedListings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<SellerListingStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<PaginatedListings>(getSellerListingsRequestPath(page, status, appliedSearch))
      .then((response) => {
        if (active) {
          setResult(response);
          if (response.pagination.page !== page) setPage(response.pagination.page);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Your listings could not be loaded.");
          setResult(null);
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
  }, [appliedSearch, page, refreshKey, status]);

  function refreshListings() {
    setError("");
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
    setIsLoading(true);
  }

  function clearFilters() {
    setStatus("all");
    setSearch("");
    setAppliedSearch("");
    setPage(1);
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  async function deleteListing(id: string, title: string) {
    if (!window.confirm(`Remove "${title}" from the marketplace?`)) {
      return;
    }
    setDeletingId(id);
    setError("");
    try {
      await authenticatedApiRequest<void>(`/listings/${id}`, { method: "DELETE" });
      refreshListings();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The listing could not be removed.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <section className="seller-listing-manager">
      <div className="market-manager-heading">
        <div>
          <p className="eyebrow">Your inventory</p>
          <h2>My listings</h2>
        </div>
        <Link className="market-action market-action-primary" href="/dashboard/seller/listings/create">Create listing</Link>
      </div>

      <form aria-label="Filter your listings" className="seller-listing-filters" onSubmit={applyFilters}>
        <label className="market-field" htmlFor="seller-listing-search">
          <span>Search inventory</span>
          <input id="seller-listing-search" maxLength={120} onChange={(event) => setSearch(event.target.value)} placeholder="Title or description" value={search} />
        </label>
        <label className="market-field" htmlFor="seller-listing-status">
          <span>Listing status</span>
          <select id="seller-listing-status" onChange={(event) => { setStatus(event.target.value as SellerListingStatusFilter); setPage(1); setIsLoading(true); }} value={status}>
            <option value="all">All statuses</option>
            <option value="pending">Awaiting review</option>
            <option value="approved">Approved</option>
            <option value="active">Active</option>
            <option value="rejected">Rejected</option>
            <option value="sold">Sold</option>
          </select>
        </label>
        <div className="seller-listing-filter-actions">
          <button className="market-action market-action-primary" type="submit">Search</button>
          {status !== "all" || appliedSearch ? <button className="market-action" onClick={clearFilters} type="button">Clear filters</button> : null}
        </div>
      </form>

      {error ? (
        <div className="market-message market-message-error" role="alert">
          <span>{error}</span>
          <button className="market-action" onClick={refreshListings} type="button">Try again</button>
        </div>
      ) : isLoading ? (
        <div aria-label="Loading your listings" className="market-listing-grid">
          {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="market-category-skeleton" key={index} />)}
        </div>
      ) : result?.items.length ? (
        <>
        <div className="market-management-list">
          {result.items.map((listing) => (
            <article className="market-management-card" key={listing.id}>
              <div className="market-management-copy">
                <span className={`market-status market-status-${listing.status}`}>{statusLabels[listing.status] ?? listing.status}</span>
                <h3>{listing.title}</h3>
                <p>{formatPrice(listing.price)} · {listing.category?.name ?? "Category unavailable"} · {listing.views.toLocaleString()} views · Listed {formatSellerListingDate(listing.createdAt)}</p>
                {listing.status === "rejected" ? <small>This listing was not approved. Update it and submit it for review again.</small> : null}
                {listing.status === "pending" ? <small>It will appear publicly only after admin approval.</small> : null}
              </div>
              <div className="market-management-actions">
                {listing.status !== "sold" ? <Link className="market-action" href={`/dashboard/seller/listings/${listing.id}/edit`}>Edit</Link> : null}
                {listing.status !== "sold" ? (
                  <button
                    className="market-action market-action-danger"
                    disabled={deletingId === listing.id}
                    onClick={() => void deleteListing(listing.id, listing.title)}
                    type="button"
                  >
                    {deletingId === listing.id ? "Removing…" : "Remove"}
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
        {result.pagination.totalPages > 1 ? (
          <nav aria-label="Seller listing pages" className="market-pagination">
            <button
              className="market-action"
              disabled={!result.pagination.hasPreviousPage}
              onClick={() => { setIsLoading(true); setPage((current) => current - 1); }}
              type="button"
            >Previous</button>
            <span>Page {result.pagination.page} of {result.pagination.totalPages} · {result.pagination.total} listings</span>
            <button
              className="market-action"
              disabled={!result.pagination.hasNextPage}
              onClick={() => { setIsLoading(true); setPage((current) => current + 1); }}
              type="button"
            >Next</button>
          </nav>
        ) : null}
        </>
      ) : (
        <div className="inventory-empty">
          <p className="empty-title">{status !== "all" || appliedSearch ? "No listings match these filters." : "Your listings will appear here."}</p>
          <p className="empty-copy">{status !== "all" || appliedSearch ? "Try another title or status, or clear the filters." : "Create a listing to start the review process. Only approved listings are shown publicly."}</p>
          {status !== "all" || appliedSearch
            ? <button className="market-action" onClick={clearFilters} type="button">Clear filters</button>
            : <Link className="market-action market-action-primary" href="/dashboard/seller/listings/create">Create your first listing</Link>}
        </div>
      )}
    </section>
  );
}
