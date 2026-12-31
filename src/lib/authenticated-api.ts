"use client";

import { authClient } from "./auth-client";
import { parseApiResponsePayload } from "./api-response";

type ApiErrorResponse = {
  message?: string;
};

export interface AuthenticatedApiRequestOptions {
  timeoutMs?: number;
}

export async function authenticatedApiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: AuthenticatedApiRequestOptions = {},
): Promise<T> {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");
  if (!baseURL) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured.");
  }

  const tokenResult = await authClient.token();
  if (tokenResult.error || !tokenResult.data?.token) {
    throw new Error("Your session is no longer available. Please sign in again.");
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${tokenResult.data.token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const requestController = new AbortController();
  let timedOut = false;
  const timeoutMs = options.timeoutMs ?? 20_000;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, timeoutMs);
  const onExternalAbort = () => requestController.abort(init.signal?.reason);
  if (init.signal?.aborted) onExternalAbort();
  else init.signal?.addEventListener("abort", onExternalAbort, { once: true });

  let response: Response;
  let payload: (ApiErrorResponse & T) | undefined;
  try {
    response = await fetch(`${baseURL}${path}`, {
      ...init,
      headers,
      signal: requestController.signal,
      cache: "no-store",
    });
    if (response.status !== 204) {
      payload = parseApiResponsePayload(await response.text()) as (ApiErrorResponse & T) | undefined;
    }
  } catch (error) {
    if (timedOut) throw new Error("The request took too long. Please try again.");
    throw error;
  } finally {
    clearTimeout(timeoutId);
    init.signal?.removeEventListener("abort", onExternalAbort);
  }

  if (response.status === 204) return undefined as T;
  if (!response.ok) {
    throw new Error(payload?.message || "The API request could not be completed.");
  }
  if (payload === undefined) {
    throw new Error("The API returned an unreadable response. Please try again.");
  }

  return payload as T;
}

export async function authenticatedApiDownload(path: string): Promise<void> {
  const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");
  if (!baseURL) throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured.");
  const tokenResult = await authClient.token();
  if (tokenResult.error || !tokenResult.data?.token) {
    throw new Error("Your session is no longer available. Please sign in again.");
  }

  const response = await fetch(`${baseURL}${path}`, {
    headers: { Authorization: `Bearer ${tokenResult.data.token}` },
    cache: "no-store",
  });
  if (!response.ok) {
    let message = "The document could not be downloaded.";
    try {
      const payload = await response.json() as ApiErrorResponse;
      message = payload.message || message;
    } catch {
      // Keep the generic error when the server response is not JSON.
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);
  if (!allowedTypes.has(blob.type)) throw new Error("The server returned an unsupported document type.");
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = blob.type === "application/pdf"
    ? "seller-identity-document.pdf"
    : blob.type === "image/png"
      ? "seller-identity-document.png"
      : "seller-identity-document.jpg";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
