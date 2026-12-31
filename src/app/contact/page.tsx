import type { Metadata } from "next";
import { Mail } from "lucide-react";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <main className="page-shell container-shell contact-page">
      <p className="eyebrow">We’re here to help</p>
      <h1>Contact Bechedaw</h1>
      <div className="contact-content">
        <section className="contact-intro">
          <h2>A direct line to our team</h2>
          <p>
            Have a question about using the marketplace? Send us an email and include a few details so we can
            understand how to help.
          </p>
        </section>
        <section aria-label="Email contact" className="contact-card">
          <span aria-hidden="true" className="contact-icon"><Mail size={21} strokeWidth={1.8} /></span>
          <div>
            <p className="contact-label">Email</p>
            <a href="mailto:junaidrashid534@gmail.com">junaidrashid534@gmail.com</a>
          </div>
        </section>
      </div>
    </main>
  );
}
