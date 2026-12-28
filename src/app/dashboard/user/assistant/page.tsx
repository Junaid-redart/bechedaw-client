import { ShoppingAssistant } from "@/components/marketplace/shopping-assistant";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function ShoppingAssistantPage() {
  const { user } = await requireSession(["user", "seller"]);

  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Buyer workspace</p>
      <h1>Bechedaw Assistant</h1>
      <p>Get marketplace guidance and recommendations grounded in currently eligible listings.</p>
      <ShoppingAssistant key={user.id} />
    </main>
  );
}
