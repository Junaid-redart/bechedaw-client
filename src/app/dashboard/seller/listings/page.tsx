import Link from "next/link";
import { redirect } from "next/navigation";
import { SellerListings } from "@/components/marketplace/seller-listings";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerListingsPage() {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }

  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller">Seller dashboard</Link>
      <SellerListings />
    </main>
  );
}
