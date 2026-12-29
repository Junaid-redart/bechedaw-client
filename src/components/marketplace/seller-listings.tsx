"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { PaginatedListings } from "@/lib/marketplace-types";
import { formatSellerListingDate, getSellerListingsRequestPath } from "@/lib/seller-listings-model";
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

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<PaginatedListings>(getSellerListingsRequestPath(page))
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
  }, [page, refreshKey]);

  function refreshListings() {
    setError("");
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
          <p className="empty-title">Your listings will appear here.</p>
          <p className="empty-copy">Create a listing to start the review process. Only approved listings are shown publicly.</p>
          <Link className="market-action market-action-primary" href="/dashboard/seller/listings/create">Create your first listing</Link>
        </div>
      )}
    </section>
  );
}
