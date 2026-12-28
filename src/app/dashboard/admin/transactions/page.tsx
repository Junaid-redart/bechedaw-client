import { AdminTransactions } from "@/components/marketplace/payment-workbench";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminTransactionsPage() {
  await requireSession(["admin"]);
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Administrator access</p>
      <h1>Payment transactions</h1>
      <p className="marketplace-intro">Review Stripe test-mode transactions and issue full refunds for verified payments.</p>
      <AdminTransactions />
    </main>
  );
}
