"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { AdminUserDetails, AdminUserSummary, PageResult } from "@/lib/phase7-types";
import { formatPrice } from "./listing-card";

function formatDate(value: string | null): string {
  return value ? new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(new Date(value)) : "Date unavailable";
}

export function AdminUsers() {
  const [results, setResults] = useState<PageResult<AdminUserSummary> | null>(null);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    if (appliedSearch) params.set("q", appliedSearch);
    authenticatedApiRequest<PageResult<AdminUserSummary>>(`/admin/users?${params}`)
      .then((result) => {
        if (active) {
          setResults(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResults(null);
          setError(requestError instanceof Error ? requestError.message : "The user directory could not be loaded.");
        }
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [appliedSearch, page, refreshKey]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setPage(1);
    setAppliedSearch(search.trim());
  }

  async function setBanned(user: AdminUserSummary) {
    const next = !user.isBanned;
    if (!window.confirm(`${next ? "Ban" : "Unban"} ${user.name}? ${next ? "Their active sessions will lose API access." : "They will be able to use their account again."}`)) {
      return;
    }
    setBusyId(user.id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/admin/users/${encodeURIComponent(user.id)}/ban`, {
        method: "PATCH",
        body: JSON.stringify({ isBanned: next }),
      });
      setNotice(`${user.name} was ${next ? "banned" : "unbanned"}.`);
      retry();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The account status could not be changed.");
    } finally {
      setBusyId("");
    }
  }

  async function promote(user: AdminUserSummary) {
    if (!window.confirm(`Promote ${user.name} to an approved seller?`)) {
      return;
    }
    setBusyId(user.id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/admin/users/${encodeURIComponent(user.id)}/role`, {
        method: "PATCH",
        body: JSON.stringify({ role: "seller" }),
      });
      setNotice(`${user.name} is now an approved seller.`);
      retry();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The user could not be promoted.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="market-admin-manager">
      <form className="market-admin-search phase7-search" onSubmit={applySearch}>
        <label className="market-field" htmlFor="admin-user-search"><span>Search name or email</span>
          <input autoComplete="off" id="admin-user-search" maxLength={120} onChange={(event) => setSearch(event.target.value)} value={search} />
        </label>
        <button className="market-action market-action-primary" type="submit">Search</button>
      </form>
      {error ? <div className="market-message market-message-error" role="alert"><span>{error}</span><button className="market-action" onClick={retry} type="button">Try again</button></div> : null}
      {notice ? <div className="phase7-toast" role="status">{notice}</div> : null}
      {isLoading ? (
        <div aria-label="Loading users" className="phase7-list">{Array.from({ length: 4 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}</div>
      ) : error ? null : results?.items.length ? (
        <>
          <div className="phase7-list">
            {results.items.map((user) => (
              <article className="phase7-card" key={user.id}>
                <div className="phase7-card-heading">
                  <div><p className="eyebrow">{user.role} · Joined {formatDate(user.createdAt)}</p><h2>{user.name}</h2><p className="phase7-card-meta">{user.email}</p></div>
                  <span className={`market-status ${user.isBanned ? "market-status-rejected" : "market-status-approved"}`}>{user.isBanned ? "Banned" : "Active"}</span>
                </div>
                <p className="phase7-card-meta">
                  Seller status: {user.sellerStatus}
                  {user.sellerApplicationStatus ? ` · Application: ${user.sellerApplicationStatus}` : ""}
                  {" · "}Orders: {user.orderCount}
                  {user.businessName ? ` · ${user.businessName}` : ""}
                </p>
                <div className="market-management-actions">
                  <Link className="market-action" href={`/dashboard/admin/users/${user.id}`}>View details</Link>
                  {user.role === "user" && !user.isBanned &&
                  ((user.sellerStatus === "none" && user.sellerApplicationStatus === null) ||
                    (user.sellerStatus === "approved" && user.sellerApplicationStatus === "approved")) ? (
                    <button className="market-action" disabled={busyId === user.id} onClick={() => void promote(user)} type="button">
                      {busyId === user.id ? "Updating…" : "Promote to seller"}
                    </button>
                  ) : null}
                  {user.role !== "admin" ? (
                    <button className={`market-action ${user.isBanned ? "market-action-primary" : "market-action-danger"}`} disabled={busyId === user.id} onClick={() => void setBanned(user)} type="button">
                      {busyId === user.id ? "Updating…" : user.isBanned ? "Unban" : "Ban"}
                    </button>
                  ) : <span className="phase7-card-meta">Administrator account</span>}
                </div>
              </article>
            ))}
          </div>
          {results.pagination.totalPages > 1 ? (
            <nav aria-label="Admin user pages" className="market-pagination">
              <button className="market-action" disabled={!results.pagination.hasPreviousPage} onClick={() => { setIsLoading(true); setPage((value) => value - 1); }} type="button">Previous</button>
              <span>Page {results.pagination.page} of {results.pagination.totalPages} · {results.pagination.total} users</span>
              <button className="market-action" disabled={!results.pagination.hasNextPage} onClick={() => { setIsLoading(true); setPage((value) => value + 1); }} type="button">Next</button>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="inventory-empty"><p className="empty-title">No users match that search.</p><p className="empty-copy">Try a different name or email address.</p></div>
      )}
    </section>
  );
}

export function AdminUserDetails({ userId }: { userId: string }) {
  const [user, setUser] = useState<AdminUserDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ user: AdminUserDetails }>(`/admin/users/${encodeURIComponent(userId)}`)
      .then(({ user: result }) => { if (active) { setUser(result); setError(""); } })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "User details could not be loaded.");
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [refreshKey, userId]);

  if (isLoading) return <div aria-label="Loading user details" className="dashboard-order-skeleton" />;
  if (error || !user) return <div className="market-message market-message-error" role="alert">
    <span>{error || "The user was not found."}</span>
    <button className="market-action" onClick={() => { setIsLoading(true); setRefreshKey((value) => value + 1); }} type="button">Try again</button>
  </div>;

  return (
    <section className="phase7-list">
      <article className="phase7-card">
        <div className="phase7-card-heading"><div><p className="eyebrow">{user.role} · {user.sellerStatus}</p><h2>{user.name}</h2><p className="phase7-card-meta">{user.email}</p></div>
          <span className={`market-status ${user.isBanned ? "market-status-rejected" : "market-status-approved"}`}>{user.isBanned ? "Banned" : "Active"}</span>
        </div>
        <div className="phase7-detail-grid">
          <p><strong>Joined</strong><span>{formatDate(user.createdAt)}</span></p>
          <p><strong>Phone</strong><span>{user.phone || "Not provided"}</span></p>
          <p><strong>Address</strong><span>{user.address || "Not provided"}</span></p>
          <p><strong>Business</strong><span>{user.businessName || "No business profile"}</span></p>
          <p><strong>Seller application</strong><span>{user.sellerApplicationStatus ?? "None"}</span></p>
          <p><strong>Orders</strong><span>{user.orderCount}</span></p>
        </div>
        {user.businessDescription ? <p>{user.businessDescription}</p> : null}
      </article>
      <section className="phase7-card">
        <h2>Recent orders</h2>
        {user.recentOrders.length ? user.recentOrders.map((order) => (
          <article className="phase7-order-row" key={order.id}>
            <span><strong>{order.title}</strong><small>{order.status} · Payment {order.paymentStatus} · {formatDate(order.createdAt)}</small></span>
            <span>{formatPrice(order.amount)}</span>
          </article>
        )) : <p className="phase7-card-meta">No related orders.</p>}
      </section>
    </section>
  );
}
