import assert from "node:assert/strict";
import { test } from "node:test";
import { POST, registrationSchema } from "../src/app/api/auth/[...all]/route";

async function submitRegistration(body: unknown) {
  return POST(new Request("http://localhost:3000/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }));
}

const validBuyer = {
  name: "Sam Buyer",
  email: "sam@example.test",
  password: "Asecure1",
  registrationType: "buyer",
};

test("registration rejects frontend-supplied role fields before accessing auth storage", async () => {
  const response = await submitRegistration({ ...validBuyer, role: "admin" });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "VALIDATION_ERROR");
});

test("registration enforces password complexity server-side", async () => {
  const response = await submitRegistration({ ...validBuyer, password: "alllowercase" });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, "VALIDATION_ERROR");
  assert.ok(body.issues.some((issue: { path: string[] }) => issue.path.includes("password")));
});

test("seller registration requires application details", async () => {
  const response = await submitRegistration({ ...validBuyer, registrationType: "seller" });
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.ok(body.issues.some((issue: { path: string[] }) => issue.path.includes("businessName")));
  assert.ok(body.issues.some((issue: { path: string[] }) => issue.path.includes("businessDescription")));
});

function parseRegistration(body: unknown) {
  return registrationSchema.safeParse(body);
}

test("buyer registration accepts no profile image and normalizes empty optional fields", () => {
  const result = parseRegistration({ ...validBuyer, image: "", businessName: "  ", businessDescription: "" });
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.image, undefined);
    assert.equal(result.data.businessName, undefined);
    assert.equal(result.data.businessDescription, undefined);
  }
});

test("buyer registration accepts a valid profile image URL", () => {
  const result = parseRegistration({ ...validBuyer, image: "https://images.example.test/profile.png" });
  assert.equal(result.success, true);
});

test("seller registration accepts valid business information without a profile image", () => {
  const result = parseRegistration({
    ...validBuyer,
    registrationType: "seller",
    image: "",
    businessName: "Sam's Studio",
    businessDescription: "Handmade home goods and repairs.",
  });
  assert.equal(result.success, true);
});

test("seller registration rejects missing required seller information", () => {
  const result = parseRegistration({ ...validBuyer, registrationType: "seller", image: "" });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.error.issues.some((issue) => issue.path.includes("businessName")));
    assert.ok(result.error.issues.some((issue) => issue.path.includes("businessDescription")));
  }
});

test("registration rejects invalid email", () => {
  assert.equal(parseRegistration({ ...validBuyer, email: "not-an-email" }).success, false);
});

test("registration rejects invalid password", () => {
  assert.equal(parseRegistration({ ...validBuyer, password: "alllowercase" }).success, false);
});

test("registration rejects missing required name, email, or password", () => {
  for (const field of ["name", "email", "password"]) {
    const body = { ...validBuyer } as Record<string, unknown>;
    delete body[field];
    assert.equal(parseRegistration(body).success, false, `expected missing ${field} to fail`);
  }
});

test("registration rejects client attempts to submit a privileged role", () => {
  assert.equal(parseRegistration({ ...validBuyer, role: "admin" }).success, false);
});

test("buyer registration rejects seller-only fields", () => {
  assert.equal(parseRegistration({ ...validBuyer, businessName: "Shop" }).success, false);
});

test("missing Better Auth configuration returns a safe correlated response", async () => {
  const previous = {
    url: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    mongo: process.env.MONGODB_URI,
  };
  delete process.env.BETTER_AUTH_URL;
  delete process.env.BETTER_AUTH_SECRET;
  delete process.env.MONGODB_URI;
  globalThis.__bechedawAuth = undefined;

  try {
    const response = await submitRegistration(validBuyer);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.code, "AUTH_CONFIGURATION_ERROR");
    assert.equal(response.headers.get("x-request-id"), body.requestId);
    assert.match(body.message, /Registration is temporarily unavailable/);
    assert.match(body.message, /Reference ID:/);
  } finally {
    if (previous.url === undefined) delete process.env.BETTER_AUTH_URL;
    else process.env.BETTER_AUTH_URL = previous.url;
    if (previous.secret === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = previous.secret;
    if (previous.mongo === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previous.mongo;
    globalThis.__bechedawAuth = undefined;
  }
});

test("unavailable local MongoDB returns a safe correlated account creation error", async () => {
  const previous = {
    url: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    mongo: process.env.MONGODB_URI,
  };
  process.env.BETTER_AUTH_URL = "http://localhost:3000";
  process.env.BETTER_AUTH_SECRET = "test-only-secret-with-at-least-32-characters";
  process.env.MONGODB_URI = "mongodb://127.0.0.1:1";
  globalThis.__bechedawAuth = undefined;

  try {
    const response = await submitRegistration(validBuyer);
    const body = await response.json();
    assert.ok(response.status >= 400);
    assert.ok(["FAILED_TO_CREATE_USER", "DATABASE_UNAVAILABLE", "AUTH_INTERNAL_ERROR"].includes(body.code));
    assert.equal(response.headers.get("x-request-id"), body.requestId);
    assert.match(body.message, /Reference ID:/);
    assert.doesNotMatch(JSON.stringify(body), /mongodb:\/\/|test-only-secret/);
  } finally {
    if (previous.url === undefined) delete process.env.BETTER_AUTH_URL;
    else process.env.BETTER_AUTH_URL = previous.url;
    if (previous.secret === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = previous.secret;
    if (previous.mongo === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previous.mongo;
    globalThis.__bechedawAuth = undefined;
  }
});
