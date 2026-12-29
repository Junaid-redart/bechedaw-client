import Image from "next/image";
import Link from "next/link";
import { MapPin, MoveUpRight } from "lucide-react";
import type { MarketplaceListing } from "@/lib/marketplace-types";

const conditionLabels: Record<MarketplaceListing["condition"], string> = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(price);
}

export function ListingCard({ listing }: { listing: MarketplaceListing }) {
  return (
    <article className="market-listing-card">
      <Link
        aria-label={`View ${listing.title}`}
        className="market-listing-image"
        href={`/listings/${listing.id}`}
      >
        {listing.images[0] ? (
          <Image
            alt={listing.title}
            className="market-listing-photo"
            fill
            priority={false}
            sizes="(max-width: 700px) 90vw, (max-width: 1100px) 42vw, 270px"
            src={listing.images[0]}
            unoptimized
          />
        ) : (
          <span className="market-image-placeholder">Photo unavailable</span>
        )}
        {listing.isFeatured ? <span className="market-featured-badge">Featured</span> : null}
      </Link>
      <div className="market-listing-content">
        <div className="market-listing-meta">
          <span>{listing.category?.name ?? "Marketplace"}</span>
          <span className="market-condition">{conditionLabels[listing.condition]}</span>
        </div>
        <h3><Link href={`/listings/${listing.id}`}>{listing.title}</Link></h3>
        <p className="market-listing-description">{listing.description}</p>
        <p className="market-listing-price">{formatPrice(listing.price)}</p>
        {listing.seller ? (
          <p className="market-listing-seller">Seller: {listing.seller.businessName || listing.seller.name}</p>
        ) : null}
        <div className="market-listing-footer">
          <span><MapPin aria-hidden="true" size={14} />{listing.location}</span>
          <Link aria-label={`Details for ${listing.title}`} href={`/listings/${listing.id}`}>
            <MoveUpRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div aria-hidden="true" className="market-listing-card market-skeleton-card">
      <div className="market-skeleton market-skeleton-image" />
      <div className="market-listing-content">
        <div className="market-skeleton market-skeleton-line market-skeleton-short" />
        <div className="market-skeleton market-skeleton-line market-skeleton-title" />
        <div className="market-skeleton market-skeleton-line" />
        <div className="market-skeleton market-skeleton-line market-skeleton-price" />
      </div>
    </div>
  );
}
