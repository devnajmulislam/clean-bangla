import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { hashPassword } from "better-auth/crypto";
import { MongoTopologyClosedError, ObjectId } from "mongodb";
import {
  createMongoConnectionManager,
  isMongoClientUsable,
  isMongoConnectionLifecycleError,
} from "../src/lib/db.ts";
import { createAuthManager } from "../src/lib/auth.ts";
import {
  AUTH_SERVICE_UNAVAILABLE_MESSAGE,
  INVALID_CREDENTIALS_FALLBACK_MESSAGE,
  resolveLoginErrorMessage,
} from "../src/lib/auth-errors.ts";

const TEST_SECRET = "test-secret-0123456789abcdef0123456789abcdef";
const TEST_BASE_URL = "http://localhost:3000";

function isPlainObject(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Date) &&
    !(value instanceof ObjectId) &&
    !(value instanceof RegExp)
  );
}

function valuesEqual(left, right) {
  if (left instanceof ObjectId && right instanceof ObjectId) {
    return left.toHexString() === right.toHexString();
  }
  if (left instanceof ObjectId && typeof right === "string") {
    return left.toHexString() === right;
  }
  if (typeof left === "string" && right instanceof ObjectId) {
    return left === right.toHexString();
  }
  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }
  return left === right;
}

function matchesFilter(doc, filter) {
  if (!filter || Object.keys(filter).length === 0) {
    return true;
  }
  for (const [key, expected] of Object.entries(filter)) {
    if (key === "$and") {
      if (!expected.every((clause) => matchesFilter(doc, clause))) {
        return false;
      }
      continue;
    }
    if (key === "$or") {
      if (!expected.some((clause) => matchesFilter(doc, clause))) {
        return false;
      }
      continue;
    }
    if (key === "$nor") {
      if (expected.some((clause) => matchesFilter(doc, clause))) {
        return false;
      }
      continue;
    }
    if (key === "$expr" && isPlainObject(expected) && Array.isArray(expected.$eq)) {
      const [exprLeft, exprRight] = expected.$eq;
      const resolvedLeft =
        typeof exprLeft === "string" && exprLeft.startsWith("$")
          ? doc[exprLeft.slice(1)]
          : exprLeft;
      if (!valuesEqual(resolvedLeft, exprRight)) {
        return false;
      }
      continue;
    }

    const actual = doc[key];
    if (isPlainObject(expected)) {
      if ("$regex" in expected) {
        const flags = typeof expected.$options === "string" ? expected.$options : "";
        const regex = new RegExp(expected.$regex, flags);
        if (typeof actual !== "string" || !regex.test(actual)) {
          return false;
        }
        continue;
      }
      if ("$in" in expected) {
        if (!expected.$in.some((item) => valuesEqual(actual, item))) {
          return false;
        }
        continue;
      }
      if ("$nin" in expected) {
        if (expected.$nin.some((item) => valuesEqual(actual, item))) {
          return false;
        }
        continue;
      }
      if ("$ne" in expected) {
        if (valuesEqual(actual, expected.$ne)) {
          return false;
        }
        continue;
      }
      if ("$gt" in expected && !(actual > expected.$gt)) return false;
      if ("$gte" in expected && !(actual >= expected.$gte)) return false;
      if ("$lt" in expected && !(actual < expected.$lt)) return false;
      if ("$lte" in expected && !(actual <= expected.$lte)) return false;
      continue;
    }

    if (!valuesEqual(actual, expected)) {
      return false;
    }
  }
  return true;
}

function resolveVar(expr, row) {
  if (typeof expr === "string" && expr.startsWith("$")) {
    return row[expr.slice(1)];
  }
  return expr;
}

function applyLookupFilter(doc, filter, vars) {
  if (!filter || Object.keys(filter).length === 0) return true;
  if (filter.$expr?.$eq) {
    const [leftExpr, rightExpr] = filter.$expr.$eq;
    const leftVal = resolveVar(leftExpr, doc);
    const rightVal =
      typeof rightExpr === "string" && rightExpr.startsWith("$$")
        ? vars[rightExpr.slice(2)]
        : rightExpr;
    return valuesEqual(leftVal, rightVal);
  }
  return matchesFilter(doc, filter);
}

/**
 * Isolated in-memory MongoDB driver harness preserving documents across
 * client disconnect/recovery without touching any real database.
 */
