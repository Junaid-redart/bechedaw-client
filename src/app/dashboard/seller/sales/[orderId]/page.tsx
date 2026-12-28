import Link from "next/link";
import { redirect } from "next/navigation";
import { OrderDetails } from "@/components/marketplace/order-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }
  const { orderId } = await params;
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/seller/sales">Seller orders</Link>
      <OrderDetails backHref="/dashboard/seller/sales" mode="seller" orderId={orderId} />
    </main>
  );
}
