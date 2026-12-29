"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { BuyerOverview, MarketplaceOrder } from "@/lib/order-types";
import { formatPrice } from "./listing-card";
import { DashboardMonthlyChart } from "./dashboard-monthly-chart";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(new Date(value));
}

function RecentOrder({ order }: { order: MarketplaceOrder }) {
  return (
    <Link className="dashboard-recent-order" href={`/dashboard/user/orders/${order.id}`}>
      <span>
        <strong>{order.listing.title}</strong>
        <small>{formatDate(order.createdAt)} · {formatPrice(order.amount)}</small>
      </span>
      <span className={`market-status market-status-${order.status}`}>{order.status}</span>
    </Link>
  );
}

export function BuyerDashboard() {
  const [overview, setOverview] = useState<BuyerOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ overview: BuyerOverview }>("/dashboard/buyer")
      .then(({ overview: data }) => {
        if (active) {
          setOverview(data);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Your dashboard could not be loaded.");
          setOverview(null);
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

  if (isLoading) {
    return <div aria-label="Loading buyer overview" className="dashboard-stat-grid">
      {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-stat-skeleton" key={index} />)}
    </div>;
  }
  if (error || !overview) {
    return <div className="market-message market-message-error" role="alert">
      <span>{error || "Your dashboard is unavailable."}</span>
      <button className="market-action" onClick={retry} type="button">Try again</button>
    </div>;
  }

  return (
    <section className="dashboard-overview">
      <div className="dashboard-stat-grid">
        <article className="dashboard-stat"><span>Orders placed</span><strong>{overview.totalOrders}</strong></article>
        <article className="dashboard-stat">
          <span>Amount paid</span>
          <strong>{formatPrice(overview.totalAmountSpent)}</strong>
          <small>Based on server-verified successful payments.</small>
        </article>
        <Link aria-label={`Open wishlist, ${overview.wishlistCount} saved listings`} className="dashboard-stat dashboard-stat-link" href="/dashboard/user/wishlist">
          <span>Saved listings</span><strong>{overview.wishlistCount}</strong><small>Open your wishlist</small>
        </Link>
      </div>

      <nav aria-label="Buyer account shortcuts" className="dashboard-shortcuts">
        <Link href="/dashboard/user/orders">View all orders</Link>
        <Link href="/dashboard/user/profile">Manage profile</Link>
        <Link href="/dashboard/user/wishlist">Open wishlist</Link>
      </nav>


      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Last 12 months</p><h2>Orders and amount spent</h2></div>
        </div>
        <DashboardMonthlyChart
          title="Buyer monthly orders and paid amount"
          rows={overview.monthlyOrdersAndSpend}
          series={[
            { key: "orders", label: "Orders" },
            { key: "revenue", label: "Amount paid", formatValue: formatPrice },
          ]}
        />
      </section>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Your activity</p><h2>Recent orders</h2></div>
          <Link className="text-link" href="/dashboard/user/orders">View all</Link>
        </div>
        {overview.recentOrders.length ? (
          <div className="dashboard-order-list">
            {overview.recentOrders.map((order) => <RecentOrder key={order.id} order={order} />)}
          </div>
        ) : (
          <div className="inventory-empty">
            <p className="empty-title">Your order history will appear here.</p>
            <p className="empty-copy">When you order an approved listing, its status and payment state will be tracked here.</p>
            <Link className="market-action market-action-primary" href="/browse">Explore listings</Link>
          </div>
        )}
      </section>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Your feedback</p><h2>Recent reviews</h2></div>
          <Link className="text-link" href="/dashboard/user/reviews">View all</Link>
        </div>
        {overview.recentReviews.length ? (
          <div className="dashboard-order-list">
            {overview.recentReviews.map((review) => (
              <Link className="dashboard-recent-order" href={`/dashboard/user/orders/${review.orderId}`} key={review.id}>
                <span>
                  <strong>{review.listing.title}</strong>
                  <small>{review.rating}/5 · {formatDate(review.createdAt)}</small>
                  {review.comment && <small>{review.comment}</small>}
                </span>
                <span className="market-status market-status-delivered">Reviewed</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="inventory-empty">
            <p className="empty-title">Your reviews will appear here.</p>
            <p className="empty-copy">After an order is delivered, you can leave feedback from its order details.</p>
            <Link className="market-action" href="/dashboard/user/orders">View my orders</Link>
          </div>
        )}
      </section>
    </section>
  );
}
