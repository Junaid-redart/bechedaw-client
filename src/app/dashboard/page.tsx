import { redirect } from "next/navigation";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function DashboardRedirectPage() {
  const { user } = await requireSession();

  if (user.role === "admin") {
    redirect("/dashboard/admin");
  }
  if (user.role === "seller") {
    redirect(user.sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status");
  }
  redirect("/dashboard/user");
}
