"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Eye, MapPin, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { formatPrice } from "./listing-card";
import { publicApiRequest } from "@/lib/public-api";
import type { MarketplaceListing } from "@/lib/marketplace-types";
import { BuyNowPanel } from "./buy-now-panel";

const conditionLabels: Record<MarketplaceListing["condition"], string> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export function ListingDetail({ listingId }: { listingId: string }) {
  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    publicApiRequest<{ listing: MarketplaceListing }>(`/listings/${encodeURIComponent(listingId)}`)
      .then(({ listing: current }) => {
        if (active) {
          setListing(current);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "This listing could not be loaded.");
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
  }, [listingId]);

  if (isLoading) {
    return (
      <main className="page-shell container-shell">
        <div aria-label="Loading listing details" className="market-detail-skeleton">
          <div className="market-skeleton market-detail-skeleton-image" />
          <div className="market-detail-skeleton-copy">
            <div className="market-skeleton market-skeleton-line market-skeleton-short" />
            <div className="market-skeleton market-skeleton-line market-skeleton-title" />
            <div className="market-skeleton market-skeleton-line" />
            <div className="market-skeleton market-skeleton-line market-skeleton-price" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="page-shell container-shell">
        <div className="market-message market-message-error" role="alert">
          <p>{error || "This listing is not available."}</p>
          <Link className="market-action" href="/browse">Return to listings</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="page-shell container-shell">
      <Link className="market-back-link" href="/browse"><ArrowLeft aria-hidden="true" size={16} /> Back to listings</Link>
      <article className="market-detail">
        <div className="market-detail-image">
          {listing.images[0] ? (
            <Image alt={listing.title} fill priority sizes="(max-width: 760px) 100vw, 55vw" src={listing.images[0]} unoptimized />
          ) : (
            <span className="market-image-placeholder">Photo unavailable</span>
          )}
        </div>
        <div className="market-detail-copy">
          <p className="eyebrow">{listing.category?.name ?? "Community listing"} · {conditionLabels[listing.condition]}</p>
          <h1>{listing.title}</h1>
          <p className="market-detail-price">{formatPrice(listing.price)}</p>
          <p className="market-detail-description">{listing.description}</p>
          <div className="market-detail-facts">
            <span><MapPin aria-hidden="true" size={17} />{listing.location}</span>
            <span><Eye aria-hidden="true" size={17} />{listing.views.toLocaleString()} views</span>
          </div>
          <div className="market-seller-card">
            <span className="market-seller-icon"><ShieldCheck aria-hidden="true" size={20} /></span>
            <span>
              <strong>{listing.seller?.businessName || listing.seller?.name || "Community seller"}</strong>
              <small>Verified marketplace seller</small>
            </span>
          </div>
          <BuyNowPanel listing={listing} />
        </div>
      </article>
    </main>
  );
}
