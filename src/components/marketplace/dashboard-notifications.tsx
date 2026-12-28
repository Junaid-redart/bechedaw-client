"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";

type Notification = {
  id: string;
  resourceId: string;
  type: string;
  audience: "user" | "seller" | "admin";
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
};

async function requestNotifications(): Promise<Notification[]> {
  const response = await authenticatedApiRequest<{ items: Notification[] }>("/notifications");
  return response.items;
}

export function DashboardNotifications({ role }: { role: string }) {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    requestNotifications()
      .then((response) => {
        if (active) setItems(response);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Notifications could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function reload() {
    setLoading(true);
    setError("");
    try {
      setItems(await requestNotifications());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Notifications could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  async function markRead(id: string) {
    setSavingId(id);
    setError("");
    try {
      await authenticatedApiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
      setItems((current) => current.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The notification could not be updated.");
    } finally {
      setSavingId("");
    }
  }

  async function markAllRead() {
    setSavingId("all");
    setError("");
    try {
      await authenticatedApiRequest("/notifications/read-all", { method: "PATCH" });
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => item.readAt ? item : { ...item, readAt: now }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Notifications could not be updated.");
    } finally {
      setSavingId("");
    }
  }

  const resourceHref = (item: Notification) => {
    if (item.type.startsWith("listing_")) {
      return `/dashboard/seller/listings/${item.resourceId}/edit`;
    }
    if (item.type.startsWith("seller_application_")) {
      return role === "admin" ? "/dashboard/admin/sellers" : role === "seller" ? "/dashboard/seller/status" : "/dashboard/user/become-seller";
    }
    return item.audience === "seller"
      ? `/dashboard/seller/sales/${item.resourceId}`
      : role === "seller"
        ? `/dashboard/seller/purchases/${item.resourceId}`
      : role === "admin"
        ? "/dashboard/admin/orders"
        : `/dashboard/user/orders/${item.resourceId}`;
  };

  return (
    <section aria-label="Order notifications" className="dashboard-overview">
      {items.some((item) => !item.readAt) ? (
        <div className="market-manager-heading">
          <p className="marketplace-intro">New order updates are saved here for your account.</p>
          <button className="market-action" disabled={savingId !== ""} onClick={() => void markAllRead()} type="button">
            {savingId === "all" ? "Updating…" : "Mark all as read"}
          </button>
        </div>
      ) : null}
      {error ? <div className="market-message market-message-error" role="alert">
        <span>{error}</span>
        <button className="market-action" onClick={() => {
          setError("");
          setLoading(true);
          void reload();
        }} type="button">Try again</button>
      </div> : null}
      {loading ? <div aria-label="Loading notifications" className="dashboard-order-list">
        {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}
      </div> : items.length ? <div className="order-list">
        {items.map((item) => (
          <article className="order-list-card" key={item.id}>
            <span className="order-list-copy">
              <strong>{item.title}</strong>
              <small>{item.message}</small>
              <small>{new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</small>
            </span>
            {!item.readAt ? <span className="market-status market-status-pending">New</span> : null}
            <Link className="market-action" href={resourceHref(item)}>{item.type.startsWith("listing_") ? "Edit listing" : item.type.startsWith("seller_application_") ? "View application" : item.audience === "seller" ? "View sale" : "View order"}</Link>
            {!item.readAt ? <button className="market-action" disabled={savingId === item.id} onClick={() => void markRead(item.id)} type="button">
              {savingId === item.id ? "Updating…" : "Mark read"}
            </button> : null}
          </article>
        ))}
      </div> : !error ? <div className="inventory-empty">
        <p className="empty-title">You’re all caught up.</p>
        <p className="empty-copy">Updates about orders you place or fulfill will appear here.</p>
      </div> : null}
    </section>
  );
}
