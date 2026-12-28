import { AdminSellers } from "@/components/marketplace/admin-sellers";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminSellersPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>Seller management</h1>
      <p className="marketplace-intro">Review applications, manage seller access, and inspect listings and order history.</p>
      <AdminSellers />
    </main>
  );
}
