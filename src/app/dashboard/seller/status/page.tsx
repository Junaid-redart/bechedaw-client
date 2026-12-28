import { redirect } from "next/navigation";
import { SellerApplicationForm } from "@/components/auth/seller-application-form";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerStatusPage() {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus === "approved") {
    redirect("/dashboard/seller");
  }

  return (
    <main className="page-shell container-shell">
      <p className="eyebrow">Seller account status</p>
      <h1>{user.sellerStatus === "rejected" ? "Your application needs another look." : "Your application is pending."}</h1>
      <p>Seller-only access remains disabled until an administrator approves the application.</p>
      <SellerApplicationForm />
    </main>
  );
}
