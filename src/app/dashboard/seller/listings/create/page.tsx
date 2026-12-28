import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingEditor } from "@/components/marketplace/listing-editor";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function CreateSellerListingPage() {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }

  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller/listings">Back to my listings</Link>
      <p className="eyebrow">Seller workspace</p>
      <h1>Create a listing</h1>
      <p className="marketplace-intro">Share clear details so the community can make an informed choice.</p>
      <ListingEditor />
    </main>
  );
}
