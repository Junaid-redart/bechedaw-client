import assert from "node:assert/strict";
import { test } from "node:test";
import type { MongoClient } from "mongodb";
import { DELETE, GET, PATCH, POST, PUT } from "../src/app/api/auth/[...all]/route";
import { connectToMongo, getMongoClient } from "../src/lib/mongodb";

type MongoState = {
  client: MongoClient | undefined;
  connection: Promise<MongoClient> | undefined;
  uri: string | undefined;
};

async function withMongoState(run: () => Promise<void> | void): Promise<void> {
  const previous: MongoState = {
    client: globalThis.__bechedawMongoClient,
    connection: globalThis.__bechedawMongoConnection,
    uri: process.env.MONGODB_URI,
  };
  try {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017";
    globalThis.__bechedawMongoClient = undefined;
    globalThis.__bechedawMongoConnection = undefined;
    await run();
  } finally {
    globalThis.__bechedawMongoClient = previous.client;
    globalThis.__bechedawMongoConnection = previous.connection;
    if (previous.uri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previous.uri;
  }
}

async function withUnavailableAuthDatabase(run: () => Promise<void>): Promise<void> {
  const previous = {
    client: globalThis.__bechedawMongoClient,
    connection: globalThis.__bechedawMongoConnection,
    uri: process.env.MONGODB_URI,
    authUrl: process.env.BETTER_AUTH_URL,
    authSecret: process.env.BETTER_AUTH_SECRET,
  };
  const error = new Error("Connection failed for mongodb://private-user:private-password@private-host/");
  try {
    process.env.MONGODB_URI = "mongodb://private-user:private-password@private-host/";
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    process.env.BETTER_AUTH_SECRET = "test-only-secret-with-at-least-32-characters";
    globalThis.__bechedawMongoConnection = undefined;
    globalThis.__bechedawMongoClient = {
      connect: async () => { throw error; },
    } as unknown as MongoClient;
    await run();
  } finally {
    globalThis.__bechedawMongoClient = previous.client;
    globalThis.__bechedawMongoConnection = previous.connection;
    if (previous.uri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previous.uri;
    if (previous.authUrl === undefined) delete process.env.BETTER_AUTH_URL;
    else process.env.BETTER_AUTH_URL = previous.authUrl;
    if (previous.authSecret === undefined) delete process.env.BETTER_AUTH_SECRET;
    else process.env.BETTER_AUTH_SECRET = previous.authSecret;
  }
}

async function assertSafeDatabaseUnavailable(response: Response): Promise<void> {
  assert.equal(response.status, 503);
  const body = await response.json() as { code?: string; message?: string; requestId?: string };
  assert.equal(body.code, "DATABASE_UNAVAILABLE");
  assert.match(body.message ?? "", /temporarily unavailable/i);
  assert.ok(body.requestId);
  assert.equal(response.headers.get("x-request-id"), body.requestId);
  assert.doesNotMatch(JSON.stringify(body), /mongodb:\/\/|private-user|private-password|private-host|Connection failed/);
}

test("MongoDB client is reused across calls", () => withMongoState(() => {
  assert.strictEqual(getMongoClient(), getMongoClient());
}));

test("concurrent MongoDB connection requests share one connection attempt", () => withMongoState(async () => {
  let connectCalls = 0;
  let resolveConnect!: (client: MongoClient) => void;
  const client = {
    connect() {
      connectCalls += 1;
      return new Promise<MongoClient>((resolve) => { resolveConnect = resolve; });
    },
    close() {
      assert.fail("The shared MongoClient must not be closed by a request.");
    },
  } as unknown as MongoClient;
  globalThis.__bechedawMongoClient = client;

  const attempts = [connectToMongo(), connectToMongo(), connectToMongo()];
  assert.equal(connectCalls, 1);
  resolveConnect(client);
  const connected = await Promise.all(attempts);
  assert.ok(connected.every((connectedClient) => connectedClient === client));
}));

test("a failed connection attempt is cleared so the next request can retry", () => withMongoState(async () => {
  let connectCalls = 0;
  const client = {
    connect() {
      connectCalls += 1;
      return connectCalls === 1
        ? Promise.reject(new Error("temporary connection failure"))
        : Promise.resolve(client as unknown as MongoClient);
    },
    close() {
      assert.fail("The shared MongoClient must not be closed by a request.");
    },
  } as unknown as MongoClient;
  globalThis.__bechedawMongoClient = client;

  await assert.rejects(connectToMongo(), /temporary connection failure/);
  assert.strictEqual(await connectToMongo(), client);
  assert.equal(connectCalls, 2);
}));

test("successful request connection stays open for reuse", () => withMongoState(async () => {
  let closeCalls = 0;
  const client = {
    connect: async () => client as unknown as MongoClient,
    close: async () => { closeCalls += 1; },
  } as unknown as MongoClient;
  globalThis.__bechedawMongoClient = client;

  await connectToMongo();
  assert.equal(closeCalls, 0);
}));

test("database connection failures return a safe 503 for non-signup auth methods", () => withUnavailableAuthDatabase(async () => {
  const cases: Array<{ method: string; handler: (request: Request) => Promise<Response>; path: string }> = [
    { method: "GET", handler: GET, path: "/api/auth/session" },
    { method: "POST", handler: POST, path: "/api/auth/sign-in/email" },
    { method: "PATCH", handler: PATCH, path: "/api/auth/user" },
    { method: "PUT", handler: PUT, path: "/api/auth/user" },
    { method: "DELETE", handler: DELETE, path: "/api/auth/sign-out" },
  ];

  for (const entry of cases) {
    const response = await entry.handler(new Request(`http://localhost:3000${entry.path}`, {
      method: entry.method,
      ...(entry.method === "GET" ? {} : { body: "{}", headers: { "content-type": "application/json" } }),
    }));
    await assertSafeDatabaseUnavailable(response);
  }
}));

test("signup database connection failures return a safe correlated 503", () => withUnavailableAuthDatabase(async () => {
  const response = await POST(new Request("http://localhost:3000/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      name: "Test Buyer",
      email: "test-buyer@example.invalid",
      password: "StrongPassword1",
      registrationType: "buyer",
    }),
  }));
  await assertSafeDatabaseUnavailable(response);
}));
