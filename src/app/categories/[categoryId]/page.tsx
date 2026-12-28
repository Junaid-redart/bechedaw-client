import type { Metadata } from "next";
import { ListingsExplorer } from "@/components/marketplace/listings-explorer";

export const metadata: Metadata = { title: "Category listings" };

export default async function CategoryListingsPage({
  params,
}: {
  params: Promise<{ categoryId: string }>;
}) {
  const { categoryId } = await params;

  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Explore a category</p>
      <h1>Category listings</h1>
      <p className="marketplace-intro">Approved finds in this part of the marketplace.</p>
      <ListingsExplorer initialCategoryId={categoryId} />
    </main>
  );
}
