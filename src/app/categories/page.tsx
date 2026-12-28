import type { Metadata } from "next";
import { CategoryBrowser } from "@/components/marketplace/category-browser";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <main className="page-shell container-shell marketplace-page">
      <p className="eyebrow">Find your corner</p>
      <h1>Browse by category</h1>
      <p className="marketplace-intro">Explore active categories and discover what your neighbours are passing on.</p>
      <CategoryBrowser />
    </main>
  );
}
