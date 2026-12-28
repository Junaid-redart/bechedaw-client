"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { getAuth } from "./auth";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields<ReturnType<typeof getAuth>>(),
    jwtClient(),
  ],
});
