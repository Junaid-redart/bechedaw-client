import { AdminCategories } from "@/components/marketplace/admin-categories";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>Category management</h1>
      <p className="marketplace-intro">Create and maintain the categories sellers use to organize listings.</p>
      <AdminCategories />
    </main>
  );
}
