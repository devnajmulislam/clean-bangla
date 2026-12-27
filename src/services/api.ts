const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1"
)
  .trim()
  .replace(/\/+$/, "");

/**
 * Retrieves a short-lived Better Auth JWT from `/api/auth/token`.
 */
export async function getAuthToken(): Promise<string> {
  const response = await fetch("/api/auth/token", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to retrieve authentication token");
  }

  const data = (await response.json()) as { token?: string };
  if (!data.token) {
    throw new Error("Authentication token is missing");
  }

  return data.token;
}

/**
 * Sends an authenticated JSON request to the Express backend using a Bearer JWT.
 */
export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAuthToken();
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message ?? `Request failed (${response.status})`);
  }

  return payload as T;
}
