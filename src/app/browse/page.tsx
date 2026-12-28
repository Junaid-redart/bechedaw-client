import type { Metadata } from "next";
import { ListingsExplorer } from "@/components/marketplace/listings-explorer";

export const metadata: Metadata = { title: "Browse listings" };

export default function BrowsePage() {
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">The marketplace</p>
      <h1>Browse listings</h1>
      <p className="marketplace-intro">Find thoughtful pre-loved goods from verified community sellers.</p>
      <ListingsExplorer />
    </main>
  );
}
