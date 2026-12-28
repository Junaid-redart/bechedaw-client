import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFoundPage() {
  return (
    <main className="page-shell container-shell">
      <p className="eyebrow">404 · A little detour</p>
      <h1>We couldn’t find that page.</h1>
      <p>The link may be out of date, or the page may have moved.</p>
      <div className="hero-actions">
        <Link className="button button-primary" href="/">Return home</Link>
        <Link className="button button-quiet" href="/browse">Explore listings</Link>
      </div>
    </main>
  );
}