function createMockMongoHarness(options = {}) {
  const stores = new Map();
  const indexes = new Map();
  const clients = [];
  let connectAttempt = 0;

  const getStore = (name) => {
    if (!stores.has(name)) {
      stores.set(name, []);
    }
    return stores.get(name);
  };

  const getIndexSet = (name) => {
    if (!indexes.has(name)) {
      indexes.set(name, []);
    }
    return indexes.get(name);
  };

  const runPipeline = (collectionName, pipeline) => {
    let rows = getStore(collectionName).map((doc) => ({ ...doc }));

    for (const stage of pipeline) {
      if ("$match" in stage) {
        rows = rows.filter((row) => matchesFilter(row, stage.$match));
      } else if ("$lookup" in stage) {
        const lookup = stage.$lookup;
        const foreignRows = getStore(lookup.from);
        rows = rows.map((row) => {
          let joined;
          if (lookup.pipeline) {
            const vars = {};
            for (const [varName, varPath] of Object.entries(lookup.let ?? {})) {
              vars[varName] = resolveVar(varPath, row);
            }
            let sub = foreignRows.map((doc) => ({ ...doc }));
            for (const subStage of lookup.pipeline) {
              if ("$match" in subStage) {
                sub = sub.filter((doc) =>
                  applyLookupFilter(doc, subStage.$match, vars),
                );
              } else if ("$limit" in subStage) {
                sub = sub.slice(0, subStage.$limit);
              }
            }
            joined = sub;
          } else {
            const localVal = row[lookup.localField];
            joined = foreignRows
              .filter((doc) => valuesEqual(doc[lookup.foreignField], localVal))
              .map((doc) => ({ ...doc }));
          }
          return { ...row, [lookup.as]: joined };
        });
      } else if ("$unwind" in stage) {
        const target = stage.$unwind.path.slice(1);
        const expanded = [];
        for (const row of rows) {
          const arr = Array.isArray(row[target]) ? row[target] : [];
          if (arr.length === 0) {
            if (stage.$unwind.preserveNullAndEmptyArrays) {
              const next = { ...row };
              delete next[target];
              expanded.push(next);
            }
          } else {
            for (const item of arr) {
              expanded.push({ ...row, [target]: item });
            }
          }
        }
        rows = expanded;
      } else if ("$project" in stage) {
        const projKeys = Object.keys(stage.$project);
        rows = rows.map((row) => {
          const projected = { _id: row._id };
          for (const key of projKeys) {
            if (stage.$project[key] && key in row) {
              projected[key] = row[key];
            }
          }
          return projected;
        });
      } else if ("$sort" in stage) {
        const [[field, dir]] = Object.entries(stage.$sort);
        rows.sort((a, b) => {
          if (a[field] === b[field]) return 0;
          return (a[field] < b[field] ? -1 : 1) * (dir < 0 ? -1 : 1);
        });
      } else if ("$skip" in stage) {
        rows = rows.slice(stage.$skip);
      } else if ("$limit" in stage) {
        rows = rows.slice(0, stage.$limit);
      } else if ("$count" in stage) {
        rows = [{ [stage.$count]: rows.length }];
      }
    }

    return rows;
  };

  class MockMongoClient extends EventEmitter {
    constructor(uri) {
      super();
      this.uri = uri;
      this.id = clients.length + 1;
      this.operationCalls = 0;
      this.closeCalls = 0;
      this.throwMidFlightOnNextOp = false;
      this.s = { hasBeenClosed: false };
      this.topology = {
        s: { state: "closed" },
        isConnected: () => this.topology.s.state === "connected",
        isDestroyed: () => this.topology.s.state === "closed",
      };
      clients.push(this);
    }

    assertOpen() {
      if (this.throwMidFlightOnNextOp) {
        this.throwMidFlightOnNextOp = false;
        this.topology.s.state = "closed";
        this.emit("topologyClosed", { topologyId: this.id });
        throw new MongoTopologyClosedError("Topology is closed");
      }
      if (this.s.hasBeenClosed || this.topology.s.state !== "connected") {
        throw new MongoTopologyClosedError("Topology is closed");
      }
      this.operationCalls += 1;
    }

    async connect() {
      connectAttempt += 1;
      if (options.connectDelayMs) {
        await new Promise((r) => setTimeout(r, options.connectDelayMs));
      }
      if (options.onConnectAttempt) {
        await options.onConnectAttempt(connectAttempt, this);
      }
      this.topology.s.state = "connected";
      this.emit("open", this);
      return this;
    }

    async close() {
      this.closeCalls += 1;
      this.s.hasBeenClosed = true;
      const wasClosed = this.topology.s.state === "closed";
      this.topology.s.state = "closed";
      if (!wasClosed) {
        this.emit("topologyClosed", { topologyId: this.id });
      }
      this.emit("close");
    }

    simulateTopologyClosure() {
      this.topology.s.state = "closed";
      this.emit("topologyClosed", { topologyId: this.id });
    }

    startSession() {
      return {
        inTransaction: () => false,
        withTransaction: async (fn) => await fn(),
        endSession: async () => undefined,
      };
    }

    db() {
      const assertOpen = () => this.assertOpen();
      return {
        databaseName: "test",
        collection(name) {
          return {
            async createIndex(keySpec, idxOpts = {}) {
              assertOpen();
              getIndexSet(name).push({ key: keySpec, ...idxOpts });
              return idxOpts.name ?? "idx";
            },
            listIndexes() {
              return {
                async toArray() {
                  assertOpen();
                  return getIndexSet(name);
                },
              };
            },
            async insertOne(doc) {
              assertOpen();
              const stored = {
                ...doc,
                _id: doc._id ?? new ObjectId(),
              };
              getStore(name).push(stored);
              return { insertedId: stored._id };
            },
            async findOne(filter) {
              assertOpen();
              const found = getStore(name).find((d) => matchesFilter(d, filter));
              return found ? { ...found } : null;
            },
            aggregate(pipeline) {
              return {
                async toArray() {
                  assertOpen();
                  return runPipeline(name, pipeline);
                },
              };
            },
            async findOneAndUpdate(filter, update) {
              assertOpen();
              const list = getStore(name);
              const idx = list.findIndex((d) => matchesFilter(d, filter));
              if (idx === -1) return { value: null };
              const next = { ...list[idx] };
              if (update.$set) Object.assign(next, update.$set);
              if (update.$inc) {
                for (const [k, delta] of Object.entries(update.$inc)) {
                  next[k] = (next[k] ?? 0) + delta;
                }
              }
              list[idx] = next;
              return { value: { ...next } };
            },
            async updateMany(filter, update) {
              assertOpen();
              let modifiedCount = 0;
              const list = getStore(name);
              for (let i = 0; i < list.length; i += 1) {
                if (matchesFilter(list[i], filter)) {
                  list[i] = { ...list[i], ...(update.$set ?? {}) };
                  modifiedCount += 1;
                }
              }
              return { modifiedCount };
            },
            async deleteOne(filter) {
              assertOpen();
              const list = getStore(name);
              const idx = list.findIndex((d) => matchesFilter(d, filter));
              if (idx !== -1) {
                list.splice(idx, 1);
                return { deletedCount: 1 };
              }
              return { deletedCount: 0 };
            },
            async deleteMany(filter) {
              assertOpen();
              const list = getStore(name);
              const remaining = list.filter((d) => !matchesFilter(d, filter));
              const deletedCount = list.length - remaining.length;
              stores.set(name, remaining);
              return { deletedCount };
            },
            async findOneAndDelete(filter) {
              assertOpen();
              const list = getStore(name);
              const idx = list.findIndex((d) => matchesFilter(d, filter));
              if (idx === -1) return { value: null };
              const [removed] = list.splice(idx, 1);
              return { value: { ...removed } };
            },
          };
        },
      };
    }
  }

  return {
    stores,
    clients,
    getStore,
    createClient: (uri) => new MockMongoClient(uri),
  };
}

