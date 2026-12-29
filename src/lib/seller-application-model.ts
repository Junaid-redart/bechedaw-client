import { authenticatedApiRequest } from "./authenticated-api";

export const MAX_SELLER_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const SELLER_DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;

export type SellerDocumentValidation = { valid: boolean; message: string };
export type SellerApplicationRequest = <T>(path: string, init?: RequestInit) => Promise<T>;
export type SellerApplicationStep = "uploading" | "submitting";

export function validateSellerDocumentFile(
  file: Pick<File, "type" | "size"> | null,
): SellerDocumentValidation {
  if (!file) return { valid: false, message: "Choose a PDF, JPG, or PNG identity document before submitting." };
  if (file.size === 0) return { valid: false, message: "The selected identity document is empty." };
  if (file.size > MAX_SELLER_DOCUMENT_BYTES) {
    return { valid: false, message: "The identity document must be 5 MB or smaller." };
  }
  if (!SELLER_DOCUMENT_TYPES.includes(file.type as typeof SELLER_DOCUMENT_TYPES[number])) {
    return { valid: false, message: "The selected document must be a PDF, JPG, or PNG file." };
  }
  return { valid: true, message: "" };
}

export function formatSellerDocumentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "Size unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function submitSellerApplication<T>(
  file: File,
  businessName: string,
  businessDescription: string,
  request: SellerApplicationRequest = authenticatedApiRequest,
  onPhase?: (phase: SellerApplicationStep) => void,
): Promise<T> {
  const validation = validateSellerDocumentFile(file);
  if (!validation.valid) throw new Error(validation.message);

  onPhase?.("uploading");
  await request<{ uploaded: boolean }>("/auth/seller-application/document", {
    method: "POST",
    headers: { "Content-Type": file.type },
    body: file,
  });

  onPhase?.("submitting");
  return request<T>("/auth/seller-application", {
    method: "POST",
    body: JSON.stringify({
      businessName: businessName.trim(),
      businessDescription: businessDescription.trim(),
    }),
  });
}
