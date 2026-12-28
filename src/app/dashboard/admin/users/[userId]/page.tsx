import Link from "next/link";
import { AdminUserDetails } from "@/components/marketplace/admin-users";
import { requireSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailsPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  await requireSession(["admin"]);
  const { userId } = await params;
  return (
    <main className="page-shell container-shell marketplace-page">
      <Link className="market-back-link" href="/dashboard/admin/users">User directory</Link>
      <p className="eyebrow">Administrator access</p>
      <h1>User details</h1>
      <AdminUserDetails userId={userId} />
    </main>
  );
}
