import Link from "next/link";
import { PaymentDetails } from "@/components/marketplace/payment-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerPaymentDetailsPage({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  await requireSession(["user", "seller"]);
  const { paymentId } = await params;
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/user/payments">Back to payment history</Link>
      <p className="eyebrow">Buyer workspace</p>
      <h1>Transaction details</h1>
      <PaymentDetails paymentId={paymentId} />
    </main>
  );
}
