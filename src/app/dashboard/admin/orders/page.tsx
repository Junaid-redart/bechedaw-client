import { AdminOrders } from "@/components/marketplace/admin-orders";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>Order management</h1>
      <p className="marketplace-intro">Review platform orders and payment state. Order lifecycle changes remain with the authorized buyer, seller, and verified payment workflows.</p>
      <AdminOrders />
    </main>
  );
}
