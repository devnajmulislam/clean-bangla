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
  const useLocalEnv = args.has("--check-local-env");
  const mongoUri = resolveMongoUri(FRONTEND_ROOT);

  let candidateSecret = "";
  if (useLocalEnv) {
    const localEnv = loadFrontendEnvMap(FRONTEND_ROOT);
    candidateSecret =
      process.env.BETTER_AUTH_SECRET ?? localEnv.BETTER_AUTH_SECRET ?? "";
  } else {
    candidateSecret = await readMaskedSecret(
      "Enter candidate BETTER_AUTH_SECRET (input masked): ",
    );
  }

  if (!candidateSecret) {
    console.error("No BETTER_AUTH_SECRET provided. Aborting.");
    process.exitCode = 1;
    return;
  }

  const trimmedCandidate = candidateSecret.trim();
  const hadSurroundingWhitespace = candidateSecret !== trimmedCandidate;
  const candidateLength = candidateSecret.length;
  const trimmedLength = trimmedCandidate.length;

  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    const db = client.db();
    const jwksDocs = await db.collection("jwkss").find({}).toArray();

    console.log("Database:", db.databaseName);
    console.log("JWKS records found:", jwksDocs.length);
    console.log("Candidate metadata:", {
      source: useLocalEnv ? "env/.env.local" : "masked-input",
      candidateLength,
      trimmedLength,
      hadSurroundingWhitespace,
    });

    if (jwksDocs.length === 0) {
      console.log("RESULT: NO JWKS RECORDS FOUND");
      return;
    }

    let anyExact = false;
    let anyTrimmed = false;

    for (const doc of jwksDocs) {
      const exactMatch = await testSecretAgainstJwk(candidateSecret, doc);
      const trimmedMatch = hadSurroundingWhitespace
        ? await testSecretAgainstJwk(trimmedCandidate, doc)
        : exactMatch;

      anyExact = anyExact || exactMatch;
      anyTrimmed = anyTrimmed || trimmedMatch;

      console.log({
        ...getJwkMetadata(doc),
        exactMatch,
        trimmedMatch,
      });
    }

    if (anyExact) {
      console.log("RESULT: MATCH (exact)");
    } else if (anyTrimmed) {
      console.log(
        "RESULT: MATCH (trimmed only — ensure no leading/trailing spaces or newlines in Vercel)",
      );
    } else {
      console.log("RESULT: NO MATCH");
      process.exitCode = 2;
    }
  } finally {
    candidateSecret = "";
    await client.close();
  }
}

main().catch((error) => {
  console.error(
    "JWKS verification failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  process.exitCode = 1;
});
