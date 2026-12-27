import fs from "node:fs";
import path from "node:path";
import { symmetricDecrypt, parseEnvelope } from "better-auth/crypto";

export function loadFrontendEnvMap(frontendRoot = process.cwd()) {
  const envPath = path.resolve(frontendRoot, ".env.local");
  const result = {};
  if (!fs.existsSync(envPath)) {
    return result;
  }

  for (const rawLine of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const rawVal = trimmed.slice(eq + 1).trim();
    const unquoted =
      (rawVal.startsWith('"') && rawVal.endsWith('"')) ||
      (rawVal.startsWith("'") && rawVal.endsWith("'"))
        ? rawVal.slice(1, -1)
        : rawVal;
    result[key] = unquoted;
  }
  return result;
}

export function resolveMongoUri(frontendRoot = process.cwd()) {
  const envUri = process.env.MONGODB_URI?.trim();
  if (envUri) return envUri;
  const localEnv = loadFrontendEnvMap(frontendRoot);
  if (localEnv.MONGODB_URI?.trim()) return localEnv.MONGODB_URI.trim();
  throw new Error(
    "MONGODB_URI is required (set in environment or clean-bangla/.env.local).",
  );
}

export async function readMaskedSecret(promptLabel) {
  if (!process.stdin.isTTY) {
    const chunks = [];
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks).toString("utf8").replace(/\r?\n$/, "");
  }

  return await new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    const chars = [];
    let settled = false;

    const cleanup = () => {
      stdin.removeListener("data", onData);
      if (stdin.isTTY) {
        try {
          stdin.setRawMode(false);
        } catch {
          // Ignore raw mode restore errors on shutdown.
        }
      }
      stdin.pause();
    };

    const finish = (value, err) => {
      if (settled) return;
      settled = true;
      cleanup();
      stdout.write("\n");
      if (err) reject(err);
      else resolve(value);
    };

    const onData = (buffer) => {
      const str = buffer.toString("utf8");
      if (str.startsWith("\u001b")) {
        return;
      }
      for (const ch of str) {
        const code = ch.codePointAt(0) ?? 0;
        if (ch === "\r" || ch === "\n" || ch === "\u0004") {
          finish(chars.join(""));
          return;
        }
        if (ch === "\u0003") {
          finish("", new Error("Aborted by user."));
          return;
        }
        if (ch === "\u0008" || ch === "\u007f") {
          if (chars.length > 0) {
            chars.pop();
            stdout.write("\b \b");
          }
          continue;
        }
        if (code >= 0x20) {
          chars.push(ch);
          stdout.write("*");
        }
      }
    };

    stdout.write(promptLabel);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

export async function testSecretAgainstJwk(candidateSecret, jwkDoc) {
  if (!candidateSecret || typeof jwkDoc.privateKey !== "string") {
    return false;
  }

  try {
    const parsedCipher = JSON.parse(jwkDoc.privateKey);
    const decryptedPlain = await symmetricDecrypt({
      key: candidateSecret,
      data: parsedCipher,
    });
    const privateJwk = JSON.parse(decryptedPlain);
    const publicJwk =
      typeof jwkDoc.publicKey === "string" ? JSON.parse(jwkDoc.publicKey) : {};

    return Boolean(
      privateJwk &&
        typeof privateJwk.kty === "string" &&
        typeof privateJwk.d === "string" &&
        (!publicJwk.x || privateJwk.x === publicJwk.x),
    );
  } catch {
    return false;
  }
}

export function getJwkMetadata(jwkDoc) {
  let envelopeVersion = null;
  let hasVersionedEnvelope = false;
  if (typeof jwkDoc.privateKey === "string") {
    try {
      const parsedCipher = JSON.parse(jwkDoc.privateKey);
      if (typeof parsedCipher === "string") {
        const envelope = parseEnvelope(parsedCipher);
        if (envelope) {
          hasVersionedEnvelope = true;
          envelopeVersion = envelope.version;
        }
      }
    } catch {
      // Ignore parse failures while inspecting non-secret metadata.
    }
  }

  return {
    kid: jwkDoc.id ?? String(jwkDoc._id),
    alg: jwkDoc.alg ?? null,
    crv: jwkDoc.crv ?? null,
    createdAt: jwkDoc.createdAt ?? null,
    expiresAt: jwkDoc.expiresAt ?? null,
    hasVersionedEnvelope,
    envelopeVersion,
  };
}
