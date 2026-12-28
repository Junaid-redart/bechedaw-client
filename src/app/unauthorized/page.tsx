import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Unauthorized" };

export default function UnauthorizedPage() {
  return (
    <main className="page-shell container-shell">
      <p className="eyebrow">Access restricted</p>
      <h1>This area isn’t available to this account.</h1>
      <p>Sign in with an account that has the required role or return to the marketplace.</p>
      <Link className="button button-primary" href="/">Return home</Link>
    </main>
  );
}
