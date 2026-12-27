import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import type { MongoClient } from "mongodb";
import {
  getMongoConnection,
  invalidateMongoConnection,
  isMongoClientUsable,
  isMongoConnectionLifecycleError,
  type MongoConnection,
  type MongoConnectionManager,
} from "./db";

export const USER_ROLES = ["CUSTOMER", "OPERATOR", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface AuthRuntimeConfig {
  secret?: string;
  baseURL?: string;
  googleClientId?: string;
  googleClientSecret?: string;
  enableNextCookies?: boolean;
}

export interface AuthManagerDependencies {
  connectionManager?: Pick<
    MongoConnectionManager,
    "getConnection" | "isClientUsable" | "invalidateConnection"
  >;
  runtimeConfig?: AuthRuntimeConfig;
  cache?: AuthRuntimeCache;
}

function readRuntimeConfig(overrides?: AuthRuntimeConfig): {
  secret?: string;
  baseURL: string;
  googleClientId?: string;
  googleClientSecret?: string;
  enableNextCookies: boolean;
} {
  const secret =
    (overrides?.secret ?? process.env.BETTER_AUTH_SECRET)?.trim() || undefined;
  const baseURL = (
    overrides?.baseURL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000"
  )
    .trim()
    .replace(/\/+$/, "");
  const googleClientId =
    (overrides?.googleClientId ?? process.env.GOOGLE_CLIENT_ID)?.trim() ||
    undefined;
  const googleClientSecret =
    (overrides?.googleClientSecret ?? process.env.GOOGLE_CLIENT_SECRET)?.trim() ||
    undefined;

  return {
    secret,
    baseURL,
    googleClientId,
    googleClientSecret,
    enableNextCookies: overrides?.enableNextCookies ?? true,
  };
}

function sanitizeErrorMessage(message: string): string {
  return message.replace(/\/\/[^@\s]+@/g, "//***@");
}

function createBetterAuthInstance(
  connection: MongoConnection,
  config: ReturnType<typeof readRuntimeConfig>,
  onLifecycleError: (client: MongoClient) => void,
) {
  const plugins = [
    jwt({
      jwks: {
        keyPairConfig: {
          alg: "EdDSA",
          crv: "Ed25519",
        },
      },
      jwt: {
        issuer: config.baseURL,
        audience: config.baseURL,
        expirationTime: "15m",
        definePayload: ({ user }) => {
          const record = user as Record<string, unknown>;
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role:
              typeof record.role === "string" ? record.role : "CUSTOMER",
            isActive:
              typeof record.isActive === "boolean" ? record.isActive : true,
          };
        },
      },
    }),
    ...(config.enableNextCookies ? [nextCookies()] : []),
  ];

  return betterAuth({
    ...(config.secret ? { secret: config.secret } : {}),
    baseURL: config.baseURL,
    database: mongodbAdapter(connection.db, {
      client: connection.client,
      usePlural: true,
    }),
    emailAndPassword: {
      enabled: true,
    },
    ...(config.googleClientId && config.googleClientSecret
      ? {
          socialProviders: {
            google: {
              clientId: config.googleClientId,
              clientSecret: config.googleClientSecret,
            },
          },
        }
      : {}),
    onAPIError: {
      onError(error) {
        if (isMongoConnectionLifecycleError(error)) {
          onLifecycleError(connection.client);
        }

        const isInternalApiError =
          typeof error === "object" &&
          error !== null &&
          "status" in error &&
          (error as { status?: unknown }).status === "INTERNAL_SERVER_ERROR";

        if (!(error instanceof Error)) {
          if (isInternalApiError) {
            console.error("[Better Auth] Internal server error");
          }
          return;
        }

        const isHttpError = "status" in error && !isInternalApiError;
        if (!isHttpError) {
          console.error(
            "[Better Auth] Unhandled auth error:",
            error.name,
            sanitizeErrorMessage(error.message),
          );
        }
      },
    },
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: false,
          input: true,
        },
        role: {
          type: "string",
          required: false,
          defaultValue: "CUSTOMER",
          input: false,
        },
        isActive: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: false,
        },
      },
    },
    plugins,
  });
}

export type AuthInstance = ReturnType<typeof createBetterAuthInstance>;
export type Session = AuthInstance["$Infer"]["Session"];

export interface AuthRuntimeEntry {
  auth: AuthInstance;
  client: MongoClient;
}

export interface AuthRuntimeCache {
  entry: AuthRuntimeEntry | null;
  initPromise: Promise<AuthRuntimeEntry> | null;
}

const globalForAuth = globalThis as unknown as {
  __cleanBanglaAuthCache?: AuthRuntimeCache;
};

function getDefaultAuthCache(): AuthRuntimeCache {
  if (!globalForAuth.__cleanBanglaAuthCache) {
    globalForAuth.__cleanBanglaAuthCache = {
      entry: null,
      initPromise: null,
    };
  }
  return globalForAuth.__cleanBanglaAuthCache;
}

/**
 * Creates a lazy, connection-aware Better Auth manager that discards and
 * rebuilds the Better Auth instance whenever the underlying MongoClient closes.
 */
