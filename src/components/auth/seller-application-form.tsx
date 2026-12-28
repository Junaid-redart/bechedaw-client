"use client";

import { FormEvent, useEffect, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";

type SellerApplication = {
  status: "pending" | "approved" | "rejected";
  businessName: string;
  businessDescription: string;
  createdAt: string;
  reviewedAt: string | null;
};

export function SellerApplicationForm() {
  const [application, setApplication] = useState<SellerApplication | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [identityDocument, setIdentityDocument] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ application: SellerApplication | null }>("/auth/seller-application")
      .then(({ application: current }) => {
        if (active) {
          setApplication(current);
          if (current) {
            setBusinessName(current.businessName);
            setBusinessDescription(current.businessDescription);
          }
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Application status could not be loaded.");
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!identityDocument) {
      setError("Choose a PDF, JPG, or PNG identity document before submitting.");
      return;
    }
    if (!["application/pdf", "image/jpeg", "image/png"].includes(identityDocument.type)) {
      setError("The selected document must be a PDF, JPG, or PNG file.");
      return;
    }
    if (identityDocument.size > 5 * 1024 * 1024) {
      setError("The identity document must be 5 MB or smaller.");
      return;
    }
    setIsSubmitting(true);

    try {
      await authenticatedApiRequest("/auth/seller-application/document", {
        method: "POST",
        headers: { "Content-Type": identityDocument.type },
        body: identityDocument,
      });
      const result = await authenticatedApiRequest<{ application: SellerApplication }>(
        "/auth/seller-application",
        {
          method: "POST",
          body: JSON.stringify({
            businessName: businessName.trim(),
            businessDescription: businessDescription.trim(),
          }),
        },
      );
      setApplication(result.application);
      setIdentityDocument(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The application could not be submitted.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return <p aria-live="polite" className="auth-message">Loading your application status…</p>;
  }

  if (application && application.status !== "rejected") {
    return (
      <div className="application-status" aria-live="polite">
        <span className={`status-pill status-${application.status}`}>{application.status}</span>
        <h2>{application.status === "approved" ? "You’re approved to sell." : "Your application is under review."}</h2>
        <p>{application.businessName} · Submitted {new Date(application.createdAt).toLocaleDateString()}</p>
        <p>Seller permissions are controlled by the platform and become available only after approval.</p>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      {application?.status === "rejected" ? (
        <p className="auth-message auth-message-error">Your previous application was rejected. You can submit an updated application for review.</p>
      ) : null}
      <label className="auth-field" htmlFor="application-business-name">
        <span>Business name</span>
        <input
          id="application-business-name"
          maxLength={120}
          minLength={2}
          onChange={(event) => setBusinessName(event.target.value)}
          required
          value={businessName}
        />
      </label>
      <label className="auth-field" htmlFor="application-description">
        <span>Business description</span>
        <textarea
          id="application-description"
          maxLength={1000}
          minLength={10}
          onChange={(event) => setBusinessDescription(event.target.value)}
          required
          rows={4}
          value={businessDescription}
        />
      </label>
      <label className="auth-field" htmlFor="application-nid">
        <span>NID / identity document</span>
        <input
          accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
          id="application-nid"
          onChange={(event) => setIdentityDocument(event.target.files?.[0] ?? null)}
          required
          type="file"
        />
        <small>PDF, JPG, or PNG; maximum 5 MB. The file is encrypted in private server storage and visible only to administrators reviewing the application.</small>
      </label>
      {error ? <p aria-live="polite" className="auth-message auth-message-error">{error}</p> : null}
      <button className="auth-submit" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Submitting…" : "Submit for review"}
      </button>
    </form>
  );
}
