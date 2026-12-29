"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { PaymentRecordStatus, PaymentTransaction } from "@/lib/payment-types";
import { getAdminPaymentDetailRows, getAdminTransactionsRequestPath } from "@/lib/payment-view-model";

const paymentStatusLabels: Record<PaymentRecordStatus, string> = {
  pending: "Awaiting confirmation",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function formatAmount(amount: number): string {
  return new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 2 }).format(amount);
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function PaymentHistory({
  mode,
  orderId,
}: {
  mode: "buyer" | "seller";
  orderId?: string;
}) {
  const [payments, setPayments] = useState<PaymentTransaction[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const endpoint = mode === "buyer"
    ? `/payments/mine${orderId ? `?orderId=${encodeURIComponent(orderId)}` : ""}`
    : "/payments/sales";

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ items: PaymentTransaction[] }>(endpoint)
      .then(({ items }) => {
        if (active) {
          setPayments(items);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setPayments(null);
          setError(requestError instanceof Error ? requestError.message : "Payment history could not be loaded.");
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
  }, [endpoint, refreshKey]);

  if (isLoading) {
    return <div aria-label="Loading payment history" className="dashboard-order-list">
      {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}
    </div>;
  }
  if (error || !payments) {
    return <div className="market-message market-message-error" role="alert">
      <span>{error || "Payment history is unavailable."}</span>
      <button className="market-action" onClick={() => {
        setIsLoading(true);
        setRefreshKey((current) => current + 1);
      }} type="button">Try again</button>
    </div>;
  }
  if (payments.length === 0) {
    return <div className="inventory-empty">
      <p className="empty-title">No payment transactions yet.</p>
      <p className="empty-copy">Verified Stripe transactions will appear here after payment is completed.</p>
      {mode === "buyer" ? <Link className="market-action market-action-primary" href="/browse">Browse listings</Link> : null}
    </div>;
  }

  return (
    <div className="order-list">
      {payments.map((payment) => (
        <article className="order-list-card" key={payment.id}>
          <span className="order-list-copy">
            <strong>{payment.order?.listingTitle ?? "Marketplace order"}</strong>
            <small>{mode === "seller" ? `Buyer: ${payment.buyer?.name ?? "Community buyer"} · ` : ""}{formatDate(payment.createdAt)} · {formatAmount(payment.amount)}</small>
            <small>Transaction: {payment.transactionId}</small>
          </span>
          <span className={`market-status market-status-${payment.status}`}>{paymentStatusLabels[payment.status]}</span>
          {mode === "buyer" ? (
            <Link className="market-action" href={`/dashboard/user/payments/${payment.id}`}>Transaction details</Link>
          ) : (
            <Link className="market-action" href={`/dashboard/seller/sales/${payment.orderId}`}>View order</Link>
          )}
        </article>
      ))}
    </div>
  );
}

export function PaymentDetails({ paymentId }: { paymentId: string }) {
  const [payment, setPayment] = useState<PaymentTransaction | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ payment: PaymentTransaction }>(`/payments/mine/${encodeURIComponent(paymentId)}`)
      .then(({ payment: record }) => {
        if (active) {
          setPayment(record);
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Transaction details could not be loaded.");
        }
      });
    return () => {
      active = false;
    };
  }, [paymentId]);

  if (error) {
    return <div className="market-message market-message-error" role="alert">{error}</div>;
  }
  if (!payment) {
    return <div aria-label="Loading transaction details" className="dashboard-order-skeleton" />;
  }

  return (
    <article className="order-detail-card">
      <h2>{payment.order?.listingTitle ?? "Marketplace order"}</h2>
      <div className="order-detail-facts">
        <p><strong>Transaction ID</strong><span>{payment.transactionId}</span></p>
        <p><strong>Order</strong><span>{payment.orderId}</span></p>
        <p><strong>Amount</strong><span>{formatAmount(payment.amount)}</span></p>
        <p><strong>Method</strong><span>Stripe Checkout</span></p>
        <p><strong>Payment status</strong><span>{paymentStatusLabels[payment.status]}</span></p>
        {payment.refundStatus ? <p><strong>Refund status</strong><span>{payment.refundStatus}</span></p> : null}
        {payment.lastFailureCode ? <p><strong>Last card attempt</strong><span>{payment.lastFailureCode}</span></p> : null}
        <p><strong>Buyer</strong><span>{payment.buyer?.name ?? "You"}</span></p>
        <p><strong>Seller</strong><span>{payment.seller?.name ?? "Community seller"}</span></p>
        <p><strong>Created</strong><span>{formatDate(payment.createdAt)}</span></p>
        {payment.paidAt ? <p><strong>Paid</strong><span>{formatDate(payment.paidAt)}</span></p> : null}
        {payment.refundedAt ? <p><strong>Refunded</strong><span>{formatDate(payment.refundedAt)}</span></p> : null}
      </div>
      {payment.order ? <Link className="market-action" href={`/dashboard/user/orders/${payment.order.id}`}>View order</Link> : null}
    </article>
  );
}

