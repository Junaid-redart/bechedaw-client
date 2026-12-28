import Link from "next/link";
import { ReviewForm } from "@/components/marketplace/review-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerOrderReviewPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  await requireSession(["user", "seller"]);
  const { orderId } = await params;
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href={`/dashboard/user/orders/${encodeURIComponent(orderId)}`}>Back to order</Link>
      <p className="eyebrow">Delivered order feedback</p>
      <h1>Review your purchase</h1>
      <p>Your review helps the community make informed marketplace choices.</p>
      <ReviewForm orderId={orderId} />
    </main>
  );
}