test("1. Normal MongoDB connection opens lazily, caches, and reuses active client", async () => {
  const harness = createMockMongoHarness();
  const manager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:27017/test",
    createClient: harness.createClient,
  });

  assert.equal(harness.clients.length, 0);

  const first = await manager.getConnection();
  const second = await manager.getConnection();

  assert.equal(harness.clients.length, 1);
  assert.strictEqual(first.client, second.client);
  assert.equal(manager.isClientUsable(first.client), true);

  await manager.closeConnection();
  assert.equal(manager.isClientUsable(first.client), false);
});

test("2. Initial connection failure cleans up and recovers on the next request", async () => {
  let failFirst = true;
  const harness = createMockMongoHarness({
    onConnectAttempt: async (attempt) => {
      if (attempt === 1 && failFirst) {
        failFirst = false;
        throw new Error("Simulated initial Atlas connection failure");
      }
    },
  });

  const manager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:27017/test",
    createClient: harness.createClient,
  });

  await assert.rejects(
    () => manager.getConnection(),
    /Simulated initial Atlas connection failure/,
  );

  assert.equal(harness.clients.length, 1);
  assert.equal(harness.clients[0].closeCalls, 1);
  assert.equal(manager.isClientUsable(harness.clients[0]), false);

  const recovered = await manager.getConnection();
  assert.equal(harness.clients.length, 2);
  assert.strictEqual(recovered.client, harness.clients[1]);
  assert.equal(manager.isClientUsable(recovered.client), true);
});

