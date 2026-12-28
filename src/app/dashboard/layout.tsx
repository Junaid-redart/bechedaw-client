import type { ReactNode } from "react";
import { DashboardNavigation } from "@/components/marketplace/dashboard-navigation";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user } = await requireSession();

  return (
    <div className="dashboard-shell">
      <DashboardNavigation role={user.role} sellerStatus={user.sellerStatus} />
      <div className="dashboard-shell-main">{children}</div>
    </div>
  );
}
