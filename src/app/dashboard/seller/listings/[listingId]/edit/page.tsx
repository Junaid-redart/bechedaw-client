import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingEditor } from "@/components/marketplace/listing-editor";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function EditSellerListingPage({
  params,
}: {
  params: Promise<{ listingId: string }>;
}) {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }
  const { listingId } = await params;

  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller/listings">Back to my listings</Link>
      <p className="eyebrow">Seller workspace</p>
      <h1>Edit listing</h1>
      <p className="marketplace-intro">Changes to an approved listing will return it to pending review.</p>
      <ListingEditor listingId={listingId} />
    </main>
  );
}
