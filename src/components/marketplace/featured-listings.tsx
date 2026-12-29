"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { ListingCard, ListingCardSkeleton } from "./listing-card";
import { publicApiRequest } from "@/lib/public-api";
import type { PaginatedListings } from "@/lib/marketplace-types";
import { fetchHomepageListings } from "@/lib/homepage-listings";

export function FeaturedListings() {
  const [result, setResult] = useState<PaginatedListings | null>(null);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchHomepageListings((path) => publicApiRequest<PaginatedListings>(path))
      .then((response) => {
        if (active) {
          setResult(response);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Featured listings could not be loaded.");
        }
      });
    return () => {
      active = false;
    };
  }, [retryKey]);

  if (error) {
    return (
      <div className="market-message market-message-error" role="alert">
        <span>{error}</span>
        <button className="market-action" onClick={() => {
          setResult(null);
          setError("");
          setRetryKey((key) => key + 1);
        }} type="button">Try again</button>
      </div>
    );
  }

  if (!result) {
    return (
      <div aria-label="Loading featured listings" className="market-listing-grid">
        {Array.from({ length: 4 }, (_, index) => <ListingCardSkeleton key={index} />)}
      </div>
    );
  }

  if (result.items.length === 0) {
    return (
      <div className="inventory-empty">
        <div className="empty-mark"><Search aria-hidden="true" size={21} /></div>
        <p className="empty-title">No approved listings available yet.</p>
        <p className="empty-copy">New listings will appear here after they are approved by the marketplace team.</p>
        <Link className="market-action" href="/browse">Browse approved listings</Link>
      </div>
    );
  }

  return (
    <div className="market-listing-grid market-featured-grid">
      {result.items.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
    </div>
  );
}
