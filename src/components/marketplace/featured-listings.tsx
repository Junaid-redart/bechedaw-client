"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { ListingCard, ListingCardSkeleton } from "./listing-card";
import { publicApiRequest } from "@/lib/public-api";
import type { PaginatedListings } from "@/lib/marketplace-types";

export function FeaturedListings() {
  const [result, setResult] = useState<PaginatedListings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    publicApiRequest<PaginatedListings>("/listings?featured=true&limit=4")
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
  }, []);

  if (error) {
    return <div className="market-message market-message-error" role="alert">{error}</div>;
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
        <p className="empty-title">No featured listings yet.</p>
        <p className="empty-copy">Approved community finds will appear here when the admin features them.</p>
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
