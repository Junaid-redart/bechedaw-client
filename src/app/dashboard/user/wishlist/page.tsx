import Link from "next/link";
import { BuyerWishlist } from "@/components/marketplace/buyer-wishlist";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerWishlistPage() {
  await requireSession(["user", "seller"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/user">Buyer dashboard</Link>
      <p className="eyebrow">Saved for later</p>
      <h1>My wishlist</h1>
      <BuyerWishlist />
    </main>
  );
}
