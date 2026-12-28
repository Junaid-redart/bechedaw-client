import { redirect } from "next/navigation";
import { SellerApplicationForm } from "@/components/auth/seller-application-form";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BecomeSellerPage() {
  const { user } = await requireSession(["user"]);
  if (user.role !== "user") {
    redirect("/unauthorized");
  }

  return (
    <main className="page-shell container-shell">
      <p className="eyebrow">Seller application</p>
      <h1>Take the next step.</h1>
      <p>Share your business details. Your account remains a buyer account until an administrator approves your application.</p>
      <SellerApplicationForm />
    </main>
  );
}
