"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceOrder, OrderStatus } from "@/lib/order-types";
import {
  getOrderHistoryRequestPath,
  hasOrderHistoryFilters,
  type OrderStatusFilter,
  type PaymentStatusFilter,
} from "@/lib/order-history-model";
import { formatPrice } from "./listing-card";

const statusLabels: Record<OrderStatus, string> = {
  pending: "Awaiting seller confirmation",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function OrderHistory({
  mode,
  detailBasePath,
}: {
  mode: "buyer" | "seller";
  detailBasePath: string;
}) {
  const [orders, setOrders] = useState<MarketplaceOrder[] | null>(null);
  const [pagination, setPagination] = useState<{ page: number; totalPages: number; total: number; hasPreviousPage: boolean; hasNextPage: boolean } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<OrderStatusFilter>("all");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusFilter>("all");
  const endpoint = getOrderHistoryRequestPath(mode, page, status, paymentStatus);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{
      items: MarketplaceOrder[];
      pagination: { page: number; totalPages: number; total: number; hasPreviousPage: boolean; hasNextPage: boolean };
    }>(endpoint)
      .then(({ items, pagination: resultPagination }) => {
        if (active) {
          setOrders(items);
          setPagination(resultPagination);
          if (resultPagination.page !== page) setPage(resultPagination.page);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Your orders could not be loaded.");
          setOrders(null);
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
  }, [endpoint, page, refreshKey]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  function clearFilters() {
    setStatus("all");
    setPaymentStatus("all");
    setPage(1);
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  const filters = (
    <OrderHistoryFilters
      mode={mode}
      onClear={clearFilters}
      onPaymentStatusChange={(value) => { setPaymentStatus(value); setPage(1); setIsLoading(true); }}
      onStatusChange={(value) => { setStatus(value); setPage(1); setIsLoading(true); }}
      paymentStatus={paymentStatus}
      status={status}
    />
  );

  if (isLoading) {
    return <section className="order-history">{filters}<div aria-label="Loading orders" className="dashboard-order-list">
      {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}
    </div></section>;
  }
  if (error || !orders) {
    return <section className="order-history">{filters}<div className="market-message market-message-error" role="alert">
      <span>{error || "Your orders are unavailable."}</span>
      <button className="market-action" onClick={retry} type="button">Try again</button>
    </div></section>;
  }
  if (orders.length === 0) {
    return <section className="order-history">{filters}<div className="inventory-empty">
      <p className="empty-title">{hasOrderHistoryFilters(status, paymentStatus) ? "No orders match these filters." : mode === "buyer" ? "No purchases yet." : "No sales orders yet."}</p>
      <p className="empty-copy">
        {hasOrderHistoryFilters(status, paymentStatus)
          ? "Change the status filters to see other orders."
          : mode === "buyer"
            ? "Orders for available listings will be tracked here."
            : "Orders placed for your listings will appear here for confirmation."}
      </p>
      {hasOrderHistoryFilters(status, paymentStatus)
        ? <button className="market-action" onClick={clearFilters} type="button">Clear filters</button>
        : mode === "buyer" ? <Link className="market-action market-action-primary" href="/browse">Browse listings</Link> : null}
    </div></section>;
  }

  return (
    <section className="order-history">
      {filters}
      <div className="order-list" aria-live="polite">
      {orders.map((order) => (
        <article className="order-list-card" key={order.id}>
          <Link className="order-list-main" href={`${detailBasePath}/${order.id}`}>
            <span className="order-list-copy">
              <strong>{order.listing.title}</strong>
              <small>                {mode === "seller" ? `Buyer: ${order.buyer?.name ?? "Community buyer"} | ` : ""}                {formatDate(order.createdAt)} | {formatPrice(order.amount)}
              </small>
              <small>Payment: {order.paymentStatus}</small>
            </span>
            <span className={`market-status market-status-${order.status}`}>{statusLabels[order.status]}</span>
          </Link>
          {mode === "buyer" && order.status === "delivered" && order.buyerId !== order.sellerId ? (
            <Link className="market-action" href={`/dashboard/user/orders/${order.id}/review`}>
              {order.reviewSubmitted ? "View your review" : "Leave a review"}
            </Link>
          ) : null}
        </article>
      ))}
      </div>
      {pagination && pagination.totalPages > 1 ? (
        <nav aria-label="Order history pages" className="market-pagination">
          <button className="market-action" disabled={!pagination.hasPreviousPage} onClick={() => { setPage(page - 1); setIsLoading(true); }} type="button">Previous</button>          <span>Page {pagination.page} of {pagination.totalPages} | {pagination.total} orders</span>
          <button className="market-action" disabled={!pagination.hasNextPage} onClick={() => { setPage(page + 1); setIsLoading(true); }} type="button">Next</button>
        </nav>
      ) : null}
    </section>
  );
}

function OrderHistoryFilters({
  mode,
  status,
  paymentStatus,
  onStatusChange,
  onPaymentStatusChange,
  onClear,
}: {
  mode: "buyer" | "seller";
  status: OrderStatusFilter;
  paymentStatus: PaymentStatusFilter;
  onStatusChange: (value: OrderStatusFilter) => void;
  onPaymentStatusChange: (value: PaymentStatusFilter) => void;
  onClear: () => void;
}) {
  return (
    <div aria-label="Filter order history" className="order-history-filters" role="group">
      <label className="market-field" htmlFor={`${mode}-order-status`}>
        <span>Order status</span>
        <select id={`${mode}-order-status`} onChange={(event) => onStatusChange(event.target.value as OrderStatusFilter)} value={status}>
          <option value="all">All order statuses</option>
          {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="market-field" htmlFor={`${mode}-payment-status`}>
        <span>Payment status</span>
        <select id={`${mode}-payment-status`} onChange={(event) => onPaymentStatusChange(event.target.value as PaymentStatusFilter)} value={paymentStatus}>
          <option value="all">All payment statuses</option>
          {(["unpaid", "pending", "paid", "failed", "cancelled", "refunded"] as const).map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>
      {hasOrderHistoryFilters(status, paymentStatus) ? <button className="market-action" onClick={onClear} type="button">Clear filters</button> : null}
    </div>
  );
}

export function OrderDetails({
  orderId,
  mode,
  backHref,
}: {
  orderId: string;
  mode: "buyer" | "seller";
  backHref: string;
}) {
  const [order, setOrder] = useState<MarketplaceOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const handledCheckoutRedirect = useRef(false);
  const endpoint = mode === "buyer" ? `/orders/${encodeURIComponent(orderId)}` : `/orders/sales/${encodeURIComponent(orderId)}`;

  useEffect(() => {
    if (handledCheckoutRedirect.current || mode !== "buyer") {
      return;
    }
    const parameters = new URLSearchParams(window.location.search);
    const checkoutResult = parameters.get("checkout");
    const sessionId = parameters.get("session_id");
    if (!checkoutResult) {
      return;
    }
    handledCheckoutRedirect.current = true;
    if (checkoutResult === "success") {
      window.history.replaceState({}, "", window.location.pathname);
      window.location.reload();
      return;
    }
    if (checkoutResult === "cancelled" && sessionId) {
      authenticatedApiRequest<{ status: string }>("/payments/checkout-session/cancel", {
        method: "POST",
        body: JSON.stringify({ sessionId }),
      })
        .then(({ status }) => {
          setPaymentNotice(status === "cancelled"
            ? "Checkout was cancelled. You can try paying again or cancel the order."
            : "Stripe is still confirming this checkout. The order has not been marked paid.");
          setRefreshKey((current) => current + 1);
        })
        .catch((requestError: unknown) => {
          setPaymentNotice(requestError instanceof Error
            ? requestError.message
            : "The checkout status could not be verified.");
        });
    }
  }, [mode]);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ order: MarketplaceOrder }>(endpoint)
      .then(({ order: result }) => {
        if (active) {
          setOrder(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "This order could not be loaded.");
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

  async function runAction(action: "confirm" | "ship" | "deliver" | "cancel") {
    if (!order) {
      return;
    }
    if (action === "cancel" && !window.confirm("Cancel this order? The listing will become available again.")) {
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const { order: updated } = await authenticatedApiRequest<{ order: MarketplaceOrder }>(
        `/orders/${encodeURIComponent(order.id)}/${action}`,
        { method: "PATCH" },
      );
      setOrder(updated);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The order status could not be updated.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function beginPayment() {
    if (!order) {
      return;
    }
    setIsPaying(true);
    setError("");
    try {
      const { checkoutUrl } = await authenticatedApiRequest<{ paymentId: string; checkoutUrl: string }>(
        "/payments/checkout-session",
        { method: "POST", body: JSON.stringify({ orderId: order.id }) },
      );
      window.location.assign(checkoutUrl);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Secure checkout could not be started.");
    } finally {
      setIsPaying(false);
    }
  }

  if (isLoading) {
    return <div aria-label="Loading order details" className="dashboard-order-skeleton" />;
  }
  if (error && !order) {
    return <div className="market-message market-message-error" role="alert">
      <p>{error}</p>
      <button className="market-action" onClick={() => {
        setIsLoading(true);
        setRefreshKey((current) => current + 1);
      }} type="button">Try again</button>
      <Link className="market-action" href={backHref}>Back to orders</Link>
    </div>;
  }
  if (!order) {
    return <div className="inventory-empty"><p className="empty-title">This order is not available.</p></div>;
  }

  const activeStatuses: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered"];
  const currentStep = activeStatuses.indexOf(order.status);
  const actions = mode === "seller"
    ? order.status === "confirmed" ? [{ action: "ship" as const, label: "Mark as shipped" }] : []
    : order.status === "shipped" ? [{ action: "deliver" as const, label: "Mark as delivered" }] : [];

  return (
    <section className="order-detail-workspace">
      <Link className="market-back-link" href={backHref}>Back to orders</Link>
      {error ? <div className="market-message market-message-error" role="alert">{error}</div> : null}
      {paymentNotice ? <div className="market-message" role="status">{paymentNotice}</div> : null}
      <article className="order-detail-card">
        <div className="order-detail-heading">
          <div>
            <p className="eyebrow">Order {order.id.slice(-8).toUpperCase()}</p>
            <h1>{order.listing.title}</h1>
          </div>
          <span className={`market-status market-status-${order.status}`}>{statusLabels[order.status]}</span>
        </div>
        <div className="order-detail-product">
          {order.listing.images[0]
            ? <div className="order-detail-image"><Image alt={order.listing.title} fill sizes="160px" src={order.listing.images[0]} unoptimized /></div>
            : null}
          <div>            <p>{order.listing.categoryName ?? "Marketplace"} | {order.listing.condition} | {order.listing.location}</p>
            <strong>{formatPrice(order.amount)}</strong>
            <p>Placed {formatDate(order.createdAt)}</p>
          </div>
        </div>
        <div className="order-detail-facts">
          <p><strong>Order status</strong><span>{statusLabels[order.status]}</span></p>
          <p><strong>Payment status</strong><span>{order.paymentStatus}</span></p>
          <p><strong>{mode === "seller" ? "Buyer" : "Seller"}</strong>
            <span>{mode === "seller" ? order.buyer?.name ?? "Community buyer" : order.seller?.businessName || order.seller?.name || "Community seller"}</span>
          </p>
          {mode === "seller" && order.buyer?.phone
            ? <p><strong>Buyer phone</strong><span>{order.buyer.phone}</span></p>
            : null}
          <p><strong>Shipping address</strong><span>{order.shippingAddress}</span></p>
        </div>
        {order.status !== "cancelled" && order.status !== "refunded" ? (
          <ol aria-label="Order progress" className="order-timeline">
            {activeStatuses.map((status, index) => {
              const statusEvent = order.statusHistory?.find((entry) => entry.status === status);
              return (
                <li className={index <= currentStep ? "order-timeline-complete" : ""} key={status}>
                  <span aria-hidden="true" />
                  <span>
                    {statusLabels[status]}
                    {statusEvent ? <small>{formatDate(statusEvent.at)}</small> : null}
                  </span>
                </li>
              );
            })}
          </ol>
        ) : null}
        <p className="order-payment-note">Order progress and payment status are tracked separately. A verified Stripe webhook is required to confirm payment.</p>
        {actions.length ? (
          <div className="market-dashboard-links">
            {actions.map(({ action, label }) => (
              <button
                className="market-action market-action-primary"
                disabled={isSubmitting}
                key={action}
                onClick={() => void runAction(action)}
                type="button"
              >
                {isSubmitting ? "Updating…" : label}
              </button>
            ))}
          </div>
        ) : null}
        {mode === "buyer" && order.status === "pending" &&
        ["unpaid", "pending", "failed", "cancelled"].includes(order.paymentStatus) ? (
          <div className="market-dashboard-links">
            <button className="market-action market-action-primary" disabled={isPaying} onClick={() => void beginPayment()} type="button">
              {isPaying
                ? "Preparing secure checkout…"
                : order.paymentStatus === "pending"
                  ? "Continue secure checkout"
                  : order.paymentStatus === "unpaid"
                    ? "Pay securely"
                    : "Try payment again"}
            </button>
            <button
              className="market-action market-action-danger"
              disabled={isSubmitting}
              onClick={() => void runAction("cancel")}
              type="button"
            >
              Cancel order
            </button>
          </div>
        ) : null}
        {mode === "buyer" && order.paymentStatus === "paid" ? (
          <Link className="market-action" href={`/dashboard/user/payments?orderId=${encodeURIComponent(order.id)}`}>
            View payment transaction
          </Link>
        ) : null}
        {mode === "buyer" && order.status === "delivered" && order.buyerId !== order.sellerId ? (
          <Link className="market-action market-action-primary" href={`/dashboard/user/orders/${order.id}/review`}>
            {order.reviewSubmitted ? "View your review" : "Leave a review"}
          </Link>
        ) : null}
      </article>
    </section>
  );
}
