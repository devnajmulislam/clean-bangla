import assert from "node:assert/strict";
import test from "node:test";
import { getDashboardPathByRole } from "../src/lib/roles.ts";
import { buildApiUrl, normalizeApiBaseUrl } from "../src/services/api.ts";

test("getDashboardPathByRole maps each platform role cleanly and defaults safely", () => {
  assert.equal(getDashboardPathByRole("ADMIN"), "/admin/dashboard");
  assert.equal(getDashboardPathByRole("OPERATOR"), "/operator/dashboard");
  assert.equal(getDashboardPathByRole("CUSTOMER"), "/dashboard");
  assert.equal(getDashboardPathByRole(null), "/dashboard");
  assert.equal(getDashboardPathByRole(undefined), "/dashboard");
  assert.equal(getDashboardPathByRole("UNKNOWN_ROLE"), "/dashboard");
});

test("buildApiUrl normalizes base URLs and path prefixes consistently across portals", () => {
  assert.equal(
    normalizeApiBaseUrl("  https://clean-bangla-backend.vercel.app/api/v1/// "),
    "https://clean-bangla-backend.vercel.app/api/v1",
  );
  assert.equal(
    buildApiUrl("collection-requests/my-requests", "https://api.example.com/api/v1/"),
    "https://api.example.com/api/v1/collection-requests/my-requests",
  );
  assert.equal(
    buildApiUrl("/admin/collection-requests/analytics", "https://api.example.com/api/v1"),
    "https://api.example.com/api/v1/admin/collection-requests/analytics",
  );
});