export function createAuthManager(dependencies: AuthManagerDependencies = {}) {
  const connectionManager = dependencies.connectionManager ?? {
    getConnection: getMongoConnection,
    isClientUsable: isMongoClientUsable,
    invalidateConnection: invalidateMongoConnection,
  };
  const cache: AuthRuntimeCache = dependencies.cache ?? {
    entry: null,
    initPromise: null,
  };

  const invalidateEntry = (targetClient?: MongoClient) => {
    if (cache.entry && (!targetClient || cache.entry.client === targetClient)) {
      cache.entry = null;
    }
  };

  const getAuthEntry = async (): Promise<AuthRuntimeEntry> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const connection = await connectionManager.getConnection();

      if (
        cache.entry &&
        cache.entry.client === connection.client &&
        connectionManager.isClientUsable(connection.client)
      ) {
        return cache.entry;
      }

      if (cache.initPromise) {
        const pendingResult = await cache.initPromise.catch(() => null);
        if (
          pendingResult &&
          pendingResult.client === connection.client &&
          connectionManager.isClientUsable(pendingResult.client)
        ) {
          return pendingResult;
        }
      }

      // Initialize once concurrently and discard any stale Better Auth binding.
      let initPromiseRef: Promise<AuthRuntimeEntry> | null = null;
      const pending = (async (): Promise<AuthRuntimeEntry> => {
        const freshConnection = await connectionManager.getConnection();

        if (
          cache.entry &&
          cache.entry.client === freshConnection.client &&
          connectionManager.isClientUsable(freshConnection.client)
        ) {
          return cache.entry;
        }

        cache.entry = null;
        const config = readRuntimeConfig(dependencies.runtimeConfig);

        const instance = createBetterAuthInstance(
          freshConnection,
          config,
          (failedClient) => {
            invalidateEntry(failedClient);
            connectionManager.invalidateConnection(failedClient);
          },
        );

        try {
          await instance.$context;
        } catch (error) {
          invalidateEntry(freshConnection.client);
          connectionManager.invalidateConnection(freshConnection.client);
          throw error;
        }

        const nextEntry: AuthRuntimeEntry = {
          auth: instance,
          client: freshConnection.client,
        };
        cache.entry = nextEntry;
        return nextEntry;
      })();

      initPromiseRef = pending;
      cache.initPromise = pending;

      try {
        const resolved = await pending;
        if (connectionManager.isClientUsable(resolved.client)) {
          return resolved;
        }
        invalidateEntry(resolved.client);
        connectionManager.invalidateConnection(resolved.client);
      } finally {
        if (cache.initPromise === initPromiseRef) {
          cache.initPromise = null;
        }
      }
    }

    throw new Error("Unable to initialize Better Auth with a valid MongoDB client");
  };

  const getAuth = async (): Promise<AuthInstance> => {
    const entry = await getAuthEntry();
    return entry.auth;
  };

  const handleAuthRequest = async (request: Request): Promise<Response> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const retryCandidate = attempt === 0 ? request.clone() : null;
      const entry = await getAuthEntry();

      try {
        const response = await entry.auth.handler(request);
        if (
          response.status >= 500 &&
          !connectionManager.isClientUsable(entry.client)
        ) {
          invalidateEntry(entry.client);
          connectionManager.invalidateConnection(entry.client);
          if (attempt === 0 && retryCandidate) {
            request = retryCandidate;
            continue;
          }
        }
        return response;
      } catch (error) {
        if (isMongoConnectionLifecycleError(error)) {
          invalidateEntry(entry.client);
          connectionManager.invalidateConnection(entry.client);
          if (attempt === 0 && retryCandidate) {
            request = retryCandidate;
            continue;
          }
        }
        throw error;
      }
    }

    return new Response(null, {
      status: 500,
      statusText: "Internal Server Error",
    });
  };

  const getAuthSession = async (
    requestHeaders: Headers,
  ): Promise<Session | null> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const entry = await getAuthEntry();
      try {
        return await entry.auth.api.getSession({
          headers: requestHeaders,
        });
      } catch (error) {
        if (isMongoConnectionLifecycleError(error)) {
          invalidateEntry(entry.client);
          connectionManager.invalidateConnection(entry.client);
          if (attempt === 0) {
            continue;
          }
        }
        throw error;
      }
    }

    return null;
  };

  return {
    getAuth,
    handleAuthRequest,
    getAuthSession,
    invalidateEntry,
  };
}

const defaultAuthManager = createAuthManager({
  cache: getDefaultAuthCache(),
});

/**
 * Returns the lazily initialized Better Auth instance bound to a verified open MongoClient.
 */
export async function getAuth(): Promise<AuthInstance> {
  return await defaultAuthManager.getAuth();
}

/**
 * Handles Better Auth HTTP requests with closed-client detection and automatic one-shot recovery.
 */
export async function handleAuthRequest(request: Request): Promise<Response> {
  return await defaultAuthManager.handleAuthRequest(request);
}

/**
 * Resolves the server-side Better Auth session using an active MongoDB connection.
 */
export async function getAuthSession(
  requestHeaders: Headers,
): Promise<Session | null> {
  return await defaultAuthManager.getAuthSession(requestHeaders);
}
