import Link from "next/link";
import { OrderDetails } from "@/components/marketplace/order-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  await requireSession(["user", "seller"]);
  const { orderId } = await params;
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/user/orders">My orders</Link>
      <OrderDetails backHref="/dashboard/user/orders" mode="buyer" orderId={orderId} />
    </main>
  );
}
