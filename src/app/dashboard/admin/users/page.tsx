import { AdminUsers } from "@/components/marketplace/admin-users";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>User management</h1>
      <p className="marketplace-intro">Search accounts, review activity, and manage buyer or seller access.</p>
      <AdminUsers />
    </main>
  );
}
