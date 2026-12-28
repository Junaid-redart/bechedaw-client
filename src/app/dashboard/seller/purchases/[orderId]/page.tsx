import Link from "next/link";
import { OrderDetails } from "@/components/marketplace/order-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerPurchaseDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  await requireSession(["seller"]);
  const { orderId } = await params;
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller/purchases">My purchases</Link>
      <OrderDetails backHref="/dashboard/seller/purchases" mode="buyer" orderId={orderId} />
    </main>
  );
}
