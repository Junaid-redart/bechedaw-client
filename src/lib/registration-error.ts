export function getRegistrationErrorMessage(code?: string, status?: number): string {
  if (code === "USER_ALREADY_EXISTS" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (code === "INVALID_EMAIL") return "Enter a valid email address.";
  if (code === "PASSWORD_TOO_SHORT") return "Choose a longer password.";
  if (code === "FAILED_TO_CREATE_USER" || (typeof status === "number" && status >= 500)) {
    return "Registration is temporarily unavailable. Please try again later.";
  }
  return "Check your registration details and try again.";
}
