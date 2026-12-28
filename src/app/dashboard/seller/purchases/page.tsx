import Link from "next/link";
import { OrderHistory } from "@/components/marketplace/order-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerPurchasesPage() {
  await requireSession(["seller"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller">Seller dashboard</Link>
      <p className="eyebrow">Your buyer activity</p>
      <h1>My purchases</h1>
      <OrderHistory detailBasePath="/dashboard/seller/purchases" mode="buyer" />
    </main>
  );
}
