import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../src/app/api/auth/[...all]/route";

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
