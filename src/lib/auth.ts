import "server-only";

import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { getMongoClient, getMongoDatabase } from "./mongodb";
import { getRegistrationRoleData } from "./registration-role";

function getAuthConfiguration() {
  const baseURL = process.env.BETTER_AUTH_URL?.trim();
  const secret = process.env.BETTER_AUTH_SECRET;

  if (!baseURL) {
    throw new Error("BETTER_AUTH_URL must be configured before authentication can start.");
  }
  if (!secret || secret.length < 32 || secret.startsWith("replace-")) {
    throw new Error("Set BETTER_AUTH_SECRET to a private random value with at least 32 characters.");
  }

  const parsedBaseURL = new URL(baseURL);
  if (process.env.NODE_ENV === "production" && parsedBaseURL.protocol !== "https:") {
    throw new Error("BETTER_AUTH_URL must use HTTPS in production.");
  }

  return { baseURL: parsedBaseURL.origin, secret };
}

export function validateAuthConfiguration(): void {
  getAuthConfiguration();
}

function createAuth() {
  const { baseURL, secret } = getAuthConfiguration();
  const mongoClient = getMongoClient();
  const database = getMongoDatabase();

  return betterAuth({
    appName: "Bechedaw",
    baseURL,
    secret,
    logger: { disabled: true },
    trustedOrigins: [baseURL],
    database: mongodbAdapter(database, {
      client: mongoClient,
      transaction: false,
      usePlural: true,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      maxPasswordLength: 128,
    },
    user: {
      additionalFields: {
        role: {
          type: ["admin", "user", "seller"],
          required: true,
          defaultValue: "user",
          input: false,
        },
        sellerStatus: {
          type: ["none", "pending", "approved", "rejected"],
          required: true,
          defaultValue: "none",
          input: false,
        },
        isBanned: {
          type: "boolean",
          required: true,
          defaultValue: false,
          input: false,
        },
        registrationType: {
          type: ["buyer", "seller"],
          required: false,
          defaultValue: "buyer",
          input: true,
          returned: false,
        },
        businessName: {
          type: "string",
          required: false,
          input: true,
        },
        businessDescription: {
          type: "string",
          required: false,
          input: true,
        },
      },
    },
    plugins: [
      jwt({
        jwt: {
          issuer: baseURL,
          audience: baseURL,
          expirationTime: "15m",
        },
      }),
    ],
    databaseHooks: {
      user: {
        create: {
          before: async (user, context) => {
            const requestedType = context?.body?.registrationType;
            const isSellerRegistration =
              context?.path.endsWith("/sign-up/email") && requestedType === "seller";

            return {
              data: {
                ...user,
                ...getRegistrationRoleData(isSellerRegistration === true),
                isBanned: false,
              },
            };
          },
        },
      },
    },
  });
}

type BechedawAuth = ReturnType<typeof createAuth>;

declare global {
  var __bechedawAuth: BechedawAuth | undefined;
}

export function getAuth(): BechedawAuth {
  if (!globalThis.__bechedawAuth) {
    globalThis.__bechedawAuth = createAuth();
  }
  return globalThis.__bechedawAuth;
}
