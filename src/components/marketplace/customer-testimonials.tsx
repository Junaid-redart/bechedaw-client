"use client";

import { useEffect, useState } from "react";
import { publicApiRequest } from "@/lib/public-api";
import { parseTestimonialsResponse, type CommunityTestimonial } from "@/lib/testimonial-model";

export function CustomerTestimonials() {
  const [items, setItems] = useState<CommunityTestimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    publicApiRequest<unknown>("/reviews/testimonials")
      .then((response) => {
        const testimonials = parseTestimonialsResponse(response);
        if (active) {
          setItems(testimonials ?? []);
          setError(testimonials === null);
        }
      })
      .catch(() => {
        if (active) {
          setItems([]);
          setError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  if (isLoading) {
    return (
      <section aria-label="Loading community reviews" className="testimonial-section section-pad">
        <div aria-hidden="true" className="container-shell testimonial-grid">
          {[0, 1, 2].map((item) => <div className="testimonial-skeleton" key={item} />)}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section aria-labelledby="community-reviews-heading" className="testimonial-section section-pad">
        <div className="container-shell">
          <div className="section-heading">
            <p className="eyebrow">From real exchanges</p>
            <h2 id="community-reviews-heading">A little trust, <em>passed along.</em></h2>
          </div>
          <div className="market-message market-message-error" role="alert">
            <span>Community reviews are unavailable right now.</span>
            <button className="market-action" onClick={() => {
              setError(false);
              setIsLoading(true);
              setRetryKey((current) => current + 1);
            }} type="button">Try again</button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="community-reviews-heading" className="testimonial-section section-pad">
      <div className="container-shell">
        <div className="section-heading">
          <p className="eyebrow">From real exchanges</p>
          <h2 id="community-reviews-heading">A little trust, <em>passed along.</em></h2>
        </div>
        <div className="testimonial-grid">
          {items.map((item, index) => (
            <article className="testimonial-card" key={`${item.createdAt}-${index}`}>
              <p aria-label={`${item.rating} out of 5 stars`} className="testimonial-rating">{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</p>
              <blockquote>“{item.comment}”</blockquote>
              <p className="testimonial-byline"><strong>{item.reviewerName}</strong><span>Bought {item.listingTitle} from {item.sellerName}</span></p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
