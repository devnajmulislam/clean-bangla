import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { mongoClient, mongoDb } from "@/lib/db";

export const USER_ROLES = ["CUSTOMER", "OPERATOR", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

const betterAuthSecret = process.env.BETTER_AUTH_SECRET?.trim();
const betterAuthUrl = (
  process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
)
  .trim()
  .replace(/\/+$/, "");
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

export const auth = betterAuth({
  ...(betterAuthSecret ? { secret: betterAuthSecret } : {}),
  baseURL: betterAuthUrl,
  database: mongodbAdapter(mongoDb, {
    client: mongoClient,
    usePlural: true,
  }),
  emailAndPassword: {
    enabled: true,
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),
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
  plugins: [
    jwt({
      jwks: {
        keyPairConfig: {
          alg: "EdDSA",
          crv: "Ed25519",
        },
      },
      jwt: {
        issuer: betterAuthUrl,
        audience: betterAuthUrl,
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
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
