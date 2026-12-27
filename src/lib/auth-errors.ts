export interface AuthClientErrorShape {
  status?: number;
  message?: string | null;
}

export const AUTH_SERVICE_UNAVAILABLE_MESSAGE =
  "Authentication service is temporarily unavailable. Please try again.";

export const INVALID_CREDENTIALS_FALLBACK_MESSAGE =
  "Invalid email or password.";

/**
 * Maps Better Auth client errors to safe UI messages, ensuring HTTP 5xx
 * server/database failures report temporary unavailability instead of
 * invalid credentials or internal exception details.
 */
export function resolveLoginErrorMessage(
  error: AuthClientErrorShape | null | undefined,
): string {
  if (typeof error?.status === "number" && error.status >= 500) {
    return AUTH_SERVICE_UNAVAILABLE_MESSAGE;
  }

  const trimmed = typeof error?.message === "string" ? error.message.trim() : "";
  if (trimmed) {
    return trimmed;
  }

  return INVALID_CREDENTIALS_FALLBACK_MESSAGE;
}
