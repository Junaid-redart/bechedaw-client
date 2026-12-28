"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceCategory, MarketplaceListing } from "@/lib/marketplace-types";
import { publicApiRequest } from "@/lib/public-api";

type Props = {
  listingId?: string;
};

type ListingDraft = {
  title: string;
  description: string;
  price: string;
  categoryId: string;
  condition: MarketplaceListing["condition"];
  location: string;
  imageUrls: string;
};

const emptyDraft: ListingDraft = {
  title: "",
  description: "",
  price: "",
  categoryId: "",
  condition: "used",
  location: "",
  imageUrls: "",
};

export function ListingEditor({ listingId }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<ListingDraft>(emptyDraft);
  const [categories, setCategories] = useState<MarketplaceCategory[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(listingId));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  useEffect(() => {
    let active = true;
    publicApiRequest<{ categories: MarketplaceCategory[] }>("/categories")
      .then(({ categories: available }) => {
        if (active) {
          setCategories(available);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setCategoryError(requestError instanceof Error ? requestError.message : "Categories could not be loaded.");
        }
      });

    if (!listingId) {
      return () => {
        active = false;
      };
    }

    authenticatedApiRequest<{ listing: MarketplaceListing }>(`/listings/seller/mine/${encodeURIComponent(listingId)}`)
      .then(({ listing }) => {
        if (active) {
          setDraft({
            title: listing.title,
            description: listing.description,
            price: String(listing.price),
            categoryId: listing.category?.id ?? "",
            condition: listing.condition,
            location: listing.location,
            imageUrls: listing.images.join("\n"),
          });
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "The listing could not be loaded for editing.");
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const images = draft.imageUrls.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    if (images.length < 1 || images.length > 8) {
      setError("Add between 1 and 8 image URLs, one per line.");
      return;
    }
    const price = Number(draft.price);
    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a price greater than zero.");
      return;
    }

    setIsSubmitting(true);
    try {
      const body = JSON.stringify({
        title: draft.title.trim(),
        description: draft.description.trim(),
        images,
        price,
        categoryId: draft.categoryId,
        condition: draft.condition,
        location: draft.location.trim(),
      });
      if (listingId) {
        await authenticatedApiRequest<{ listing: MarketplaceListing }>(`/listings/${encodeURIComponent(listingId)}`, {
          method: "PATCH",
          body,
        });
      } else {
        await authenticatedApiRequest<{ listing: MarketplaceListing }>("/listings", {
          method: "POST",
          body,
        });
      }
      router.push("/dashboard/seller/listings");
      router.refresh();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The listing could not be saved.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <p aria-live="polite" className="market-message">Loading listing details…</p>;
  }

  return (
    <form className="market-form" onSubmit={submit}>
      <label className="market-field" htmlFor="listing-title">
        <span>Title</span>
        <input id="listing-title" maxLength={120} minLength={3} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required value={draft.title} />
      </label>
      <label className="market-field" htmlFor="listing-description">
        <span>Description</span>
        <textarea id="listing-description" maxLength={4000} minLength={20} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required rows={6} value={draft.description} />
      </label>
      <div className="market-form-grid">
        <label className="market-field" htmlFor="listing-price">
          <span>Price (BDT)</span>
          <input id="listing-price" min="0.01" onChange={(event) => setDraft({ ...draft, price: event.target.value })} required step="0.01" type="number" value={draft.price} />
        </label>
        <label className="market-field" htmlFor="listing-category">
          <span>Category</span>
          <select id="listing-category" onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })} required value={draft.categoryId}>
            <option value="">Choose category</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
        <label className="market-field" htmlFor="listing-condition">
          <span>Condition</span>
          <select id="listing-condition" onChange={(event) => setDraft({ ...draft, condition: event.target.value as ListingDraft["condition"] })} value={draft.condition}>
            <option value="new">New</option>
            <option value="like-new">Like new</option>
            <option value="used">Used</option>
            <option value="refurbished">Refurbished</option>
          </select>
        </label>
        <label className="market-field" htmlFor="listing-location">
          <span>Location</span>
          <input id="listing-location" maxLength={120} minLength={2} onChange={(event) => setDraft({ ...draft, location: event.target.value })} required value={draft.location} />
        </label>
      </div>
      <label className="market-field" htmlFor="listing-images">
        <span>Image URLs</span>
        <textarea id="listing-images" onChange={(event) => setDraft({ ...draft, imageUrls: event.target.value })} placeholder="https://… (one image URL per line, up to 8)" required rows={3} value={draft.imageUrls} />
        <small>Use public HTTP(S) image links. Upload and storage will be handled in a later phase.</small>
      </label>
      {categoryError ? <p className="market-message market-message-error" role="alert">{categoryError}</p> : null}
      {categories.length === 0 && !categoryError ? <p className="market-message">No active categories are available yet. Ask an administrator to add one.</p> : null}
      {error ? <p className="market-message market-message-error" role="alert">{error}</p> : null}
      {listingId ? <p className="market-form-note">Saving edits sends the listing back to pending review.</p> : null}
      <button className="market-action market-action-primary" disabled={isSubmitting || categories.length === 0} type="submit">
        {isSubmitting ? "Saving…" : listingId ? "Save and resubmit for review" : "Submit listing for review"}
      </button>
    </form>
  );
}
