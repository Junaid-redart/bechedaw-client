"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import type { ProfileRecord } from "@/lib/order-types";

export function ProfileSettings({ role }: { role: "user" | "seller" }) {
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    authenticatedApiRequest<{ user: ProfileRecord }>("/auth/me")
      .then(({ user }) => {
        if (active) {
          setProfile(user);
          setName(user.name);
          setImage(user.image ?? "");
          setPhone(user.phone ?? "");
          setAddress(user.address ?? "");
          setBusinessName(user.businessName ?? "");
          setBusinessDescription(user.businessDescription ?? "");
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Your profile could not be loaded.");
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

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setIsSaving(true);
    try {
      const body = {
        name: name.trim(),
        image: image.trim() || null,
        phone: phone.trim(),
        address: address.trim(),
        ...(role === "seller"
          ? { businessName: businessName.trim(), businessDescription: businessDescription.trim() }
          : {}),
      };
      const { user } = await authenticatedApiRequest<{ user: ProfileRecord }>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      setProfile(user);
      setName(user.name);
      setImage(user.image ?? "");
      setPhone(user.phone ?? "");
      setAddress(user.address ?? "");
      setBusinessName(user.businessName ?? "");
      setBusinessDescription(user.businessDescription ?? "");
      setSuccess("Your profile has been updated.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your profile could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return <div aria-label="Loading profile" className="dashboard-stat-skeleton" />;
  }
  if (!profile) {
    return <div className="market-message market-message-error" role="alert">{error || "Your profile could not be loaded."}</div>;
  }

  return (
    <form className="profile-form" onSubmit={saveProfile}>
      <p className="profile-email"><strong>Email</strong><span>{profile.email}</span><small>Email cannot be changed here.</small></p>
      <label className="market-field" htmlFor="profile-name"><span>Full name</span>
        <input id="profile-name" maxLength={80} minLength={2} onChange={(event) => setName(event.target.value)} required value={name} />
      </label>
      <label className="market-field" htmlFor="profile-image"><span>Profile image URL</span>
        <input id="profile-image" onChange={(event) => setImage(event.target.value)} placeholder="https://…" type="url" value={image} />
      </label>
      <label className="market-field" htmlFor="profile-phone"><span>Phone number</span>
        <input autoComplete="tel" id="profile-phone" maxLength={24} minLength={7} onChange={(event) => setPhone(event.target.value)} required value={phone} />
      </label>
      <label className="market-field" htmlFor="profile-address"><span>Address</span>
        <textarea autoComplete="street-address" id="profile-address" maxLength={300} minLength={5} onChange={(event) => setAddress(event.target.value)} required rows={3} value={address} />
      </label>
      {role === "seller" ? (
        <>
          <label className="market-field" htmlFor="profile-business-name"><span>Business name</span>
            <input id="profile-business-name" maxLength={120} minLength={2} onChange={(event) => setBusinessName(event.target.value)} required value={businessName} />
          </label>
          <label className="market-field" htmlFor="profile-business-description"><span>Business description</span>
            <textarea id="profile-business-description" maxLength={1000} minLength={10} onChange={(event) => setBusinessDescription(event.target.value)} required rows={4} value={businessDescription} />
          </label>
        </>
      ) : null}
      {error ? <p className="market-message market-message-error" role="alert">{error}</p> : null}
      {success ? <p aria-live="polite" className="profile-success">{success}</p> : null}
      <button className="market-action market-action-primary" disabled={isSaving} type="submit">
        {isSaving ? "Saving profile…" : "Save profile"}
      </button>
    </form>
  );
}
