import { toNextJsHandler } from "better-auth/next-js";
import { z } from "zod";
import { getAuth, validateAuthConfiguration } from "@/lib/auth";
import { connectToMongo } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_REGISTRATION_BYTES = 16 * 1024;

export const registrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string()
    .min(6)
    .max(128)
    .regex(/[a-z]/, "Password must include a lowercase letter.")
    .regex(/[A-Z]/, "Password must include an uppercase letter."),
  image: z.preprocess((value) => typeof value === "string" && value.trim() === "" ? undefined : value, z.string().url().max(2048).optional()),
  callbackURL: z.string().url().optional(),
  rememberMe: z.boolean().optional(),
  registrationType: z.enum(["buyer", "seller"]).optional(),
  businessName: z.preprocess((value) => typeof value === "string" && value.trim() === "" ? undefined : value, z.string().trim().max(120).optional()),
  businessDescription: z.preprocess((value) => typeof value === "string" && value.trim() === "" ? undefined : value, z.string().trim().max(1000).optional()),
}).strict().superRefine((registration, context) => {
  if (registration.registrationType === "seller") {
    if (!registration.businessName || registration.businessName.length < 2) {
      context.addIssue({
        code: "custom",
        path: ["businessName"],
        message: "Enter a business name to register as a seller.",
      });
    }
    if (!registration.businessDescription || registration.businessDescription.length < 10) {
      context.addIssue({
        code: "custom",
        path: ["businessDescription"],
        message: "Add at least 10 characters describing your business.",
      });
    }
  } else if (registration.businessName !== undefined || registration.businessDescription !== undefined) {
    context.addIssue({
      code: "custom",
      path: ["registrationType"],
      message: "Seller business information is only accepted for seller registration.",
    });
  }
});

async function validateEmailRegistration(request: Request): Promise<Request | Response> {
  let body: unknown;
  try {
    const declaredLength = Number(request.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_REGISTRATION_BYTES) {
      return Response.json({
        error: "PAYLOAD_TOO_LARGE",
        message: "Registration data exceeds the allowed size.",
      }, { status: 413 });
    }

    const payload = await request.clone().text();
    if (new TextEncoder().encode(payload).byteLength > MAX_REGISTRATION_BYTES) {
      return Response.json({
        error: "PAYLOAD_TOO_LARGE",
        message: "Registration data exceeds the allowed size.",
      }, { status: 413 });
    }
    body = JSON.parse(payload);
  } catch {
    return Response.json({
      error: "INVALID_JSON",
      message: "Registration data must be valid JSON.",
    }, { status: 400 });
  }

  const result = registrationSchema.safeParse(body);
  if (!result.success) {
    return Response.json({
      error: "VALIDATION_ERROR",
      message: result.error.issues[0]?.message ?? "Check the registration fields and try again.",
      issues: result.error.issues.map(({ path, message }) => ({ path, message })),
    }, { status: 400 });
  }
  return new Request(request, { body: JSON.stringify(result.data) });
}

function readSafeAuthCode(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const value = (body as Record<string, unknown>).code;
  return typeof value === "string" && /^[A-Z0-9_]{1,80}$/.test(value) ? value : undefined;
}

