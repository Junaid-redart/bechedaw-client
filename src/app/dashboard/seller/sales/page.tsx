import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderHistory } from "@/components/marketplace/order-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerSalesPage() {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller">Seller dashboard</Link>
      <p className="eyebrow">Your sales</p>
      <h1>Orders to fulfill</h1>
      <p>Confirm new orders, then mark them shipped. Buyers can mark delivery after receipt.</p>
      <OrderHistory detailBasePath="/dashboard/seller/sales" mode="seller" />
    </main>
  );
}
