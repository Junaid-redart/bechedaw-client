import "server-only";

import { MongoClient } from "mongodb";

declare global {
  var __bechedawMongoClient: MongoClient | undefined;
  var __bechedawMongoConnection: Promise<MongoClient> | undefined;
}

export function getMongoClient(): MongoClient {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI must be configured before authentication can use MongoDB.");
  }

  if (!globalThis.__bechedawMongoClient) {
    globalThis.__bechedawMongoClient = new MongoClient(uri, {
      serverSelectionTimeoutMS: 5_000,
    });
  }

  return globalThis.__bechedawMongoClient;
}

/**
 * Explicitly establish the shared connection before Better Auth initializes
 * its MongoDB adapter. Cache concurrent attempts, but clear failed attempts so
 * a later serverless invocation can retry with the same MongoClient.
 */
export function connectToMongo(): Promise<MongoClient> {
  const existingConnection = globalThis.__bechedawMongoConnection;
  if (existingConnection) return existingConnection;

  const client = getMongoClient();
  const connection = client.connect().catch((error: unknown) => {
    if (globalThis.__bechedawMongoConnection === connection) {
      globalThis.__bechedawMongoConnection = undefined;
    }
    throw error;
  });
  globalThis.__bechedawMongoConnection = connection;
  return connection;
}

export function getMongoDatabase() {
  const databaseName = process.env.MONGODB_DB_NAME?.trim() || "bechedaw";
  return getMongoClient().db(databaseName);
}