test("3. Closed MongoClient is detected, discarded, and replaced (including real mongodb@7.10.1 driver)", async () => {
  const harness = createMockMongoHarness();
  const manager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:27017/test",
    createClient: harness.createClient,
  });

  const conn1 = await manager.getConnection();
  conn1.client.simulateTopologyClosure();

  assert.equal(manager.isClientUsable(conn1.client), false);

  const conn2 = await manager.getConnection();
  assert.notStrictEqual(conn2.client, conn1.client);
  assert.equal(manager.isClientUsable(conn2.client), true);
  assert.equal(harness.clients.length, 2);

  // Also test real mongodb@7.10.1 MongoClient closed topology detection & recovery:
  const { MongoClient } = await import("mongodb");
  let attempts = 0;
  const realDriverManager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:1/test?serverSelectionTimeoutMS=40",
    createClient: (uri, opts) => {
      attempts += 1;
      if (attempts === 1) {
        return new MongoClient(uri, opts);
      }
      return harness.createClient(uri, opts);
    },
  });
  await assert.rejects(() => realDriverManager.getConnection());
  assert.equal(isMongoClientUsable(null), false);
  const recoveredReal = await realDriverManager.getConnection();
  assert.equal(realDriverManager.isClientUsable(recoveredReal.client), true);
  assert.equal(
    isMongoConnectionLifecycleError(new MongoTopologyClosedError("Topology is closed")),
    true,
  );
  assert.equal(
    isMongoConnectionLifecycleError(new Error("E11000 duplicate key error")),
    false,
  );
});

test("4 & 5. Simultaneous recovery requests share one fresh client and Better Auth rebinds cleanly", async () => {
  const harness = createMockMongoHarness({ connectDelayMs: 25 });
  const connectionManager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:27017/test",
    createClient: harness.createClient,
  });
  const authManager = createAuthManager({
    connectionManager,
    runtimeConfig: {
      secret: TEST_SECRET,
      baseURL: TEST_BASE_URL,
      enableNextCookies: false,
    },
  });

  const auth1 = await authManager.getAuth();
  const initialJwksRes = await authManager.handleAuthRequest(
    new Request(`${TEST_BASE_URL}/api/auth/jwks`),
  );
  assert.equal(initialJwksRes.status, 200);
  const initialJwksBody = await initialJwksRes.json();
  const expectedKid = initialJwksBody.keys[0].kid;

  assert.equal(harness.clients.length, 1);
  const firstClient = harness.clients[0];
  const callsBeforeClose = firstClient.operationCalls;

  // Simulate topology closure on warm serverless container
  firstClient.simulateTopologyClosure();
  assert.equal(connectionManager.isClientUsable(firstClient), false);

  // Fire 6 simultaneous requests during recovery
  const responses = await Promise.all(
    Array.from({ length: 6 }, () =>
      authManager.handleAuthRequest(
        new Request(`${TEST_BASE_URL}/api/auth/jwks`),
      ),
    ),
  );

  for (const res of responses) {
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(Array.isArray(body.keys), true);
    assert.equal(body.keys.length, 1);
    assert.equal(body.keys[0].kid, expectedKid);
  }

  // Dead firstClient received zero post-close operations, only one fresh client was created
  assert.equal(firstClient.operationCalls, callsBeforeClose);
  assert.equal(harness.clients.length, 2);
  const auth2 = await authManager.getAuth();
  assert.notStrictEqual(auth2, auth1);
  assert.ok(harness.clients[1].operationCalls > 0);
});

test("6. JWKS endpoint works and preserves existing JWKS key ID after client closure and mid-flight recovery", async () => {
  const harness = createMockMongoHarness();
  const connectionManager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:27017/test",
    createClient: harness.createClient,
  });
  const authManager = createAuthManager({
    connectionManager,
    runtimeConfig: {
      secret: TEST_SECRET,
      baseURL: TEST_BASE_URL,
      enableNextCookies: false,
    },
  });

  const initialRes = await authManager.handleAuthRequest(
    new Request(`${TEST_BASE_URL}/api/auth/jwks`),
  );
  assert.equal(initialRes.status, 200);
  const initialJwks = await initialRes.json();
  const expectedKid = initialJwks.keys[0].kid;
  assert.ok(expectedKid);

  // Simulate closed client discovered only mid-operation on an existing warm client
  harness.clients[0].throwMidFlightOnNextOp = true;

  const recoveredRes = await authManager.handleAuthRequest(
    new Request(`${TEST_BASE_URL}/api/auth/jwks`),
  );
  assert.equal(recoveredRes.status, 200);
  const recoveredJwks = await recoveredRes.json();
  assert.equal(recoveredJwks.keys[0].kid, expectedKid);
  assert.equal(harness.clients.length, 2);
});

