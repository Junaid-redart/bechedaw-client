import type { Metadata } from "next";
import { FeatureNotice } from "@/components/shared/feature-notice";

export const metadata: Metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <FeatureNotice
      description="Bechedaw is being built as a trusted community marketplace for pre-owned goods, with seller approval, listing moderation, secure payments, and reviews tied to completed orders."
      eyebrow="A marketplace with a little more meaning"
      title="Good things, passed on."
    />
  );
}
