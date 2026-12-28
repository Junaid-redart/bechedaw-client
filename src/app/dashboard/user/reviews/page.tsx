import Link from "next/link";
import { BuyerReviews } from "@/components/marketplace/review-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerReviewsPage() {
  await requireSession(["user", "seller"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/user">Buyer dashboard</Link>
      <p className="eyebrow">Your marketplace feedback</p>
      <h1>My reviews</h1>
      <p>Reviews are available for orders marked delivered.</p>
      <BuyerReviews />
    </main>
  );
}
