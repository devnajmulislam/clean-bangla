import { headers } from "next/headers";
import { auth, type Session } from "@/lib/auth";

/**
 * Retrieves the verified server-side Better Auth session for the current request.
 * Always use this (not cookie presence alone) for server-side authorization.
 */
export async function getServerSession(): Promise<Session | null> {
  return auth.api.getSession({
    headers: await headers(),
  });
}
