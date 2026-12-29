"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Shapes } from "lucide-react";
import { useEffect, useState } from "react";
import { publicApiRequest } from "@/lib/public-api";
import type { MarketplaceCategory } from "@/lib/marketplace-types";
import { fetchListingCategories } from "@/lib/listing-categories";

export function CategoryBrowser() {
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchListingCategories((path) => publicApiRequest<{ categories: MarketplaceCategory[] }>(path))
      .then((available) => {
        if (active) {
          setCategories(available);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Categories could not be loaded.");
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
  }, [retryKey]);

  if (isLoading) {
    return (
      <div aria-label="Loading categories" className="market-category-grid">
        {Array.from({ length: 6 }, (_, index) => <div aria-hidden="true" className="market-category-skeleton" key={index} />)}
      </div>
    );
  }

  if (error) {
    return (
      <div className="market-message market-message-error" role="alert">
        <span>{error}</span>
        <button className="market-action" onClick={() => {
          setIsLoading(true);
          setError("");
          setRetryKey((key) => key + 1);
        }} type="button">Try again</button>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="inventory-empty">
        <div className="empty-mark"><Shapes aria-hidden="true" size={21} /></div>
        <p className="empty-title">Categories are on their way.</p>
        <p className="empty-copy">Browse all approved listings while our community grows.</p>
        <Link className="market-action" href="/browse">Browse listings</Link>
      </div>
    );
  }

  return (
    <div className="market-category-grid">
      {categories.map((category) => (
        <Link className="market-category-card" href={`/categories/${category.id}`} key={category.id}>
          <span className="market-category-image">
            {category.image ? (
              <Image alt="" fill sizes="(max-width: 700px) 90vw, 280px" src={category.image} unoptimized />
            ) : (
              <Shapes aria-hidden="true" size={28} />
            )}
          </span>
          <span className="market-category-copy">
            <strong>{category.name}</strong>
            <span>{category.description}</span>
            <span className="market-category-link">Explore category <ArrowRight aria-hidden="true" size={15} /></span>
          </span>
        </Link>
      ))}
    </div>
  );
}
