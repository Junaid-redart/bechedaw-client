import "server-only";

import { MongoClient } from "mongodb";

declare global {
  var __bechedawMongoClient: MongoClient | undefined;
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

export function getMongoDatabase() {
  const databaseName = process.env.MONGODB_DB_NAME?.trim() || "bechedaw";
  return getMongoClient().db(databaseName);
}
