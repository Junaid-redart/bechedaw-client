import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container-shell footer-main">
        <div className="footer-brand">
          <Link aria-label="Bechedaw home" className="brand" href="/">
            <span aria-hidden="true" className="brand-mark">b.</span>
            <span className="brand-name">bechedaw<span>.</span></span>
          </Link>
          <p>A community marketplace for useful things, thoughtful people, and a better next chapter.</p>
        </div>
        <nav aria-label="Explore" className="footer-column">
          <h3>Explore</h3>
          <Link href="/browse">Browse listings</Link>
          <Link href="/categories">Categories</Link>
          <Link href="/register?intent=sell">Start selling</Link>
        </nav>
        <nav aria-label="Bechedaw" className="footer-column">
          <h3>Bechedaw</h3>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/terms">Terms of use</Link>
        </nav>
        <div className="footer-newsletter">
          <h3>A note from the neighbourhood</h3>
          <p>Our occasional newsletter is getting ready. Subscription will be available soon.</p>
          <div className="newsletter-form">
            <label className="sr-only" htmlFor="newsletter-email">Your email address</label>
            <input autoComplete="email" disabled id="newsletter-email" name="email" placeholder="Subscriptions open soon" type="email" />
            <button aria-label="Join the newsletter when subscriptions open" disabled type="button">
              <ArrowUpRight aria-hidden="true" size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="container-shell footer-bottom">
        <span>© {new Date().getFullYear()} Bechedaw.com. Made for the next chapter.</span>
        <div aria-label="Social links" className="footer-socials">
          <span>Follow along</span>
          <span>Instagram · soon</span>
          <span>X · soon</span>
        </div>
      </div>
    </footer>
  );
}
