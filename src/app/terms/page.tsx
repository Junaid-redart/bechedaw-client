import type { Metadata } from "next";
import { FeatureNotice } from "@/components/shared/feature-notice";

export const metadata: Metadata = { title: "Terms of use" };

export default function TermsPage() {
  return (
    <FeatureNotice
      description="Marketplace terms will be published before accounts, orders, and payments are enabled."
      eyebrow="Bechedaw"
      title="Terms of use"
    />
  );
}
