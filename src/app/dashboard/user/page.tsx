import Link from "next/link";
import { requireSession } from "@/lib/server-session";
import { BuyerDashboard } from "@/components/marketplace/buyer-dashboard";

export const dynamic = "force-dynamic";

export default async function UserDashboardPage() {
  const { user } = await requireSession(["user", "seller"]);

  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Buyer workspace</p>
      <h1>Welcome, {user.name}.</h1>
      <p>Your orders, saved listings, and account details are backed by your Bechedaw account.</p>
      <div className="account-summary">
        <p><strong>Email</strong><span>{user.email}</span></p>
        <p><strong>Account role</strong><span>{user.role}</span></p>
        {user.role === "seller" ? <p><strong>Seller status</strong><span>{user.sellerStatus}</span></p> : null}
      </div>
      {user.role === "user" ? <Link className="text-link" href="/dashboard/user/become-seller">Apply to become a seller</Link> : null}
      <BuyerDashboard />
    </main>
  );
}
