"use client";

import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceOrder } from "@/lib/order-types";
import type { PaymentTransaction } from "@/lib/payment-types";
import type { AdminOrderSummary, PageResult } from "@/lib/phase7-types";
import { formatPrice } from "./listing-card";

const orderStatuses = ["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"] as const;
const paymentStatuses = ["unpaid", "pending", "paid", "failed", "cancelled", "refunded"] as const;

type AdminOrderDetails = MarketplaceOrder & {
  statusHistory: Array<{ status: string; at: string; actorId: string }>;
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function AdminOrders() {
  const [results, setResults] = useState<PageResult<AdminOrderSummary> | null>(null);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [details, setDetails] = useState<AdminOrderDetails | null>(null);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [refundBusy, setRefundBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    if (appliedSearch) params.set("q", appliedSearch);
    if (status) params.set("status", status);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    authenticatedApiRequest<PageResult<AdminOrderSummary>>(`/admin/orders?${params}`)
      .then((result) => {
        if (active) {
          setResults(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "The order list could not be loaded.");
        }
      })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [appliedSearch, dateFrom, dateTo, page, paymentStatus, refreshKey, status]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setPage(1);
    setAppliedSearch(search.trim());
  }

  async function openDetails(orderId: string) {
    if (selectedOrderId === orderId) {
      setSelectedOrderId("");
      setDetails(null);
      setPayments([]);
      setDetailError("");
      return;
    }
    setSelectedOrderId(orderId);
    setDetails(null);
    setPayments([]);
    setDetailError("");
    setDetailLoading(true);
    try {
      const result = await authenticatedApiRequest<{ order: AdminOrderDetails; payments: PaymentTransaction[] }>(
        `/admin/orders/${encodeURIComponent(orderId)}`,
      );
      setDetails(result.order);
      setPayments(result.payments);
    } catch (requestError) {
      setDetailError(requestError instanceof Error ? requestError.message : "Order details could not be loaded.");
    } finally {
      setDetailLoading(false);
    }
  }

  async function issueRefund(payment: PaymentTransaction) {
    if (payment.status !== "paid") return;
    if (!window.confirm("Request a full refund through the existing Stripe test-mode workflow?")) return;
    setRefundBusy(true);
    setDetailError("");
    try {
      const result = await authenticatedApiRequest<{ payment: PaymentTransaction; refundStatus: string }>(
        `/payments/admin/${encodeURIComponent(payment.id)}/refund`,
        { method: "POST" },
      );
      setPayments((current) => current.map((item) => item.id === result.payment.id ? result.payment : item));
    } catch (requestError) {
      setDetailError(requestError instanceof Error ? requestError.message : "The refund request could not be completed.");
    } finally {
      setRefundBusy(false);
    }
  }

  return (
    <section className="dashboard-overview">
      <form className="market-manager-heading" onSubmit={applyFilters}>
        <label className="market-field">
          <span>Search order ID or user name, email, or ID</span>
          <input maxLength={120} onChange={(event) => setSearch(event.target.value)} value={search} />
        </label>
        <label className="market-field">
          <span>Order status</span>
          <select onChange={(event) => { setIsLoading(true); setPage(1); setStatus(event.target.value); }} value={status}>
            <option value="">All order statuses</option>
            {orderStatuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="market-field">
          <span>Created from</span>
          <input onChange={(event) => { setIsLoading(true); setPage(1); setDateFrom(event.target.value); }} type="date" value={dateFrom} />
        </label>
        <label className="market-field">
          <span>Created through</span>
          <input onChange={(event) => { setIsLoading(true); setPage(1); setDateTo(event.target.value); }} type="date" value={dateTo} />
        </label>
        <label className="market-field">
          <span>Payment status</span>
          <select onChange={(event) => { setIsLoading(true); setPage(1); setPaymentStatus(event.target.value); }} value={paymentStatus}>
            <option value="">All payment statuses</option>
            {paymentStatuses.map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <button className="market-action market-action-primary" type="submit">Search orders</button>
      </form>
      {error ? <div className="market-message market-message-error" role="alert"><span>{error}</span><button className="market-action" onClick={retry} type="button">Try again</button></div> : null}
      {isLoading ? (
        <div aria-label="Loading orders" className="phase7-list">
          {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}
        </div>
      ) : error ? null : results?.items.length ? (
        <>
          <div className="phase7-list">
            {results.items.map((order) => (
              <article className="phase7-card" key={order.id}>
                <div className="phase7-card-heading">
                  <div><p className="eyebrow">Order {order.id}</p><h2>{order.listingTitle}</h2><p className="phase7-card-meta">{formatPrice(order.amount)} · {formatDate(order.createdAt)}</p></div>
                  <div className="market-management-actions">
                    <span className={`market-status market-status-${order.status}`}>{order.status}</span>
                    <span className={`market-status market-status-${order.paymentStatus}`}>Payment: {order.paymentStatus}</span>
                  </div>
                </div>
                <p className="phase7-card-meta">Buyer {order.buyerId} · Seller {order.sellerId} · Listing {order.listingId}</p>
                <div className="market-management-actions">
                  <button className="market-action" onClick={() => void openDetails(order.id)} type="button">
                    {selectedOrderId === order.id ? "Hide details" : "View complete order"}
                  </button>
                </div>
                {selectedOrderId === order.id ? (
                  <section aria-label={`Order details ${order.id}`} className="phase7-detail-panel">
                    {detailLoading ? <div aria-label="Loading complete order details" className="dashboard-order-skeleton" /> : detailError ? (
                      <p className="market-message market-message-error" role="alert">{detailError}</p>
                    ) : details ? (
                      <>
                        <div className="phase7-detail-grid">
                          <p><strong>Order status</strong><span>{details.status}</span></p>
                          <p><strong>Payment status</strong><span>{details.paymentStatus}</span></p>
                          <p><strong>Amount</strong><span>{formatPrice(details.amount)}</span></p>
                          <p><strong>Condition</strong><span>{details.listing.condition}</span></p>
                          <p><strong>Category</strong><span>{details.listing.categoryName ?? "Unavailable"}</span></p>
                          <p><strong>Location</strong><span>{details.listing.location}</span></p>
                          <p><strong>Buyer</strong><span>{details.buyer?.name ?? details.buyerId}{details.buyer?.phone ? ` · ${details.buyer.phone}` : ""}</span></p>
                          <p><strong>Seller</strong><span>{details.seller?.name ?? details.sellerId}{details.seller?.businessName ? ` · ${details.seller.businessName}` : ""}</span></p>
                          <p><strong>Shipping address</strong><span>{details.shippingAddress}</span></p>
                          <p><strong>Updated</strong><span>{formatDate(details.updatedAt)}</span></p>
                        </div>
                        <h3>Order status history</h3>
                        {details.statusHistory.length ? details.statusHistory.map((entry, index) => (
                          <p className="phase7-card-meta" key={`${entry.status}-${entry.at}-${index}`}>{entry.status} · {formatDate(entry.at)} · actor {entry.actorId}</p>
                        )) : <p className="phase7-card-meta">No status history recorded.</p>}
                        <h3>Payment</h3>
                        {payments.length ? payments.map((payment) => (
                          <div className="market-management-actions" key={payment.id}>
                            <span className="phase7-card-meta">{payment.status} · {payment.transactionId} · {formatPrice(payment.amount)}</span>
                            {payment.refundStatus ? <span className="phase7-card-meta">Refund: {payment.refundStatus}</span> : null}
                            {payment.status === "paid" ? (
                              <button className="market-action market-action-danger" disabled={refundBusy} onClick={() => void issueRefund(payment)} type="button">
                                {refundBusy ? "Submitting refund…" : "Request full refund"}
                              </button>
                            ) : null}
                          </div>
                        )) : <p className="phase7-card-meta">No payment record is associated with this order.</p>}
                      </>
                    ) : null}
                  </section>
                ) : null}
              </article>
            ))}
          </div>
          {results.pagination.totalPages > 1 ? (
            <nav aria-label="Admin order pages" className="market-pagination">
              <button className="market-action" disabled={!results.pagination.hasPreviousPage} onClick={() => { setIsLoading(true); setPage((value) => value - 1); }} type="button">Previous</button>
              <span>Page {results.pagination.page} of {results.pagination.totalPages} · {results.pagination.total} orders</span>
              <button className="market-action" disabled={!results.pagination.hasNextPage} onClick={() => { setIsLoading(true); setPage((value) => value + 1); }} type="button">Next</button>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="inventory-empty"><p className="empty-title">No orders match these filters.</p><p className="empty-copy">Try another search or status.</p></div>
      )}
    </section>
  );
}
