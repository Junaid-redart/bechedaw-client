import assert from "node:assert/strict";
import { test } from "node:test";
import { getRegistrationRoleData } from "../src/lib/registration-role";

test("buyer signup receives the normal user role and no seller approval status", () => {
  assert.deepEqual(getRegistrationRoleData(false), { role: "user", sellerStatus: "none" });
});

test("seller signup receives seller role with pending approval", () => {
  assert.deepEqual(getRegistrationRoleData(true), { role: "seller", sellerStatus: "pending" });
});
