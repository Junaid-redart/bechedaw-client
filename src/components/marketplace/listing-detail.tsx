"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Eye, MapPin, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { formatPrice } from "./listing-card";
import { publicApiRequest } from "@/lib/public-api";
import { getListingGallery } from "@/lib/listing-gallery-model";
import type { MarketplaceListing } from "@/lib/marketplace-types";
import { getSellerRatingLabel, parseSellerRatingSummary, type SellerRatingSummary } from "@/lib/seller-rating-model";
import { BuyNowPanel } from "./buy-now-panel";

const conditionLabels: Record<MarketplaceListing["condition"], string> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export function ListingDetail({ listingId }: { listingId: string }) {
  const [listing, setListing] = useState<MarketplaceListing | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [sellerRating, setSellerRating] = useState<
    | { sellerId: string; status: "loaded"; value: SellerRatingSummary }
    | { sellerId: string; status: "unavailable" }
    | null
  >(null);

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

  const sellerId = listing?.seller?.id;
  useEffect(() => {
    if (!sellerId) return;
    let active = true;
    publicApiRequest<unknown>(`/reviews/sellers/${encodeURIComponent(sellerId)}/summary`)
      .then((response) => {
        const value = parseSellerRatingSummary(response);
        if (active) setSellerRating(value ? { sellerId, status: "loaded", value } : { sellerId, status: "unavailable" });
      })
      .catch(() => {
        if (active) setSellerRating({ sellerId, status: "unavailable" });
      });
    return () => {
      active = false;
    };
  }, [sellerId]);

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

  const gallery = getListingGallery(listing.images, selectedImage ? listing.images.indexOf(selectedImage) : 0);

  return (
    <main className="page-shell container-shell">
      <Link className="market-back-link" href="/browse"><ArrowLeft aria-hidden="true" size={16} /> Back to listings</Link>
      <article className="market-detail">
        <div className="market-detail-gallery">
          <div aria-label={gallery.activeImage ? `Listing photo ${gallery.activeIndex + 1} of ${gallery.images.length}` : "No listing photos"} className="market-detail-image">
          {gallery.activeImage ? (
            <Image alt={`${listing.title}, photo ${gallery.activeIndex + 1} of ${gallery.images.length}`} fill priority sizes="(max-width: 760px) 100vw, 55vw" src={gallery.activeImage} unoptimized />
          ) : (
            <span className="market-image-placeholder">Photo unavailable</span>
          )}
          </div>
          {gallery.images.length > 1 ? (
            <div aria-label="Listing photos" className="market-detail-thumbnails" role="group">
              {gallery.images.map((image, index) => (
                <button
                  aria-label={`Show photo ${index + 1} of ${gallery.images.length}`}
                  aria-pressed={index === gallery.activeIndex}
                  className="market-detail-thumbnail"
                  key={`${image}-${index}`}
                  onClick={() => setSelectedImage(image)}
                  type="button"
                >
                  <Image alt="" fill sizes="72px" src={image} unoptimized />
                </button>
              ))}
            </div>
          ) : null}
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
              <small>
                {!sellerId
                  ? "Seller rating unavailable right now."
                  : sellerRating?.sellerId !== sellerId
                  ? "Loading seller rating…"
                  : sellerRating.status === "loaded"
                    ? getSellerRatingLabel(sellerRating.value)
                    : "Seller rating unavailable right now."}
              </small>
            </span>
          </div>
          <BuyNowPanel listing={listing} />
        </div>
      </article>
    </main>
  );
}
