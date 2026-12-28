import { PaymentHistory } from "@/components/marketplace/payment-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function BuyerPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  await requireSession(["user", "seller"]);
  const { orderId } = await searchParams;
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Buyer workspace</p>
      <h1>Payment history</h1>
      <p className="marketplace-intro">Verified Stripe transactions and their related orders.</p>
      <PaymentHistory mode="buyer" orderId={orderId} />
    </main>
  );
}
