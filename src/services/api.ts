const DEFAULT_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

/**
 * Trims surrounding whitespace and strips trailing slashes so paths always join cleanly.
 */
export function normalizeApiBaseUrl(rawUrl = DEFAULT_API_BASE_URL): string {
  return rawUrl.trim().replace(/\/+$/, "");
}

/**
 * Builds a normalized full backend API URL from a relative endpoint path.
 */
export function buildApiUrl(path: string, rawBaseUrl?: string): string {
  const baseUrl = normalizeApiBaseUrl(rawBaseUrl);
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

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

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Unable to reach the CleanBangla API server. Please check your connection and try again.",
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message ?? `Request failed (${response.status})`);
  }

  return payload as T;
}

/**
 * Sends an authenticated multipart image upload request to the Express backend.
 */
export async function apiUpload<T>(
  path: string,
  file: File,
  options: {
    method?: "POST" | "PATCH";
    fallbackMessage?: string;
    rawBaseUrl?: string;
  } = {},
): Promise<T> {
  const token = await getAuthToken();
  const formData = new FormData();
  formData.append("image", file);

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path, options.rawBaseUrl), {
      method: options.method ?? "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
  } catch {
    throw new Error(
      "Unable to upload image to the CleanBangla server. Please check your connection and try again.",
    );
  }

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string;
    data?: T;
  };

  if (!response.ok || !payload.data) {
    throw new Error(
      payload.message ?? options.fallbackMessage ?? "Failed to upload image",
    );
  }

  return payload.data;
}
