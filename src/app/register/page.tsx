import type { Metadata } from "next";
import { RegistrationForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Join the community" };

export default function RegisterPage() {
  return (
    <main className="auth-page container-shell">
      <section className="auth-card auth-card-wide">
        <p className="eyebrow">A good place to begin</p>
        <h1>Join the community.</h1>
        <p className="auth-intro">Create a buyer account or apply to sell. Seller accounts stay pending until reviewed.</p>
        <RegistrationForm />
      </section>
    </main>
  );
}
