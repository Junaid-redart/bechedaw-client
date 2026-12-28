import { requireSession } from "@/lib/server-session";
import { AdminDashboard } from "@/components/marketplace/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { user } = await requireSession(["admin"]);

  return (
    <main className="page-shell container-shell">
      <p className="eyebrow">Administrator access</p>
      <h1>Welcome, {user.name}.</h1>
      <p>Your account is authenticated with the administrator role. Review new listings and keep marketplace categories organized.</p>
      <AdminDashboard />
    </main>
  );
}
