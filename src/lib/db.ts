import {
  MongoClient,
  MongoClientClosedError,
  MongoNotConnectedError,
  MongoTopologyClosedError,
  type Db,
  type MongoClientOptions,
} from "mongodb";

export interface MongoConnection {
  client: MongoClient;
  db: Db;
}

export interface MongoConnectionCache {
  client: MongoClient | null;
  db: Db | null;
  uri: string | null;
  connectPromise: Promise<MongoConnection> | null;
}

export interface MongoConnectionManagerOptions {
  getUri?: () => string;
  createClient?: (uri: string, options: MongoClientOptions) => MongoClient;
  cache?: MongoConnectionCache;
  clientOptions?: MongoClientOptions;
  onClientInvalidated?: (client: MongoClient) => void;
}

export interface MongoConnectionManager {
  getConnection: () => Promise<MongoConnection>;
  getDb: () => Promise<Db>;
  isClientUsable: (client: MongoClient | null | undefined) => client is MongoClient;
  invalidateConnection: (targetClient?: MongoClient) => void;
  closeConnection: () => Promise<void>;
}

interface InternalMongoClientShape {
  s?: { hasBeenClosed?: boolean };
  topology?: {
    isDestroyed?: () => boolean;
    isConnected?: () => boolean;
    s?: { state?: string };
  };
}

const DEFAULT_SERVER_SELECTION_TIMEOUT_MS = 10_000;
const DEFAULT_CONNECT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_POOL_SIZE = 10;

const connectedClients = new WeakSet<object>();
const closedClients = new WeakSet<object>();

const globalForMongo = globalThis as unknown as {
  __cleanBanglaMongoConnectionCache?: MongoConnectionCache;
};

function getDefaultMongoCache(): MongoConnectionCache {
  if (!globalForMongo.__cleanBanglaMongoConnectionCache) {
    globalForMongo.__cleanBanglaMongoConnectionCache = {
      client: null,
      db: null,
      uri: null,
      connectPromise: null,
    };
  }
  return globalForMongo.__cleanBanglaMongoConnectionCache;
}

/**
 * Reads `MONGODB_URI` cleanly at connection time rather than failing at import
 * during static build analysis.
 */
export function resolveMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    return uri;
  }

  if (process.env.NEXT_PHASE === "phase-production-build") {
    return "mongodb://127.0.0.1:27017/clean-bangla";
  }

  throw new Error("Missing required environment variable: MONGODB_URI");
}

function buildMongoClientOptions(
  uri: string,
  overrides?: MongoClientOptions,
): MongoClientOptions {
  return {
    maxPoolSize: DEFAULT_MAX_POOL_SIZE,
    ...(!uri.includes("serverSelectionTimeoutMS=")
      ? { serverSelectionTimeoutMS: DEFAULT_SERVER_SELECTION_TIMEOUT_MS }
      : {}),
    ...(!uri.includes("connectTimeoutMS=")
      ? { connectTimeoutMS: DEFAULT_CONNECT_TIMEOUT_MS }
      : {}),
    ...overrides,
  };
}

function markClientClosed(client: MongoClient | null | undefined): void {
  if (client && typeof client === "object") {
    closedClients.add(client);
    connectedClients.delete(client);
  }
}

/**
 * Checks whether a MongoClient instance has an active, non-closed topology.
 */
export function isMongoClientUsable(
  client: MongoClient | null | undefined,
): client is MongoClient {
  if (!client || typeof client !== "object") {
    return false;
  }

  if (closedClients.has(client)) {
    return false;
  }

  const internal = client as unknown as InternalMongoClientShape;
  if (internal.s?.hasBeenClosed) {
    markClientClosed(client);
    return false;
  }

  const topology = internal.topology;
  if (topology) {
    const state = topology.s?.state;
    if (
      topology.isDestroyed?.() ||
      state === "closed" ||
      state === "closing"
    ) {
      markClientClosed(client);
      return false;
    }

    if (
      typeof topology.isConnected === "function" &&
      !topology.isConnected()
    ) {
      return false;
    }

    return true;
  }

  return connectedClients.has(client);
}

/**
 * Detects MongoDB driver errors caused by a closed topology or unconnected client.
 */
export function isMongoConnectionLifecycleError(error: unknown): boolean {
  const visited = new Set<unknown>();
  let current: unknown = error;
  let depth = 0;

  while (current && depth < 6 && !visited.has(current)) {
    visited.add(current);

    if (
      current instanceof MongoTopologyClosedError ||
      current instanceof MongoClientClosedError ||
      current instanceof MongoNotConnectedError
    ) {
      return true;
    }

    if (current instanceof Error) {
      if (
        current.name === "MongoTopologyClosedError" ||
        current.name === "MongoClientClosedError" ||
        current.name === "MongoNotConnectedError"
      ) {
        return true;
      }

      if (
        current.message.includes("Topology is closed") ||
        current.message.includes("Client must be connected")
      ) {
        return true;
      }
    }

    if (typeof current === "object" && "cause" in current) {
      current = (current as { cause?: unknown }).cause;
      depth += 1;
      continue;
    }

    break;
  }

  return false;
}

