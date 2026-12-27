import path from "node:path";
import { fileURLToPath } from "node:url";
import { MongoClient } from "mongodb";
import {
  getJwkMetadata,
  loadFrontendEnvMap,
  readMaskedSecret,
  resolveMongoUri,
  testSecretAgainstJwk,
} from "./jwks-helpers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = path.resolve(__dirname, "..");

async function main() {
  const args = new Set(process.argv.slice(2));
  const execute =
    args.has("--execute") && args.has("--confirm-production-jwks-rotation");
  const promptSecret = args.has("--prompt-secret");

  const mongoUri = resolveMongoUri(FRONTEND_ROOT);
  const localEnv = loadFrontendEnvMap(FRONTEND_ROOT);

  let targetSecret = "";
  if (promptSecret) {
    targetSecret = (
      await readMaskedSecret(
        "Enter the target active BETTER_AUTH_SECRET (input masked): ",
      )
    ).trim();
  } else {
    targetSecret = (
      process.env.BETTER_AUTH_SECRET ??
      localEnv.BETTER_AUTH_SECRET ??
      ""
    ).trim();
  }

  if (execute && targetSecret.length < 32) {
    console.error(
      "Refusing JWKS rotation: active target BETTER_AUTH_SECRET must be at least 32 characters.",
    );
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    const db = client.db();

    const [jwksDocs, usersCount, sessionsCount] = await Promise.all([
      db.collection("jwkss").find({}).toArray(),
      db.collection("users").countDocuments({}),
      db.collection("sessions").countDocuments({}),
    ]);

    const unreadableIds = [];
    const inspections = [];

    for (const doc of jwksDocs) {
      const canDecrypt = targetSecret
        ? await testSecretAgainstJwk(targetSecret, doc)
        : false;
      if (!canDecrypt) {
        unreadableIds.push(doc._id);
      }
      inspections.push({
        ...getJwkMetadata(doc),
        decryptableWithTargetSecret: canDecrypt,
      });
    }

    console.log("Mode:", execute ? "EXECUTE" : "DRY-RUN (read-only)");
    console.log("Database:", db.databaseName);
    console.log("Preserved counts:", {
      users: usersCount,
      sessions: sessionsCount,
    });
    console.log("JWKS key inspection:", inspections);

    if (unreadableIds.length === 0) {
      console.log(
        "All existing JWKS keys already decrypt cleanly with the target secret. No rotation needed.",
      );
      return;
    }

    if (!execute) {
      console.log(
        `DRY-RUN: Would remove ${unreadableIds.length} un-decryptable JWKS record(s) while preserving all users/accounts/requests/payments.`,
      );
      console.log(
        "Re-run only after explicit confirmation with: node scripts/rotate-jwks-safe.mjs --prompt-secret --execute --confirm-production-jwks-rotation",
      );
      return;
    }

    const deletion = await db
      .collection("jwkss")
      .deleteMany({ _id: { $in: unreadableIds } });

    console.log(
      `Removed ${deletion.deletedCount} un-decryptable JWKS record(s).`,
    );
    console.log(
      "Next step: request GET /api/auth/jwks on the active deployment to mint a fresh encrypted EdDSA/Ed25519 key pair.",
    );
  } finally {
    targetSecret = "";
    await client.close();
  }
}

main().catch((error) => {
  console.error(
    "JWKS rotation check failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
