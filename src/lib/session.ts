import { cache } from "react";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { auth, type Session } from "@/lib/auth";

export interface ServerSessionState {
  session: Session | null;
  unavailable: boolean;
}

/**
 * Retrieves the verified server-side Better Auth session once per request,
 * distinguishing an unauthenticated visitor from a backend/DB failure.
 */
export const getServerSessionState = cache(
  async (): Promise<ServerSessionState> => {
    const requestHeaders = await headers();
    try {
      const session = await auth.api.getSession({
        headers: requestHeaders,
      });
      return { session, unavailable: false };
    } catch (error) {
      unstable_rethrow(error);
      const message =
        error instanceof Error ? error.message : "Unknown session error";
      console.error("Failed to retrieve server session:", message);
      return { session: null, unavailable: true };
    }
  },
);

/**
 * Retrieves the verified server-side Better Auth session for the current request.
 * Returns null if unauthenticated or if session retrieval is temporarily unavailable
 * (fail-closed — never treats infrastructure errors as authenticated).
 */
export async function getServerSession(): Promise<Session | null> {
  const { session } = await getServerSessionState();
  return session;
}
