"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceOrder, SellerOverview } from "@/lib/order-types";
import { formatPrice } from "./listing-card";
import { DashboardMonthlyChart } from "./dashboard-monthly-chart";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(new Date(value));
}

export function SellerDashboard() {
  const [overview, setOverview] = useState<SellerOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ overview: SellerOverview }>("/dashboard/seller")
      .then(({ overview: data }) => {
        if (active) {
          setOverview(data);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Your seller overview could not be loaded.");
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
    return <div aria-label="Loading seller overview" className="dashboard-stat-grid">
      {Array.from({ length: 4 }, (_, index) => <div aria-hidden="true" className="dashboard-stat-skeleton" key={index} />)}
    </div>;
  }
  if (error || !overview) {
    return <div className="market-message market-message-error" role="alert">
      <span>{error || "Your seller overview is unavailable."}</span>
      <button className="market-action" onClick={retry} type="button">Try again</button>
    </div>;
  }

  return (
    <section className="dashboard-overview">
      <div className="dashboard-stat-grid dashboard-stat-grid-seller">
        <article className="dashboard-stat"><span>Active listings</span><strong>{overview.activeListings}</strong><small>{overview.totalListings} total inventory items</small></article>
        <article className="dashboard-stat"><span>Pending review</span><strong>{overview.pendingListings}</strong></article>
        <article className="dashboard-stat"><span>Orders received</span><strong>{overview.totalOrdersReceived}</strong><small>{overview.pendingShipments} awaiting shipment</small></article>
        <article className="dashboard-stat">
          <span>Paid sales</span>
          <strong>{formatPrice(overview.totalSalesRevenue)}</strong>
          <small>{overview.soldListings} listing(s) marked sold · verified payment revenue</small>
        </article>
      </div>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Last 12 months</p><h2>Orders and paid revenue</h2></div>
        </div>
        <DashboardMonthlyChart
          title="Seller monthly orders and paid revenue"
          rows={overview.monthlyOrdersAndRevenue}
          series={[
            { key: "orders", label: "Orders" },
            { key: "revenue", label: "Paid revenue", formatValue: formatPrice },
          ]}
        />
      </section>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Buyer activity</p><h2>Recent orders</h2></div>
          <Link className="text-link" href="/dashboard/seller/sales">View sales</Link>
        </div>
        {overview.recentOrders.length ? (
          <div className="dashboard-order-list">
            {overview.recentOrders.map((order: MarketplaceOrder) => (
              <Link className="dashboard-recent-order" href={`/dashboard/seller/sales/${order.id}`} key={order.id}>
                <span>
                  <strong>{order.listing.title}</strong>
                  <small>{order.buyer?.name ?? "Buyer"} · {formatDate(order.createdAt)} · {formatPrice(order.amount)}</small>
                </span>
                <span className={`market-status market-status-${order.status}`}>{order.status}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="inventory-empty">
            <p className="empty-title">New orders will show up here.</p>
            <p className="empty-copy">An order on one of your available listings will appear in sales for confirmation.</p>
          </div>
        )}
      </section>
    </section>
  );
}
