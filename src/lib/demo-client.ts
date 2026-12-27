import type { DemoRoleCredentials, DemoRoleKey } from "@/lib/demo-accounts";

/**
 * Fetches server-configured demo credentials for the selected role card.
 * Never triggers sign-in; callers only populate login form inputs.
 */
export async function fetchDemoRoleCredentials(
  role: DemoRoleKey,
  fetchFn: typeof fetch = fetch,
): Promise<DemoRoleCredentials> {
  const response = await fetchFn("/api/auth/demo-accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ role }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string;
    data?: DemoRoleCredentials;
  };

  if (!response.ok || !payload.data?.email || !payload.data?.password) {
    throw new Error(
      payload.message ??
        "Demo credentials for this role are currently unavailable.",
    );
  }

  return payload.data;
}
