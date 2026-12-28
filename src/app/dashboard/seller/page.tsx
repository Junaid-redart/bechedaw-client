import { redirect } from "next/navigation";
import { requireSession } from "@/lib/server-session";
import { SellerDashboard } from "@/components/marketplace/seller-dashboard";

export const dynamic = "force-dynamic";

export default async function SellerDashboardPage() {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }

  return (
    <main className="page-shell container-shell">
      <p className="eyebrow">Seller workspace</p>
      <h1>Welcome, {user.name}.</h1>
      <p>Your seller account is approved. New and updated listings are reviewed before they appear publicly.</p>
      <SellerDashboard />
    </main>
  );
}
