"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { getRegistrationErrorMessage } from "@/lib/registration-error";

type RegistrationType = "buyer" | "seller";

function Field({
  id,
  label,
  type = "text",
  autoComplete,
  required = true,
  value,
  onChange,
  minLength,
  maxLength,
  hint,
}: {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  minLength?: number;
  maxLength?: number;
  hint?: string;
}) {
  return (
    <label className="auth-field" htmlFor={id}>
      <span>{label}</span>
      <input
        autoComplete={autoComplete}
        id={id}
        maxLength={maxLength}
        minLength={minLength}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        type={type}
        value={value}
      />
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

function AuthMessage({ children, error = false }: { children: string; error?: boolean }) {
  return <p aria-live="polite" className={error ? "auth-message auth-message-error" : "auth-message"}>{children}</p>;
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const result = await authClient.signIn.email({ email: email.trim(), password });
      if (result.error) {
        setError(result.error.message || "Those sign-in details could not be verified.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Sign in could not be completed. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <Field autoComplete="email" id="login-email" label="Email address" onChange={setEmail} type="email" value={email} />
      <Field autoComplete="current-password" id="login-password" label="Password" onChange={setPassword} type="password" value={password} />
      {error ? <AuthMessage error>{error}</AuthMessage> : null}
      <button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Signing you in…" : "Log in"}
      </button>
      <p className="auth-switch">New to Bechedaw? <Link href="/register">Create an account</Link></p>
    </form>
  );
}

export function RegistrationForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [image, setImage] = useState("");
  const [registrationType, setRegistrationType] = useState<RegistrationType>("buyer");
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [sellerApplicationFailed, setSellerApplicationFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSellerApplicationFailed(false);
    if (registrationType === "seller" && !identityDocument) {
      setError("Choose a PDF, JPG, or PNG identity document before creating a seller account.");
      return;
    }
    if (registrationType === "seller" && identityDocument && !["application/pdf", "image/jpeg", "image/png"].includes(identityDocument.type)) {
      setError("The selected document must be a PDF, JPG, or PNG file.");
      return;
    }
    if (registrationType === "seller" && identityDocument && identityDocument.size > 5 * 1024 * 1024) {
      setError("The identity document must be 5 MB or smaller.");
      return;
    }
    setIsSubmitting(true);

    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        ...(image.trim() ? { image: image.trim() } : {}),
        registrationType,
        ...(registrationType === "seller"
          ? {
              businessName: businessName.trim(),
              businessDescription: businessDescription.trim(),
            }
          : {}),
      });

      if (result.error) {
        setError(result.error.message || getRegistrationErrorMessage(result.error.code, result.error.status));
        return;
      }

      if (registrationType === "seller") {
        try {
          if (!identityDocument) throw new Error("Choose an identity document to continue.");
          await authenticatedApiRequest("/auth/seller-application/document", {
            method: "POST",
            headers: { "Content-Type": identityDocument.type },
            body: identityDocument,
          });
          await authenticatedApiRequest("/auth/seller-application", {
            method: "POST",
            body: JSON.stringify({
              businessName: businessName.trim(),
              businessDescription: businessDescription.trim(),
            }),
          });
        } catch (requestError) {
          const reason = requestError instanceof Error ? requestError.message : "The document could not be uploaded.";
          setError(`Your seller account was created, but the application could not be saved: ${reason} Sign in and retry from the seller status page.`);
          setSellerApplicationFailed(true);
          router.refresh();
          return;
        }
      }

      router.replace(registrationType === "seller" ? "/dashboard/seller/status" : "/dashboard/user");
      router.refresh();
    } catch {
      setError("Registration could not be completed. Check the fields and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <Field autoComplete="name" id="register-name" label="Your name" maxLength={80} minLength={2} onChange={setName} value={name} />
      <Field autoComplete="email" id="register-email" label="Email address" onChange={setEmail} type="email" value={email} />
      <Field
        autoComplete="new-password"
        id="register-password"
        label="Password"
        maxLength={128}
        minLength={6}
        onChange={setPassword}
        type="password"
        value={password}
        hint="At least 6 characters, including an uppercase and a lowercase letter."
      />
      <Field
        id="register-image"
        label="Profile image URL"
        onChange={setImage}
        required={false}
        type="url"
        value={image}
        hint="Optional. Use an image URL you have permission to share."
      />

      <fieldset className="account-type">
        <legend>I want to…</legend>
        <label>
          <input checked={registrationType === "buyer"} name="registrationType" onChange={() => setRegistrationType("buyer")} type="radio" value="buyer" />
          <span>Buy</span>
        </label>
        <label>
          <input checked={registrationType === "seller"} name="registrationType" onChange={() => setRegistrationType("seller")} type="radio" value="seller" />
          <span>Sell</span>
        </label>
      </fieldset>

      {registrationType === "seller" ? (
        <div className="seller-registration-fields">
          <Field id="register-business-name" label="Business name" maxLength={120} minLength={2} onChange={setBusinessName} value={businessName} />
          <label className="auth-field" htmlFor="register-business-description">
            <span>What do you plan to sell?</span>
            <textarea
              id="register-business-description"
              maxLength={1000}
              minLength={10}
              onChange={(event) => setBusinessDescription(event.target.value)}
              required
              rows={3}
              value={businessDescription}
            />
          </label>
          <label className="auth-field" htmlFor="register-nid">
            <span>NID / identity document</span>
            <input
              accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
              id="register-nid"
              onChange={(event) => setIdentityDocument(event.target.files?.[0] ?? null)}
              required
              type="file"
            />
            <small>PDF, JPG, or PNG; maximum 5 MB. The file is encrypted in private server storage and visible only to administrators reviewing the application.</small>
          </label>
        </div>
      ) : null}

      {error ? <AuthMessage error>{error}</AuthMessage> : null}
      {sellerApplicationFailed ? <Link className="text-link" href="/dashboard/seller/status">Continue to seller status</Link> : null}
      <button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Creating your account…" : "Create account"}
      </button>
      <p className="auth-switch">Already part of the community? <Link href="/login">Log in</Link></p>
    </form>
  );
}
