import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="auth-page container-shell">
      <section className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h1>Good to see you again.</h1>
        <p className="auth-intro">Sign in to pick up where you left off in the community.</p>
        <LoginForm />
      </section>
    </main>
  );
}
