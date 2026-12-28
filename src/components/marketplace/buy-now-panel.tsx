"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceListing } from "@/lib/marketplace-types";
import type { MarketplaceOrder } from "@/lib/order-types";

export function BuyNowPanel({ listing }: { listing: MarketplaceListing }) {
  const { data: session, isPending } = authClient.useSession();
  const [shippingAddress, setShippingAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const user = session?.user;
  const canBuy = user?.role === "user" || user?.role === "seller";
  const isOwner = user?.id === listing.seller?.id;

  async function saveListing() {
    if (!user || !canBuy) {
      return;
    }
    setIsSaving(true);
    setError("");
    try {
      if (isSaved) {
        await authenticatedApiRequest<void>(`/wishlist/${encodeURIComponent(listing.id)}`, { method: "DELETE" });
        setIsSaved(false);
      } else {
        await authenticatedApiRequest<{ added: boolean; count: number }>(
          `/wishlist/${encodeURIComponent(listing.id)}`,
          { method: "POST" },
        );
        setIsSaved(true);
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The listing could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !canBuy || isOwner) {
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const { order } = await authenticatedApiRequest<{ order: MarketplaceOrder }>("/orders", {
        method: "POST",
        body: JSON.stringify({ listingId: listing.id, shippingAddress }),
      });
      setCreatedOrderId(order.id);
      const { checkoutUrl } = await authenticatedApiRequest<{ paymentId: string; checkoutUrl: string }>(
        "/payments/checkout-session",
        { method: "POST", body: JSON.stringify({ orderId: order.id }) },
      );
      window.location.assign(checkoutUrl);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "This order could not be placed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isPending) {
    return <div aria-label="Checking your account" className="buy-now-panel-skeleton" />;
  }
  if (!user) {
    return (
      <div className="buy-now-panel">
        <p>Sign in as a buyer to order this listing or save it for later.</p>
        <Link className="market-action market-action-primary" href="/login">Sign in to continue</Link>
      </div>
    );
  }
  if (!canBuy) {
    return <p className="market-detail-note">Administrator accounts cannot place buyer orders.</p>;
  }
  if (isOwner) {
    return <p className="market-detail-note">This is your listing, so you cannot order it from your seller account.</p>;
  }

  return (
    <div className="buy-now-panel">
      {error ? <p className="market-message market-message-error" role="alert">{error}</p> : null}
      {createdOrderId ? (
        <Link className="market-action" href={`/dashboard/user/orders/${createdOrderId}`}>
          Continue to your order
        </Link>
      ) : null}
      <form className="shipping-address-form" onSubmit={placeOrder}>
        <label className="market-field" htmlFor="order-shipping-address">
          <span>Shipping address</span>
          <textarea
            autoComplete="street-address"
            id="order-shipping-address"
            maxLength={500}
            minLength={8}
            onChange={(event) => setShippingAddress(event.target.value)}
            placeholder="House, street, area, city and postal code"
            required
            rows={3}
            value={shippingAddress}
          />
        </label>
        <p className="order-payment-note">Placing this order reserves the listing. Payment is securely processed through Stripe test mode.</p>
        <button className="market-action market-action-primary" disabled={isSubmitting || listing.status !== "approved"} type="submit">
          {isSubmitting ? "Preparing secure checkout…" : "Buy now"}
        </button>
      </form>
      <button className="market-action" disabled={isSaving} onClick={() => void saveListing()} type="button">
        {isSaving ? "Saving…" : isSaved ? "Remove from wishlist" : "Save to wishlist"}
      </button>
    </div>
  );
}