export function AdminTransactions() {
  const [result, setResult] = useState<{
    items: PaymentTransaction[];
    pagination: {
      page: number;
      totalPages: number;
      total: number;
      hasPreviousPage: boolean;
      hasNextPage: boolean;
    };
  } | null>(null);
  const [status, setStatus] = useState<"all" | PaymentRecordStatus>("all");
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [workingPaymentId, setWorkingPaymentId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedPaymentId, setSelectedPaymentId] = useState("");
  const [selectedPayment, setSelectedPayment] = useState<PaymentTransaction | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{
      items: PaymentTransaction[];
      pagination: {
        page: number;
        totalPages: number;
        total: number;
        hasPreviousPage: boolean;
        hasNextPage: boolean;
      };
    }>(getAdminTransactionsRequestPath(page, status, activeSearch))
      .then((nextResult) => {
        if (active) {
          setResult(nextResult);
          if (nextResult.pagination.page !== page) setPage(nextResult.pagination.page);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResult(null);
          setError(requestError instanceof Error ? requestError.message : "Transactions could not be loaded.");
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
  }, [activeSearch, page, refreshKey, status]);

  useEffect(() => {
    if (!selectedPaymentId) {
      return;
    }
    let active = true;
    authenticatedApiRequest<{ payment: PaymentTransaction }>(
      `/payments/admin/${encodeURIComponent(selectedPaymentId)}`,
    )
      .then(({ payment }) => {
        if (active) setSelectedPayment(payment);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setSelectedPayment(null);
          setDetailError(requestError instanceof Error ? requestError.message : "Transaction details could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => { active = false; };
  }, [detailRefreshKey, selectedPaymentId]);

  function retryTransactions() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  async function refund(payment: PaymentTransaction) {
    if (!window.confirm(`Issue a full test-mode refund for ${formatAmount(payment.amount)}?`)) {
      return;
    }
    setWorkingPaymentId(payment.id);
    setError("");
    setNotice("");
    try {
      const { payment: updated, refundStatus } = await authenticatedApiRequest<{
        payment: PaymentTransaction;
        refundStatus: string;
      }>(`/payments/admin/${encodeURIComponent(payment.id)}/refund`, { method: "POST" });
      setResult((current) => current
        ? { ...current, items: current.items.map((record) => record.id === updated.id ? updated : record) }
        : null);
      setSelectedPayment((current) => current?.id === updated.id ? updated : current);
      setNotice(refundStatus === "succeeded"
        ? "Test refund completed and recorded."
        : `Stripe refund status: ${refundStatus}. The webhook will update the transaction when it completes.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The refund request failed.");
    } finally {
      setWorkingPaymentId("");
    }
  }

  return (
    <section className="dashboard-overview">
      <form className="market-manager-heading" onSubmit={(event) => {
        event.preventDefault();
        setIsLoading(true);
        setPage(1);
        setActiveSearch(search.trim());
        setRefreshKey((current) => current + 1);
      }}>
        <label className="market-field">
          <span>Search transaction or order ID</span>
          <input maxLength={100} onChange={(event) => setSearch(event.target.value)} value={search} />
        </label>
        <label className="market-field">
          <span>Payment status</span>
          <select onChange={(event) => {
            setIsLoading(true);
            setPage(1);
            setStatus(event.target.value as "all" | PaymentRecordStatus);
          }} value={status}>
            <option value="all">All statuses</option>
            {Object.entries(paymentStatusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <button className="market-action market-action-primary" type="submit">Search</button>
      </form>
      {error ? <div className="market-message market-message-error" role="alert">
        <span>{error}</span>
        <button className="market-action" onClick={retryTransactions} type="button">Try again</button>
      </div> : null}
      {notice ? <div className="market-message" role="status">{notice}</div> : null}
      {isLoading ? (
        <div aria-label="Loading transactions" className="dashboard-order-list">
          {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}
        </div>
      ) : result?.items.length ? (
        <div className="order-list">
          {result.items.map((payment) => (
            <div className="admin-transaction-entry" key={payment.id}>
            <article className="order-list-card">
              <span className="order-list-copy">
                <strong>{payment.order?.listingTitle ?? "Marketplace order"}</strong>
                <small>{payment.buyer?.name ?? payment.buyerId} → {payment.seller?.name ?? payment.sellerId} · {formatAmount(payment.amount)} · {formatDate(payment.createdAt)}</small>
                <small>Transaction: {payment.transactionId} · Order: {payment.orderId}</small>
                {payment.refundStatus ? <small>Refund: {payment.refundStatus}</small> : null}
                {payment.lastFailureCode ? <small>Last card attempt: {payment.lastFailureCode}</small> : null}
              </span>
              <span className={`market-status market-status-${payment.status}`}>{paymentStatusLabels[payment.status]}</span>
              <div className="market-management-actions">
                <button
                  aria-controls={selectedPaymentId === payment.id ? `transaction-details-${payment.id}` : undefined}
                  aria-expanded={selectedPaymentId === payment.id}
                  className="market-action"
                  onClick={() => {
                    if (selectedPaymentId === payment.id) {
                      setSelectedPaymentId("");
                      setSelectedPayment(null);
                      setDetailError("");
                      return;
                    }
                    setDetailLoading(true);
                    setDetailError("");
                    setSelectedPayment(null);
                    setSelectedPaymentId(payment.id);
                  }}
                  type="button"
                >
                  {selectedPaymentId === payment.id ? "Hide details" : "View details"}
                </button>
              {payment.status === "paid" ? (
                <button
                  className="market-action market-action-danger"
                  disabled={workingPaymentId === payment.id}
                  onClick={() => void refund(payment)}
                  type="button"
                >
                  {workingPaymentId === payment.id ? "Processing…" : "Issue full refund"}
                </button>
              ) : null}
              </div>
            </article>
            {selectedPaymentId === payment.id ? (
              <section aria-label={`Transaction details ${payment.transactionId}`} className="phase7-detail-panel admin-transaction-details" id={`transaction-details-${payment.id}`}>
                {detailLoading ? <div aria-label="Loading transaction details" className="dashboard-order-skeleton" /> : detailError ? (
                  <div className="market-message market-message-error" role="alert">
                    <span>{detailError}</span>
                    <button className="market-action" onClick={() => {
                      setDetailLoading(true);
                      setDetailRefreshKey((current) => current + 1);
                    }} type="button">Try again</button>
                  </div>
                ) : selectedPayment ? (
                  <div className="phase7-detail-grid">
                    {getAdminPaymentDetailRows(selectedPayment).map(({ label, value }) => (
                      <p key={label}><strong>{label}</strong><span>{value}</span></p>
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}
            </div>
          ))}
          {result.pagination.totalPages > 1 ? (
            <nav aria-label="Admin transaction pages" className="market-pagination">
              <button
                className="market-action"
                disabled={!result.pagination.hasPreviousPage}
                onClick={() => { setIsLoading(true); setPage((current) => current - 1); }}
                type="button"
              >Previous</button>
              <span>Page {result.pagination.page} of {result.pagination.totalPages} · {result.pagination.total} transactions</span>
              <button
                className="market-action"
                disabled={!result.pagination.hasNextPage}
                onClick={() => { setIsLoading(true); setPage((current) => current + 1); }}
                type="button"
              >Next</button>
            </nav>
          ) : null}
        </div>
      ) : !error ? (
        <div className="inventory-empty">
          <p className="empty-title">No transactions match these filters.</p>
          <p className="empty-copy">Verified payment records will appear after Stripe webhooks are processed.</p>
        </div>
      ) : null}
    </section>
  );
}