/**
 * Creates a shared, lazy, self-recovering MongoDB connection manager.
 */
export function createMongoConnectionManager(
  managerOptions: MongoConnectionManagerOptions = {},
): MongoConnectionManager {
  const cache: MongoConnectionCache = managerOptions.cache ?? {
    client: null,
    db: null,
    uri: null,
    connectPromise: null,
  };
  const getUri = managerOptions.getUri ?? resolveMongoUri;
  const createClient =
    managerOptions.createClient ??
    ((uri: string, options: MongoClientOptions) =>
      new MongoClient(uri, options));

  const invalidateConnection = (targetClient?: MongoClient): void => {
    if (targetClient && cache.client && cache.client !== targetClient) {
      markClientClosed(targetClient);
      managerOptions.onClientInvalidated?.(targetClient);
      return;
    }

    const clientToDiscard = targetClient ?? cache.client;
    if (cache.client && (!targetClient || cache.client === targetClient)) {
      cache.client = null;
      cache.db = null;
    }

    if (clientToDiscard) {
      markClientClosed(clientToDiscard);
      managerOptions.onClientInvalidated?.(clientToDiscard);
      void Promise.resolve(clientToDiscard.close()).catch(() => undefined);
    }
  };

  const getConnection = async (): Promise<MongoConnection> => {
    const uri = getUri();

    if (
      cache.client &&
      cache.uri === uri &&
      isMongoClientUsable(cache.client)
    ) {
      return {
        client: cache.client,
        db: cache.db ?? cache.client.db(),
      };
    }

    if (cache.connectPromise && cache.uri === uri) {
      return await cache.connectPromise;
    }

    // Discard any closed or URI-mismatched previous client before opening a fresh one.
    if (cache.client) {
      invalidateConnection(cache.client);
    }

    cache.uri = uri;

    const pendingConnection = (async (): Promise<MongoConnection> => {
      const client = createClient(
        uri,
        buildMongoClientOptions(uri, managerOptions.clientOptions),
      );

      const handleClosed = () => {
        markClientClosed(client);
        if (cache.client === client) {
          cache.client = null;
          cache.db = null;
        }
        managerOptions.onClientInvalidated?.(client);
      };

      if (typeof client.on === "function") {
        client.on("topologyClosed", handleClosed);
        client.on("close", handleClosed);
      }

      try {
        await client.connect();
        if (closedClients.has(client)) {
          throw new MongoTopologyClosedError("Topology is closed");
        }
        connectedClients.add(client);

        if (!isMongoClientUsable(client)) {
          throw new MongoNotConnectedError(
            "MongoDB client is not connected after connect()",
          );
        }

        const db = client.db();
        cache.client = client;
        cache.db = db;
        return { client, db };
      } catch (error) {
        markClientClosed(client);
        if (cache.client === client) {
          cache.client = null;
          cache.db = null;
        }
        managerOptions.onClientInvalidated?.(client);
        await Promise.resolve(client.close()).catch(() => undefined);
        throw error;
      }
    })();

    cache.connectPromise = pendingConnection;

    try {
      return await pendingConnection;
    } finally {
      if (cache.connectPromise === pendingConnection) {
        cache.connectPromise = null;
      }
    }
  };

  const getDb = async (): Promise<Db> => {
    const { db } = await getConnection();
    return db;
  };

  const closeConnection = async (): Promise<void> => {
    const active = cache.client;
    cache.client = null;
    cache.db = null;
    cache.connectPromise = null;

    if (active) {
      markClientClosed(active);
      managerOptions.onClientInvalidated?.(active);
      await Promise.resolve(active.close()).catch(() => undefined);
    }
  };

  return {
    getConnection,
    getDb,
    isClientUsable: isMongoClientUsable,
    invalidateConnection,
    closeConnection,
  };
}

const defaultManager = createMongoConnectionManager({
  cache: getDefaultMongoCache(),
});

/**
 * Returns an open, usable MongoClient + Db pair from the shared serverless pool,
 * automatically recovering if a cached client's topology was closed.
 */
export async function getMongoConnection(): Promise<MongoConnection> {
  return await defaultManager.getConnection();
}

/**
 * Returns the connected MongoDB `Db` instance using the database from `MONGODB_URI`.
 */
export async function getMongoDb(): Promise<Db> {
  return await defaultManager.getDb();
}

/**
 * Invalidates and discards a closed or failed cached MongoClient instance.
 */
export function invalidateMongoConnection(targetClient?: MongoClient): void {
  defaultManager.invalidateConnection(targetClient);
}
