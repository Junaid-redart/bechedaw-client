import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatSellerDocumentSize,
  MAX_SELLER_DOCUMENT_BYTES,
  submitSellerApplication,
  validateSellerDocumentFile,
} from "../src/lib/seller-application-model";

const validPdf = () => new File(["%PDF-test"], "identity.pdf", { type: "application/pdf" });

test("seller document validation accepts supported MIME types up to the server's 5 MB limit", () => {
  for (const type of ["application/pdf", "image/jpeg", "image/png"]) {
  assert.equal(validateSellerDocumentFile({ type, size: MAX_SELLER_DOCUMENT_BYTES }).valid, true);
  }
});

test("seller document validation reports missing, empty, oversized and unsupported files", () => {
  assert.match(validateSellerDocumentFile(null).valid ? "" : validateSellerDocumentFile(null).message, /Choose/);
  assert.match(validateSellerDocumentFile({ type: "image/png", size: 0 }).valid ? "" : validateSellerDocumentFile({ type: "image/png", size: 0 }).message, /empty/);
  assert.match(validateSellerDocumentFile({ type: "image/png", size: MAX_SELLER_DOCUMENT_BYTES + 1 }).valid ? "" : validateSellerDocumentFile({ type: "image/png", size: MAX_SELLER_DOCUMENT_BYTES + 1 }).message, /5 MB/);
  assert.match(validateSellerDocumentFile({ type: "text/plain", size: 10 }).valid ? "" : validateSellerDocumentFile({ type: "text/plain", size: 10 }).message, /PDF, JPG, or PNG/);
});

test("document size feedback uses readable units", () => {
  assert.equal(formatSellerDocumentSize(512), "512 B");
  assert.equal(formatSellerDocumentSize(1536), "1.5 KB");
  assert.equal(formatSellerDocumentSize(2 * 1024 * 1024), "2.00 MB");
});

test("application submits the private binary document before its JSON application", async () => {
  const calls: Array<{ path: string; init?: RequestInit }> = [];
  const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
    calls.push({ path, init });
    return { application: { status: "pending" } } as T;
  };
  const result = await submitSellerApplication(validPdf(), "  Cedar Finds  ", "  Resale of used goods  ", request);

  assert.deepEqual(calls.map(({ path }) => path), ["/auth/seller-application/document", "/auth/seller-application"]);
  assert.equal(calls[0]?.init?.headers instanceof Headers ? calls[0].init.headers.get("Content-Type") : (calls[0]?.init?.headers as Record<string, string>)?.["Content-Type"], "application/pdf");
  assert.ok(calls[0]?.init?.body instanceof File);
  assert.deepEqual(JSON.parse(String(calls[1]?.init?.body)), {
    businessName: "Cedar Finds",
    businessDescription: "Resale of used goods",
  });
  assert.deepEqual(result, { application: { status: "pending" } });
});

test("a failed binary upload does not submit the application or report success", async () => {
  const calls: string[] = [];
  const request = async <T>(path: string): Promise<T> => {
    calls.push(path);
    throw new Error("Document rejected by the server.");
  };
  await assert.rejects(
    submitSellerApplication(validPdf(), "Cedar Finds", "Resale of used goods", request),
    /Document rejected by the server/,
  );
  assert.deepEqual(calls, ["/auth/seller-application/document"]);
});

test("an application API failure is propagated after the document upload", async () => {
  const calls: string[] = [];
  const request = async <T>(path: string): Promise<T> => {
    calls.push(path);
    if (path === "/auth/seller-application") throw new Error("Application request failed.");
    return { uploaded: true } as T;
  };
  await assert.rejects(
    submitSellerApplication(validPdf(), "Cedar Finds", "Resale of used goods", request),
    /Application request failed/,
  );
  assert.deepEqual(calls, ["/auth/seller-application/document", "/auth/seller-application"]);
});
