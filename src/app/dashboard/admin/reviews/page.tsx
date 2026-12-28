import { AdminReviews } from "@/components/marketplace/review-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>Review moderation</h1>
      <p className="marketplace-intro">Review buyer feedback, filter the moderation queue, and remove content that violates marketplace standards.</p>
      <AdminReviews />
    </main>
  );
}
