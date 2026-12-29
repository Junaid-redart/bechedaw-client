"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import {
  formatSellerDocumentSize,
  MAX_SELLER_DOCUMENT_BYTES,
  submitSellerApplication,
  validateSellerDocumentFile,
  type SellerApplicationStep,
} from "@/lib/seller-application-model";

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
  const [submitStep, setSubmitStep] = useState<SellerApplicationStep | null>(null);
  const [error, setError] = useState("");
  const documentInputRef = useRef<HTMLInputElement>(null);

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
    const validation = validateSellerDocumentFile(identityDocument);
    if (!validation.valid) {
      setError(validation.message);
      return;
    }
    if (!identityDocument) return;

    try {
      const result = await submitSellerApplication<{ application: SellerApplication }>(
        identityDocument,
        businessName,
        businessDescription,
        authenticatedApiRequest,
        setSubmitStep,
      );
      setApplication(result.application);
      setIdentityDocument(null);
      if (documentInputRef.current) documentInputRef.current.value = "";
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The application could not be submitted.");
    } finally {
      setSubmitStep(null);
    }
  }

  function handleDocumentChange(file: File | null) {
    setError("");
    const validation = validateSellerDocumentFile(file);
    if (!validation.valid) {
      setIdentityDocument(null);
      if (file) setError(validation.message);
      return;
    }
    setIdentityDocument(file);
  }

  function clearDocument() {
    setIdentityDocument(null);
    if (documentInputRef.current) documentInputRef.current.value = "";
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
          onChange={(event) => handleDocumentChange(event.target.files?.[0] ?? null)}
          ref={documentInputRef}
          required
          type="file"
        />
        <small>PDF, JPG, or PNG; maximum {formatSellerDocumentSize(MAX_SELLER_DOCUMENT_BYTES)}. The server validates the file and stores it encrypted in private storage for administrator review.</small>
      </label>
      {identityDocument ? (
        <div className="seller-document-selection">
          <span><strong>{identityDocument.name}</strong><small>{formatSellerDocumentSize(identityDocument.size)} · {identityDocument.type}</small></span>
          <button className="text-link" disabled={submitStep !== null} onClick={clearDocument} type="button">Remove file</button>
        </div>
      ) : null}
      {error ? <p aria-live="polite" className="auth-message auth-message-error">{error}</p> : null}
      {submitStep ? (
        <p aria-live="polite" className="seller-upload-progress" role="status">
          {submitStep === "uploading" ? "Uploading your document securely…" : "Document uploaded. Submitting your application…"}
        </p>
      ) : null}
      <button className="auth-submit" disabled={submitStep !== null} type="submit">
        {submitStep === "uploading" ? "Uploading document…" : submitStep === "submitting" ? "Submitting application…" : "Submit for review"}
      </button>
    </form>
  );
}
