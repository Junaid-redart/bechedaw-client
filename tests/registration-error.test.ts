import assert from "node:assert/strict";
import { test } from "node:test";
import { getRegistrationErrorMessage } from "../src/lib/registration-error";

test("registration error messages explain duplicate email safely", () => {
  assert.match(getRegistrationErrorMessage("USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", 422), /already exists/i);
});

test("registration error messages provide safe fallbacks for account and server failures", () => {
  assert.match(getRegistrationErrorMessage("FAILED_TO_CREATE_USER", 422), /temporarily unavailable/i);
  assert.match(getRegistrationErrorMessage("AUTH_INTERNAL_ERROR", 503), /temporarily unavailable/i);
});

test("unknown registration errors do not reveal internal details", () => {
  assert.match(getRegistrationErrorMessage("SOME_INTERNAL_DATABASE_DETAIL", 400), /registration details/i);
});
