"use client";

import { useEffect, useState } from "react";
import { publicApiRequest } from "@/lib/public-api";

type Testimonial = {
  rating: number;
  comment: string;
  createdAt: string;
  listingTitle: string;
  reviewerName: string;
  sellerName: string;
};

export function CustomerTestimonials() {
  const [items, setItems] = useState<Testimonial[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    publicApiRequest<{ items: Testimonial[] }>("/reviews/testimonials")
      .then(({ items: testimonials }) => {
        if (active) setItems(testimonials);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, []);

  if (isLoading) {
    return (
      <section aria-label="Loading community reviews" className="testimonial-section section-pad">
        <div aria-hidden="true" className="container-shell testimonial-grid">
          {[0, 1, 2].map((item) => <div className="testimonial-skeleton" key={item} />)}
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
