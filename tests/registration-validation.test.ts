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
