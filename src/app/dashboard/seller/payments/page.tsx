import { redirect } from "next/navigation";
import { PaymentHistory } from "@/components/marketplace/payment-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function SellerPaymentsPage() {
  const { user } = await requireSession(["seller"]);
  if (user.sellerStatus !== "approved") {
    redirect("/dashboard/seller/status");
  }
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Seller workspace</p>
      <h1>Payment history</h1>
      <p className="marketplace-intro">Verified Stripe payments for orders on your listings.</p>
      <PaymentHistory mode="seller" />
    </main>
  );
}
