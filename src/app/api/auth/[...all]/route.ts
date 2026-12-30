import { toNextJsHandler } from "better-auth/next-js";
import { z } from "zod";
import { getAuth } from "@/lib/auth";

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

type AuthMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

function createHandler(method: AuthMethod) {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    if (method === "POST" && url.pathname.endsWith("/sign-up/email")) {
      const validatedRequest = await validateEmailRegistration(request);
      if (validatedRequest instanceof Response) {
        return validatedRequest;
      }
      return toNextJsHandler(getAuth())[method](validatedRequest);
    }

    return toNextJsHandler(getAuth())[method](request);
  };
}

export const GET = createHandler("GET");
export const POST = createHandler("POST");
export const PATCH = createHandler("PATCH");
export const PUT = createHandler("PUT");
export const DELETE = createHandler("DELETE");
