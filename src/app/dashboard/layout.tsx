import type { ReactNode } from "react";
import Link from "next/link";
import { DashboardNavigation } from "@/components/marketplace/dashboard-navigation";
import { getDashboardProfileHref } from "@/lib/dashboard-navigation-model";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user } = await requireSession();
  const profileHref = getDashboardProfileHref(user.role, user.sellerStatus);
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "B";

  return (
    <div className="dashboard-shell">
      <header className="dashboard-header">
        <Link aria-label="Bechedaw home" className="dashboard-brand" href="/">
          <span className="dashboard-brand-mark" aria-hidden="true">B</span>
          <span>Bechedaw <small>Dashboard</small></span>
        </Link>
        <div className="dashboard-account">
          <span aria-hidden="true" className="dashboard-account-avatar">{initials}</span>
          <span className="dashboard-account-copy">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </span>
          <Link className="dashboard-account-link" href={profileHref}>
            {user.role === "admin" ? "Admin workspace" : user.role === "seller" && user.sellerStatus !== "approved" ? "Seller status" : "Account"}
          </Link>
        </div>
      </header>
      <DashboardNavigation role={user.role} sellerStatus={user.sellerStatus} />
      <div className="dashboard-shell-main">{children}</div>
    </div>
  );
}
