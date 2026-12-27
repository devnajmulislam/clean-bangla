import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as unknown as {
  mongoClient?: MongoClient;
};

function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    return uri;
  }

  // Allow Next.js static build analysis to proceed when env vars are not injected at build time.
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return "mongodb://127.0.0.1:27017/clean-bangla";
  }

  throw new Error("Missing required environment variable: MONGODB_URI");
}

export const mongoClient: MongoClient =
  globalForMongo.mongoClient ?? new MongoClient(getMongoUri());

// Cache MongoClient across warm invocations in both development and production serverless runtimes.
if (process.env.NEXT_PHASE !== "phase-production-build") {
  globalForMongo.mongoClient = mongoClient;
}

export const mongoDb: Db = mongoClient.db();
