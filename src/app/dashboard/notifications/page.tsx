import { DashboardNotifications } from "@/components/marketplace/dashboard-notifications";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationsPage() {
  const { user } = await requireSession(["user", "seller", "admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Your workspace</p>
      <h1>Order notifications</h1>
      <p className="marketplace-intro">Order updates for your account, with links back to the relevant order.</p>
      <DashboardNotifications role={user.role} />
    </main>
  );
}
