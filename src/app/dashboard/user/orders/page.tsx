import Link from "next/link";
import { OrderHistory } from "@/components/marketplace/order-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerOrdersPage() {
  await requireSession(["user", "seller"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/user">Buyer dashboard</Link>
      <p className="eyebrow">Your purchases</p>
      <h1>My orders</h1>
      <p>Track seller confirmation, shipping, and delivery status.</p>
      <OrderHistory detailBasePath="/dashboard/user/orders" mode="buyer" />
    </main>
  );
}
