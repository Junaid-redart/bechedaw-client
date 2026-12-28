"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { MarketplaceReview, PageResult } from "@/lib/phase7-types";
import { formatPrice } from "./listing-card";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-BD", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function Rating({ value }: { value: number }) {
  return <span aria-label={`${value} out of 5 stars`} className="phase7-rating">{`${"★".repeat(value)}${"☆".repeat(5 - value)}`}</span>;
}

export function BuyerReviews() {
  const [results, setResults] = useState<PageResult<MarketplaceReview> | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<PageResult<MarketplaceReview>>(`/reviews/mine?page=${page}&limit=10`)
      .then((result) => {
        if (active) {
          setResults(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResults(null);
          setError(requestError instanceof Error ? requestError.message : "Your reviews could not be loaded.");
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
  }, [page, refreshKey]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((current) => current + 1);
  }

  if (isLoading) {
    return <div aria-label="Loading reviews" className="dashboard-order-list">
      {Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}
    </div>;
  }
  if (error || !results) {
    return <div className="market-message market-message-error" role="alert">
      <span>{error || "Your reviews are unavailable."}</span>
      <button className="market-action" onClick={retry} type="button">Try again</button>
    </div>;
  }
  if (results.items.length === 0) {
    return <div className="inventory-empty">
      <p className="empty-title">No reviews submitted yet.</p>
      <p className="empty-copy">After an order is delivered, you can leave a review from its details.</p>
      <Link className="market-action market-action-primary" href="/dashboard/user/orders">View my orders</Link>
    </div>;
  }

  return (
    <>
      <div className="phase7-list">
        {results.items.map((review) => (
          <article className="phase7-card" key={review.id}>
            <div className="phase7-card-heading">
              <div>
                <p className="eyebrow">{review.removedAt ? "Moderated review" : "Your review"} · {formatDate(review.createdAt)}</p>
                <h2>{review.listing.title}</h2>
              </div>
              <Rating value={review.rating} />
            </div>
            {review.removedAt ? (
              <p className="market-message">This review was removed by an administrator and is no longer visible.</p>
            ) : (
              <p className="phase7-review-comment">{review.comment}</p>
            )}
            <p className="phase7-card-meta">
              Seller: {review.seller?.businessName || review.seller?.name || "Seller unavailable"} · Order {review.orderId.slice(-8).toUpperCase()}
            </p>
            <Link className="market-action" href={`/dashboard/user/orders/${review.orderId}`}>View order · {formatPrice(review.order.amount)}</Link>
          </article>
        ))}
      </div>
      {results.pagination.totalPages > 1 ? (
        <nav aria-label="Review pages" className="market-pagination">
          <button className="market-action" disabled={!results.pagination.hasPreviousPage} onClick={() => { setIsLoading(true); setPage((value) => value - 1); }} type="button">Previous</button>
          <span>Page {results.pagination.page} of {results.pagination.totalPages}</span>
          <button className="market-action" disabled={!results.pagination.hasNextPage} onClick={() => { setIsLoading(true); setPage((value) => value + 1); }} type="button">Next</button>
        </nav>
      ) : null}
    </>
  );
}

export function ReviewForm({ orderId }: { orderId: string }) {
  const [eligible, setEligible] = useState(false);
  const [orderStatus, setOrderStatus] = useState("");
  const [review, setReview] = useState<MarketplaceReview | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{
      eligible: boolean;
      orderStatus: string;
      review: MarketplaceReview | null;
    }>(`/reviews/orders/${encodeURIComponent(orderId)}`)
      .then((result) => {
        if (active) {
          setEligible(result.eligible);
          setOrderStatus(result.orderStatus);
          setReview(result.review);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "The order review status could not be checked.");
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
  }, [orderId, refreshKey]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setIsSubmitting(true);
    try {
      const { review: submitted } = await authenticatedApiRequest<{ review: MarketplaceReview }>("/reviews", {
        method: "POST",
        body: JSON.stringify({ orderId, rating, comment }),
      });
      setReview(submitted);
      setEligible(false);
      setNotice("Your review was submitted.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your review could not be submitted.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <div aria-label="Loading review form" className="dashboard-order-skeleton" />;
  }
  if (error && !review && !orderStatus) {
    return <div className="market-message market-message-error" role="alert">
      <span>{error}</span>
      <button className="market-action" onClick={() => { setIsLoading(true); setRefreshKey((value) => value + 1); }} type="button">Try again</button>
    </div>;
  }

  return (
    <section className="phase7-review-form">
      {error ? <div className="market-message market-message-error" role="alert">{error}</div> : null}
      {notice ? <div className="phase7-toast" role="status">{notice}</div> : null}
      {review ? (
        <article className="phase7-card">
          <div className="phase7-card-heading">
            <h2>{review.listing.title}</h2>
            <Rating value={review.rating} />
          </div>
          {review.removedAt
            ? <p className="market-message">This review was removed by an administrator and is no longer visible.</p>
            : <p className="phase7-review-comment">{review.comment}</p>}
          <p className="phase7-card-meta">Submitted {formatDate(review.createdAt)}</p>
        </article>
      ) : eligible ? (
        <form className="market-form" onSubmit={(event) => void submitReview(event)}>
          <label className="market-field" htmlFor="review-rating">
            <span>Rating</span>
            <select id="review-rating" onChange={(event) => setRating(Number(event.target.value))} value={rating}>
              {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} {value === 1 ? "star" : "stars"}</option>)}
            </select>
          </label>
          <label className="market-field" htmlFor="review-comment">
            <span>Your experience</span>
            <textarea id="review-comment" maxLength={1_000} minLength={10} onChange={(event) => setComment(event.target.value)} required rows={6} value={comment} />
            <small>Share a helpful, honest review in 10–1,000 characters.</small>
          </label>
          <button className="market-action market-action-primary" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Submitting…" : "Submit review"}
          </button>
        </form>
      ) : (
        <div className="inventory-empty">
          <p className="empty-title">{orderStatus === "delivered" ? "This order already has a review." : "A review is not available yet."}</p>
          <p className="empty-copy">You can review an order only after it has been delivered.</p>
          <Link className="market-action" href={`/dashboard/user/orders/${orderId}`}>Return to order</Link>
        </div>
      )}
    </section>
  );
}

export function AdminReviews() {
  const [results, setResults] = useState<PageResult<MarketplaceReview> | null>(null);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [status, setStatus] = useState<"visible" | "removed" | "all">("visible");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "10", status });
    if (appliedSearch) params.set("q", appliedSearch);
    if (rating) params.set("rating", rating);
    authenticatedApiRequest<PageResult<MarketplaceReview>>(`/reviews/admin?${params}`)
      .then((result) => {
        if (active) {
          setResults(result);
          setError("");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setResults(null);
          setError(requestError instanceof Error ? requestError.message : "Reviews could not be loaded.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [appliedSearch, page, rating, refreshKey, status]);

  function retry() {
    setIsLoading(true);
    setRefreshKey((value) => value + 1);
  }

  function searchReviews(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setPage(1);
    setAppliedSearch(search.trim());
  }

  async function removeReview(review: MarketplaceReview) {
    if (!window.confirm(`Remove this review for "${review.listing.title}"? The order record will remain unchanged.`)) {
      return;
    }
    setBusyId(review.id);
    setError("");
    setNotice("");
    try {
      await authenticatedApiRequest(`/reviews/admin/${encodeURIComponent(review.id)}`, {
        method: "DELETE",
        body: JSON.stringify({ reason: "Removed by administrator after review." }),
      });
      setNotice("Review removed. The order and its history were preserved.");
      retry();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The review could not be removed.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="market-admin-manager">
      <div className="market-admin-filters">
        <label className="market-field" htmlFor="review-status"><span>Review status</span>
          <select id="review-status" onChange={(event) => { setIsLoading(true); setPage(1); setStatus(event.target.value as typeof status); }} value={status}>
            <option value="visible">Visible</option><option value="removed">Removed</option><option value="all">All reviews</option>
          </select>
        </label>
        <label className="market-field" htmlFor="review-rating"><span>Rating</span>
          <select id="review-rating" onChange={(event) => { setIsLoading(true); setPage(1); setRating(event.target.value); }} value={rating}>
            <option value="">All ratings</option>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}
          </select>
        </label>
        <form className="market-admin-search" onSubmit={searchReviews}>
          <label className="market-field" htmlFor="review-search"><span>Search comment or order ID</span>
            <input id="review-search" maxLength={120} onChange={(event) => setSearch(event.target.value)} value={search} />
          </label>
          <button className="market-action market-action-primary" type="submit">Search</button>
        </form>
      </div>
      {error ? <div className="market-message market-message-error" role="alert"><span>{error}</span><button className="market-action" onClick={retry} type="button">Try again</button></div> : null}
      {notice ? <div className="phase7-toast" role="status">{notice}</div> : null}
      {isLoading ? (
        <div aria-label="Loading reviews" className="phase7-list">{Array.from({ length: 3 }, (_, index) => <div aria-hidden="true" className="dashboard-order-skeleton" key={index} />)}</div>
      ) : error ? null : results?.items.length ? (
        <>
          <div className="phase7-list">
            {results.items.map((review) => (
              <article className="phase7-card" key={review.id}>
                <div className="phase7-card-heading">
                  <div><p className="eyebrow">Order {review.orderId.slice(-8).toUpperCase()} · {formatDate(review.createdAt)}</p><h2>{review.listing.title}</h2></div>
                  <Rating value={review.rating} />
                </div>
                <p className="phase7-review-comment">{review.comment}</p>
                <p className="phase7-card-meta">
                  Reviewer: {review.reviewer?.name ?? "Unavailable"}{review.reviewer?.email ? ` (${review.reviewer.email})` : ""}
                  {" · "}Seller: {review.seller?.businessName || review.seller?.name || "Unavailable"}
                  {" · "}Order: {review.order.status} · {formatPrice(review.order.amount)}
                </p>
                {review.removedAt ? (
                  <p className="market-message">Removed {formatDate(review.removedAt)}{review.removalReason ? ` · ${review.removalReason}` : ""}</p>
                ) : (
                  <div className="market-management-actions">
                    {review.reviewer ? <Link className="market-action" href={`/dashboard/admin/users/${review.reviewer.id}`}>Reviewer details</Link> : null}
                    <button className="market-action market-action-danger" disabled={busyId === review.id} onClick={() => void removeReview(review)} type="button">
                      {busyId === review.id ? "Removing…" : "Remove review"}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
          {results.pagination.totalPages > 1 ? (
            <nav aria-label="Admin review pages" className="market-pagination">
              <button className="market-action" disabled={!results.pagination.hasPreviousPage} onClick={() => { setIsLoading(true); setPage((value) => value - 1); }} type="button">Previous</button>
              <span>Page {results.pagination.page} of {results.pagination.totalPages} · {results.pagination.total} reviews</span>
              <button className="market-action" disabled={!results.pagination.hasNextPage} onClick={() => { setIsLoading(true); setPage((value) => value + 1); }} type="button">Next</button>
            </nav>
          ) : null}
        </>
      ) : (
        <div className="inventory-empty"><p className="empty-title">No reviews match these filters.</p><p className="empty-copy">Try another status, rating, or search term.</p></div>
      )}
    </section>
  );
}