function classifyAuthFailure(status: number, code?: string): string {
  if (code === "USER_ALREADY_EXISTS" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") return "duplicate_email";
  if (code === "FAILED_TO_CREATE_USER") return "account_creation";
  if (status >= 500) return "auth_internal";
  return "auth_rejected";
}

function publicAuthMessage(status: number, code?: string): string {
  if (code === "USER_ALREADY_EXISTS" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "INVALID_EMAIL") return "Enter a valid email address.";
  if (code === "PASSWORD_TOO_SHORT") return "Choose a longer password.";
  if (code === "FAILED_TO_CREATE_USER" || status >= 500) {
    return "Registration is temporarily unavailable. Please try again later.";
  }
  return "Check your registration details and try again.";
}

function withRequestId(response: Response, requestId: string): Response {
  const headers = new Headers(response.headers);
  headers.set("x-request-id", requestId);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function safeFailureResponse(status: number, code: string | undefined, requestId: string): Response {
  const safeCode = code ?? (status >= 500 ? "AUTH_INTERNAL_ERROR" : "AUTH_REQUEST_REJECTED");
  const baseMessage = publicAuthMessage(status, code);
  const message = status >= 500 || code === "FAILED_TO_CREATE_USER"
    ? `${baseMessage} Reference ID: ${requestId}`
    : baseMessage;
  return Response.json({ code: safeCode, message, requestId }, { status });
}

function databaseUnavailableResponse(requestId: string): Response {
  return withRequestId(Response.json({
    code: "DATABASE_UNAVAILABLE",
    message: `Authentication is temporarily unavailable. Please try again later. Reference ID: ${requestId}`,
    requestId,
  }, { status: 503 }), requestId);
}

async function connectOrRespondUnavailable(requestId: string): Promise<Response | undefined> {
  try {
    await connectToMongo();
    return undefined;
  } catch {
    return databaseUnavailableResponse(requestId);
  }
}

function getThrownFailure(error: unknown): { status: number; code: string; category: string } {
  const errorName = error instanceof Error ? error.name : "";
  if (errorName === "MongoServerSelectionError" || errorName === "MongoNetworkError" || errorName === "MongoServerError") {
    return { status: 503, code: "DATABASE_UNAVAILABLE", category: "database_unavailable" };
  }
  if (error instanceof Error && /must be configured|must use HTTPS/.test(error.message)) {
    return { status: 503, code: "AUTH_CONFIGURATION_ERROR", category: "auth_configuration" };
  }
  return { status: 500, code: "AUTH_INTERNAL_ERROR", category: "auth_internal" };
}

type AuthMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

function createHandler(method: AuthMethod) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    if (method !== "POST" || !url.pathname.endsWith("/sign-up/email")) {
      validateAuthConfiguration();
      const requestId = crypto.randomUUID();
      const unavailableResponse = await connectOrRespondUnavailable(requestId);
      if (unavailableResponse) {
        console.error("bechedaw_auth", JSON.stringify({
          requestId,
          path: url.pathname,
          method,
          status: 503,
          code: "DATABASE_UNAVAILABLE",
          category: "database_unavailable",
        }));
        return unavailableResponse;
      }
      return toNextJsHandler(getAuth())[method](request);
    }

    const requestId = crypto.randomUUID();
    try {
      const validatedRequest = await validateEmailRegistration(request);
      if (validatedRequest instanceof Response) {
        console.warn("bechedaw_registration", JSON.stringify({ requestId, path: url.pathname, status: validatedRequest.status, code: "VALIDATION_ERROR", category: "validation" }));
        return withRequestId(validatedRequest, requestId);
      }

      validateAuthConfiguration();
      const unavailableResponse = await connectOrRespondUnavailable(requestId);
      if (unavailableResponse) {
        console.warn("bechedaw_registration", JSON.stringify({
          requestId,
          path: url.pathname,
          status: 503,
          code: "DATABASE_UNAVAILABLE",
          category: "database_unavailable",
        }));
        return unavailableResponse;
      }
      const response = await toNextJsHandler(getAuth())[method](validatedRequest);
      if (response.status < 400) return withRequestId(response, requestId);

      const body = await response.clone().json().catch(() => undefined);
      const code = readSafeAuthCode(body);
      const category = classifyAuthFailure(response.status, code);
      console.warn("bechedaw_registration", JSON.stringify({ requestId, path: url.pathname, status: response.status, code: code ?? "UNKNOWN_AUTH_ERROR", category }));
      return withRequestId(safeFailureResponse(response.status, code, requestId), requestId);
    } catch (error) {
      const failure = getThrownFailure(error);
      console.error("bechedaw_registration", JSON.stringify({ requestId, path: url.pathname, status: failure.status, code: failure.code, category: failure.category }));
      return withRequestId(safeFailureResponse(failure.status, failure.code, requestId), requestId);
    }
  };
}

export const GET = createHandler("GET");
export const POST = createHandler("POST");
export const PATCH = createHandler("PATCH");
export const PUT = createHandler("PUT");
export const DELETE = createHandler("DELETE");
