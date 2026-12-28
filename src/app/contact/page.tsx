import type { Metadata } from "next";
import { FeatureNotice } from "@/components/shared/feature-notice";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <FeatureNotice
      description="The support contact form will be added with the account and notification workflows. No unmonitored email address or phone number is published."
      eyebrow="We’re here to help"
      title="Contact Bechedaw"
    />
  );
}
