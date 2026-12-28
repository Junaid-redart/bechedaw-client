import Link from "next/link";
import { ProfileSettings } from "@/components/marketplace/profile-settings";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerProfilePage() {
  await requireSession(["seller"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller">Seller dashboard</Link>
      <p className="eyebrow">Seller settings</p>
      <h1>Your profile</h1>
      <ProfileSettings role="seller" />
    </main>
  );
}
