"use client";

import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { DashboardMonthMetric } from "@/lib/order-types";
import { formatPrice } from "./listing-card";
import { DashboardMonthlyChart } from "./dashboard-monthly-chart";

interface AdminDashboardData {
  overview: {
    totalUsers: number;
    totalSellers: number;
    pendingSellerApplications: number;
    totalListings: number;
    activeListings: number;
    pendingListings: number;
    soldListings: number;
    totalOrders: number;
    totalRevenue: number;
  };
  monthlyOrdersAndRevenue: DashboardMonthMetric[];
  monthlyListings: DashboardMonthMetric[];
  sellerApplicationTrends: DashboardMonthMetric[];
  listingStatus: Array<{ status: string; count: number }>;
  popularCategories: Array<{ categoryId: string; name: string; count: number }>;
}

function ListingStatusSummary({ rows }: { rows: AdminDashboardData["listingStatus"] }) {
  const maximum = Math.max(...rows.map((row) => row.count), 0);
  if (rows.length === 0 || maximum === 0) {
    return <p className="dashboard-chart-empty">No listing activity is available yet.</p>;
  }
  return (
    <div className="dashboard-admin-breakdown">
      {rows.map(({ status, count }) => (
        <div className="dashboard-admin-breakdown-row" key={status}>
          <span>{status === "approved" || status === "active" ? "Active" : status.replaceAll("-", " ")}</span>
          <div className="dashboard-admin-breakdown-track" role="meter" aria-label={`${status} listings`} aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={count}>
            <span style={{ width: `${(count / maximum) * 100}%` }} />
          </div>
          <strong>{count}</strong>
        </div>
      ))}
    </div>
  );
}

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<AdminDashboardData>("/dashboard/admin")
      .then((result) => {
        if (active) {
          setData(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setData(null);
          setError(requestError instanceof Error ? requestError.message : "The platform overview could not be loaded.");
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
    return (
      <div aria-label="Loading platform analytics" className="dashboard-stat-grid dashboard-stat-grid-admin">
        {Array.from({ length: 6 }, (_, index) => <div aria-hidden="true" className="dashboard-stat-skeleton" key={index} />)}
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="market-message market-message-error" role="alert">
        <span>{error || "Platform analytics are unavailable."}</span>
        <button className="market-action" onClick={retry} type="button">Try again</button>
      </div>
    );
  }

  const overview = data.overview;
  return (
    <section aria-label="Platform analytics" className="dashboard-overview">
      <div className="dashboard-stat-grid dashboard-stat-grid-admin">
        <article className="dashboard-stat"><span>Users</span><strong>{overview.totalUsers}</strong></article>
        <article className="dashboard-stat"><span>Seller accounts</span><strong>{overview.totalSellers}</strong></article>
        <article className="dashboard-stat"><span>Seller applications pending</span><strong>{overview.pendingSellerApplications}</strong></article>
        <article className="dashboard-stat"><span>Active listings</span><strong>{overview.activeListings}</strong><small>{overview.totalListings} total, excluding removed listings</small></article>
        <article className="dashboard-stat"><span>Orders</span><strong>{overview.totalOrders}</strong></article>
        <article className="dashboard-stat"><span>Verified paid revenue</span><strong>{formatPrice(overview.totalRevenue)}</strong></article>
      </div>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Inventory activity · last 12 months</p><h2>New listings</h2></div>
        </div>
        <DashboardMonthlyChart
          title="Monthly new listings"
          rows={data.monthlyListings}
          series={[{ key: "listings", label: "Listings" }]}
        />
      </section>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Platform activity · last 12 months</p><h2>Orders and paid revenue</h2></div>
        </div>
        <DashboardMonthlyChart
          title="Monthly platform orders and paid revenue"
          rows={data.monthlyOrdersAndRevenue}
          series={[
            { key: "orders", label: "Orders" },
            { key: "revenue", label: "Paid revenue", formatValue: formatPrice },
          ]}
        />
      </section>

      <section className="dashboard-panel">
        <div className="market-manager-heading">
          <div><p className="eyebrow">Seller onboarding</p><h2>Applications and approvals</h2></div>
        </div>
        <DashboardMonthlyChart
          title="Monthly seller applications and approvals"
          rows={data.sellerApplicationTrends}
          series={[
            { key: "applications", label: "Applications" },
            { key: "approvals", label: "Approvals" },
          ]}
        />
      </section>

      <div className="dashboard-admin-grid">
        <section className="dashboard-panel">
          <div className="market-manager-heading">
            <div><p className="eyebrow">Inventory</p><h2>Listing status</h2></div>
          </div>
          <ListingStatusSummary rows={data.listingStatus} />
        </section>
        <section className="dashboard-panel">
          <div className="market-manager-heading">
            <div><p className="eyebrow">Marketplace</p><h2>Popular categories</h2></div>
          </div>
          {data.popularCategories.length ? (
            <ol className="dashboard-category-list">
              {data.popularCategories.map((category) => (
                <li key={category.categoryId}>
                  <span>{category.name}</span>
                  <strong>{category.count}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dashboard-chart-empty">Category activity will appear when listings are available.</p>
          )}
        </section>
      </div>
    </section>
  );
}
