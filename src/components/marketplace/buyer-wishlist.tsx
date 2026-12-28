"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceListing } from "@/lib/marketplace-types";
import { formatPrice } from "./listing-card";

type WishlistResult = {
  items: MarketplaceListing[];
  unavailableListingIds: string[];
  count: number;
};

export function BuyerWishlist() {
  const [wishlist, setWishlist] = useState<WishlistResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<WishlistResult>("/wishlist")
      .then((result) => {
        if (active) {
          setWishlist(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Your wishlist could not be loaded.");
          setWishlist(null);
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
  }, [refreshKey]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  async function removeListing(id: string) {
    setRemovingId(id);
    setError("");
    try {
      await authenticatedApiRequest<void>(`/wishlist/${encodeURIComponent(id)}`, { method: "DELETE" });
      setWishlist((current) => current
        ? {
            ...current,
            count: Math.max(0, current.count - 1),
            items: current.items.filter((item) => item.id !== id),
            unavailableListingIds: current.unavailableListingIds.filter((itemId) => itemId !== id),
          }
        : current);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The listing could not be removed.");
    } finally {
      setRemovingId("");
    }
  }

  if (isLoading) {
    return <div aria-label="Loading wishlist" className="market-listing-grid">
      {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="market-category-skeleton" key={index} />)}
    </div>;
  }

  return (
    <section className="wishlist-workspace">
      {error ? (
        <div className="market-message market-message-error" role="alert">
          <span>{error}</span>
          <button className="market-action" onClick={retry} type="button">Try again</button>
        </div>
      ) : null}
      {!wishlist ? null : wishlist.items.length || wishlist.unavailableListingIds.length ? (
        <div className="wishlist-grid">
          {wishlist.items.map((listing) => (
            <article className="wishlist-card" key={listing.id}>
              {listing.status === "approved" ? (
                <Link className="wishlist-image" href={`/listings/${listing.id}`}>
                  {listing.images[0]
                    ? <Image alt={listing.title} fill sizes="(max-width: 700px) 90vw, 260px" src={listing.images[0]} unoptimized />
                    : <span className="market-image-placeholder">Photo unavailable</span>}
                </Link>
              ) : (
                <div className="wishlist-image wishlist-image-unavailable">
                  {listing.images[0]
                    ? <Image alt="" fill sizes="(max-width: 700px) 90vw, 260px" src={listing.images[0]} unoptimized />
                    : <span className="market-image-placeholder">Photo unavailable</span>}
                  <span className="market-status market-status-cancelled">No longer available</span>
                </div>
              )}
              <div className="wishlist-card-copy">
                <p className="eyebrow">{listing.category?.name ?? "Marketplace"}</p>
                <h2>{listing.status === "approved"
                  ? <Link href={`/listings/${listing.id}`}>{listing.title}</Link>
                  : listing.title}</h2>
                <p>{formatPrice(listing.price)} · {listing.location}</p>
                <div className="market-dashboard-links">
                  {listing.status === "approved"
                    ? <Link className="market-action" href={`/listings/${listing.id}`}>View listing</Link>
                    : null}
                  <button
                    className="market-action market-action-danger"
                    disabled={removingId === listing.id}
                    onClick={() => void removeListing(listing.id)}
                    type="button"
                  >
                    {removingId === listing.id ? "Removing…" : "Remove"}
                  </button>
                </div>
              </div>
            </article>
          ))}
          {wishlist.unavailableListingIds.map((id) => (
            <article className="wishlist-unavailable" key={id}>
              <p className="eyebrow">Saved listing</p>
              <p>This listing is no longer available or has been removed.</p>
              <button
                className="market-action market-action-danger"
                disabled={removingId === id}
                onClick={() => void removeListing(id)}
                type="button"
              >
                {removingId === id ? "Removing…" : "Remove from wishlist"}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="inventory-empty">
          <p className="empty-title">Your wishlist is ready for its first find.</p>
          <p className="empty-copy">Save approved listings to keep them close. Sold listings stay visible here until you remove them.</p>
          <Link className="market-action market-action-primary" href="/browse">Explore listings</Link>
        </div>
      )}
    </section>
  );
}