test("7 & 8. Email sign-in and existing sessions work compatibly across MongoClient closure & recovery", async () => {
  const harness = createMockMongoHarness();
  const connectionManager = createMongoConnectionManager({
    getUri: () => "mongodb://127.0.0.1:27017/test",
    createClient: harness.createClient,
  });
  const authManager = createAuthManager({
    connectionManager,
    runtimeConfig: {
      secret: TEST_SECRET,
      baseURL: TEST_BASE_URL,
      enableNextCookies: false,
    },
  });

  // Pre-seed Admin user + credential account matching seedAdmin.ts structure
  const adminId = new ObjectId();
  const hashedPassword = await hashPassword("AdminPass123!");
  const now = new Date();
  harness.getStore("users").push({
    _id: adminId,
    name: "System Administrator",
    email: "admin-test@cleanbangla.local",
    emailVerified: true,
    phone: null,
    image: null,
    role: "ADMIN",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
  harness.getStore("accounts").push({
    _id: new ObjectId(),
    accountId: String(adminId),
    providerId: "credential",
    userId: adminId,
    password: hashedPassword,
    createdAt: now,
    updatedAt: now,
  });

  // Close initial client before sign-in to verify credential sign-in after recovery
  await authManager.getAuth();
  harness.clients[0].simulateTopologyClosure();

  // Wrong password returns 401 (never 500)
  const badRes = await authManager.handleAuthRequest(
    new Request(`${TEST_BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: TEST_BASE_URL,
      },
      body: JSON.stringify({
        email: "admin-test@cleanbangla.local",
        password: "WrongPassword!",
      }),
    }),
  );
  assert.equal(badRes.status, 401);

  // Valid login after recovery succeeds
  const loginRes = await authManager.handleAuthRequest(
    new Request(`${TEST_BASE_URL}/api/auth/sign-in/email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: TEST_BASE_URL,
      },
      body: JSON.stringify({
        email: "admin-test@cleanbangla.local",
        password: "AdminPass123!",
      }),
    }),
  );
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  assert.equal(loginBody.user.email, "admin-test@cleanbangla.local");
  assert.equal(loginBody.user.role, "ADMIN");

  const setCookie = loginRes.headers.get("set-cookie");
  assert.ok(setCookie, "Expected session cookie on sign-in");
  const cookieHeader = setCookie.split(";")[0];

  // Existing session works before another closure
  const sessionBefore = await authManager.getAuthSession(
    new Headers({ cookie: cookieHeader }),
  );
  assert.equal(sessionBefore?.user.email, "admin-test@cleanbangla.local");
  assert.equal(
    (sessionBefore?.user)?.role,
    "ADMIN",
  );

  // Close client again AND force mid-flight error during getSession recovery
  harness.clients[1].throwMidFlightOnNextOp = true;

  const sessionAfter = await authManager.getAuthSession(
    new Headers({ cookie: cookieHeader }),
  );
  assert.equal(sessionAfter?.user.email, "admin-test@cleanbangla.local");
  assert.equal(harness.clients.length, 3);

  // Session HTTP endpoint also succeeds on recovered client
  const sessionHttpRes = await authManager.handleAuthRequest(
    new Request(`${TEST_BASE_URL}/api/auth/get-session`, {
      headers: { cookie: cookieHeader },
    }),
  );
  assert.equal(sessionHttpRes.status, 200);
  const sessionHttpBody = await sessionHttpRes.json();
  assert.equal(sessionHttpBody.user.email, "admin-test@cleanbangla.local");
});

test("LoginForm error mapping separates HTTP 5xx outages from HTTP 401 invalid credentials", () => {
  assert.equal(
    resolveLoginErrorMessage({
      status: 401,
      message: "Invalid email or password",
    }),
    "Invalid email or password",
  );
  assert.equal(
    resolveLoginErrorMessage({ status: 401 }),
    INVALID_CREDENTIALS_FALLBACK_MESSAGE,
  );
  assert.equal(
    resolveLoginErrorMessage({ status: 500 }),
    AUTH_SERVICE_UNAVAILABLE_MESSAGE,
  );
  assert.equal(
    resolveLoginErrorMessage({
      status: 500,
      message: "MongoTopologyClosedError: Topology is closed",
    }),
    AUTH_SERVICE_UNAVAILABLE_MESSAGE,
  );
  assert.equal(
    resolveLoginErrorMessage({
      status: 503,
      message: "Upstream error",
    }),
    AUTH_SERVICE_UNAVAILABLE_MESSAGE,
  );
});
