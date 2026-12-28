import Link from "next/link";
import { ProfileSettings } from "@/components/marketplace/profile-settings";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerProfilePage() {
  const { user } = await requireSession(["user", "seller"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/user">Buyer dashboard</Link>
      <p className="eyebrow">Account settings</p>
      <h1>Your profile</h1>
      <ProfileSettings role={user.role === "seller" ? "seller" : "user"} />
    </main>
  );
}
