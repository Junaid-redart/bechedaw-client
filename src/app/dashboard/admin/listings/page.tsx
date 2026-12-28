import { AdminListings } from "@/components/marketplace/admin-listings";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminListingsPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>Listing moderation</h1>
      <p className="marketplace-intro">Review submissions before they are visible to the community.</p>
      <AdminListings />
    </main>
  );
}
