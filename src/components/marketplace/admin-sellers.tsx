"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiDownload, authenticatedApiRequest } from "@/lib/authenticated-api";
import type { AdminSellerDetails, AdminSellerSummary, PageResult } from "@/lib/phase7-types";
import { formatPrice } from "./listing-card";

function formatDate(value: string | null): string {
  return value ? new Intl.DateTimeFormat("en-BD", { dateStyle: "medium" }).format(new Date(value)) : "Date unavailable";
}

export function AdminSellers() {
  const [results, setResults] = useState<PageResult<AdminSellerSummary> | null>(null);
  const [status, setStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeDetailId, setActiveDetailId] = useState("");
  const [detail, setDetail] = useState<AdminSellerDetails | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ status, page: String(page), limit: "10" });
    if (appliedSearch) params.set("q", appliedSearch);
    authenticatedApiRequest<PageResult<AdminSellerSummary>>(`/admin/sellers?${params}`)
      .then((result) => {
        if (active) {
          setResults(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResults(null);
          setError(requestError instanceof Error ? requestError.message : "The seller directory could not be loaded.");
        }
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [appliedSearch, page, refreshKey, status]);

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

  async function reviewApplication(seller: AdminSellerSummary, decision: "approved" | "rejected") {
    if (!window.confirm(`${decision === "approved" ? "Approve" : "Reject"} ${seller.name}'s seller application?`)) {
      return;
    }
    setBusyId(seller.id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/auth/seller-applications/${encodeURIComponent(seller.id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: decision }),
      });
      setNotice(`Seller application ${decision}.`);
      setStatus(decision);
      setPage(1);
      retry();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The seller application could not be reviewed.");
    } finally {
      setBusyId("");
    }
  }

  async function setBanned(seller: AdminSellerSummary) {
    const next = !seller.isBanned;
    if (!window.confirm(`${next ? "Suspend" : "Restore"} ${seller.businessName || seller.name}?`)) {
      return;
    }
    setBusyId(seller.id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/admin/users/${encodeURIComponent(seller.id)}/ban`, {
        method: "PATCH",
        body: JSON.stringify({ isBanned: next }),
      });
      setNotice(`${seller.name} was ${next ? "suspended" : "restored"}.`);
      retry();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The seller status could not be changed.");
    } finally {
      setBusyId("");
    }
  }

  async function toggleDetails(userId: string) {
    if (activeDetailId === userId) {
      setActiveDetailId("");
      setDetail(null);
      return;
    }
    setActiveDetailId(userId);
    setDetail(null);
    setDetailLoading(true);
    setError("");
    try {
      const { seller } = await authenticatedApiRequest<{ seller: AdminSellerDetails }>(`/admin/sellers/${encodeURIComponent(userId)}`);
      setDetail(seller);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Seller details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function downloadIdentityDocument(seller: AdminSellerSummary) {
    setBusyId(seller.id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiDownload(`/admin/sellers/${encodeURIComponent(seller.id)}/document`);
      setNotice("The private identity document was downloaded securely.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The identity document could not be downloaded.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="market-admin-manager">
      <div className="market-admin-filters">
        <label className="market-field" htmlFor="seller-status"><span>Application status</span>
          <select id="seller-status" onChange={(event) => { setIsLoading(true); setPage(1); setStatus(event.target.value as typeof status); }} value={status}>
            <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
          </select>
        </label>
        <form className="market-admin-search" onSubmit={applySearch}>
          <label className="market-field" htmlFor="seller-search"><span>Search seller or business</span>
            <input id="seller-search" maxLength={120} onChange={(event) => setSearch(event.target.value)} value={search} />
          </label>
          <button className="market-action market-action-primary" type="submit">Search</button>
        </form>
      </div>
      {error ? <div className="market-message market-message-error" role="alert"><span>{error}</span><button className="market-action" onClick={retry} type="button">Reload list</button></div> : null}
      {notice ? <div className="phase7-toast" role="status">{notice}</div> : null}
      {isLoading ? (
        <div aria-label="Loading sellers" className="phase7-list">{Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}</div>
      ) : error && !results ? null : results?.items.length ? (
        <>
          <div className="phase7-list">
            {results.items.map((seller) => (
              <article className="phase7-card" key={seller.id}>
                <div className="phase7-card-heading">
                  <div>
                    <p className="eyebrow">{seller.application?.status ?? seller.sellerStatus} · {formatDate(seller.createdAt)}</p>
                    <h2>{seller.businessName || seller.application?.businessName || seller.name}</h2>
                    <p className="phase7-card-meta">{seller.name} · {seller.email}</p>
                  </div>
                  <span className={`market-status ${seller.isBanned ? "market-status-rejected" : `market-status-${seller.application?.status ?? seller.sellerStatus}`}`}>
                    {seller.isBanned ? "Suspended" : seller.application?.status ?? seller.sellerStatus}
                  </span>
                </div>
                {seller.application ? <p>{seller.application.businessDescription}</p> : null}
                <p className="phase7-card-meta">Listings: {seller.listingCount} · Sales orders: {seller.orderCount}</p>
                <div className="market-management-actions">
                  <Link className="market-action" href={`/dashboard/admin/users/${seller.id}`}>Account details</Link>
                  {seller.application?.hasDocument ? (
                    <button className="market-action" disabled={busyId === seller.id} onClick={() => void downloadIdentityDocument(seller)} type="button">
                      {busyId === seller.id ? "Preparing document…" : "Download identity document"}
                    </button>
                  ) : seller.application ? <span className="phase7-card-meta">No uploaded identity document</span> : null}
                  <button className="market-action" disabled={detailLoading && activeDetailId === seller.id} onClick={() => void toggleDetails(seller.id)} type="button">
                    {activeDetailId === seller.id ? "Hide listings and sales" : "View listings and sales"}
                  </button>
                  {status === "pending" && seller.application?.status === "pending" ? (
                    <>
                      <button className="market-action market-action-primary" disabled={busyId === seller.id} onClick={() => void reviewApplication(seller, "approved")} type="button">Approve</button>
                      <button className="market-action market-action-danger" disabled={busyId === seller.id} onClick={() => void reviewApplication(seller, "rejected")} type="button">Reject</button>
                    </>
                  ) : null}
                  {status === "approved" ? (
                    <button className={`market-action ${seller.isBanned ? "market-action-primary" : "market-action-danger"}`} disabled={busyId === seller.id} onClick={() => void setBanned(seller)} type="button">
                      {seller.isBanned ? "Restore seller" : "Suspend seller"}
                    </button>
                  ) : null}
                </div>
                {activeDetailId === seller.id ? (
                  <section aria-label={`Seller details for ${seller.name}`} className="phase7-detail-panel">
                    {detailLoading ? <div aria-label="Loading seller details" className="dashboard-order-skeleton" /> : detail ? (
                      <div className="phase7-detail-grid">
                        <div><h3>Listings</h3>{detail.listings.length ? detail.listings.map((listing) => (
                          <p className="phase7-detail-entry" key={listing.id}><strong>{listing.title}</strong><span>{formatPrice(listing.price)} · {listing.deleted ? "Removed" : listing.status}</span></p>
                        )) : <p className="phase7-card-meta">No listings.</p>}</div>
                        <div><h3>Sales</h3>{detail.sales.length ? detail.sales.map((sale) => (
                          <p className="phase7-detail-entry" key={sale.id}><strong>{sale.title}</strong><span>{formatPrice(sale.amount)} · {sale.status} / {sale.paymentStatus}</span></p>
                        )) : <p className="phase7-card-meta">No sales orders.</p>}</div>
                      </div>
                    ) : <p className="market-message market-message-error">Seller details could not be loaded.</p>}
                  </section>
                ) : null}
              </article>
            ))}
          </div>
          {results.pagination.totalPages > 1 ? (
            <nav aria-label="Admin seller pages" className="market-pagination">
              <button className="market-action" disabled={!results.pagination.hasPreviousPage} onClick={() => { setIsLoading(true); setPage((value) => value - 1); }} type="button">Previous</button>
              <span>Page {results.pagination.page} of {results.pagination.totalPages} · {results.pagination.total} results</span>
              <button className="market-action" disabled={!results.pagination.hasNextPage} onClick={() => { setIsLoading(true); setPage((value) => value + 1); }} type="button">Next</button>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="inventory-empty"><p className="empty-title">No sellers in this status.</p><p className="empty-copy">Try another status or search term.</p></div>
      )}
    </section>
  );
}
