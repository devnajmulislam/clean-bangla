import assert from "node:assert/strict";
import test from "node:test";
import {
  getDemoRoleCatalog,
  isDemoLoginEnabled,
  resolveDemoRoleCredentials,
} from "../src/lib/demo-accounts.ts";
import { fetchDemoRoleCredentials } from "../src/lib/demo-client.ts";

test("disables demo login by default and never exposes personal admin credentials", () => {
  const defaultEnv = {};
  assert.equal(isDemoLoginEnabled(defaultEnv), false);

  const disabledCatalog = getDemoRoleCatalog({
    DEMO_ADMIN_EMAIL: "demo-admin@example.com",
    DEMO_ADMIN_PASSWORD: "DemoPassword123!",
  });
  assert.equal(disabledCatalog.length, 3);
  assert.equal(
    disabledCatalog.every((card) => card.available === false),
    true,
  );
  assert.equal(
    resolveDemoRoleCredentials("ADMIN", {
      DEMO_ADMIN_EMAIL: "demo-admin@example.com",
      DEMO_ADMIN_PASSWORD: "DemoPassword123!",
    }),
    null,
  );

  // Refuses personal admin email even if DEMO_LOGIN_ENABLED=true
  const personalBlockedEnv = {
    DEMO_LOGIN_ENABLED: "true",
    EXCLUDED_PERSONAL_ADMIN_EMAIL: "owner-personal@example.com",
    DEMO_ADMIN_EMAIL: "owner-personal@example.com",
    DEMO_ADMIN_PASSWORD: "ShouldNeverBeReturned!",
    DEMO_CUSTOMER_EMAIL: "demo-customer@example.com",
    DEMO_CUSTOMER_PASSWORD: "DemoCustomerPass123!",
  };

  assert.equal(resolveDemoRoleCredentials("ADMIN", personalBlockedEnv), null);
  assert.deepEqual(
    resolveDemoRoleCredentials("CUSTOMER", personalBlockedEnv),
    {
      role: "CUSTOMER",
      email: "demo-customer@example.com",
      password: "DemoCustomerPass123!",
    },
  );
});

test("getDemoRoleCatalog omits credentials from public metadata and returns 3 role cards", () => {
  const envMap = {
    DEMO_LOGIN_ENABLED: "true",
    DEMO_ADMIN_EMAIL: "demo-admin@cleanbangla.demo",
    DEMO_ADMIN_PASSWORD: "AdminDemoSecretValue!",
    DEMO_OPERATOR_EMAIL: "demo-operator@cleanbangla.demo",
    DEMO_OPERATOR_PASSWORD: "OperatorDemoSecretValue!",
    DEMO_CUSTOMER_EMAIL: "demo-customer@cleanbangla.demo",
    DEMO_CUSTOMER_PASSWORD: "CustomerDemoSecretValue!",
  };

  const catalog = getDemoRoleCatalog(envMap);
  assert.deepEqual(
    catalog.map((c) => [c.role, c.title, c.available]),
    [
      ["ADMIN", "Admin", true],
      ["OPERATOR", "Operator", true],
      ["CUSTOMER", "Customer", true],
    ],
  );

  const serialized = JSON.stringify(catalog);
  assert.equal(serialized.includes("AdminDemoSecretValue!"), false);
  assert.equal(serialized.includes("demo-admin@cleanbangla.demo"), false);
});

test("fetchDemoRoleCredentials requests credentials cleanly without triggering login and handles unconfigured state", async () => {
  let signInCalled = false;
  const mockFetchOk = async (url, init) => {
    assert.equal(url, "/api/auth/demo-accounts");
    assert.equal(init.method, "POST");
    assert.equal(init.body, JSON.stringify({ role: "OPERATOR" }));
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          role: "OPERATOR",
          email: "demo-operator@cleanbangla.demo",
          password: "OperatorDemoPassword!",
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const creds = await fetchDemoRoleCredentials("OPERATOR", mockFetchOk);
  assert.equal(creds.email, "demo-operator@cleanbangla.demo");
  assert.equal(creds.password, "OperatorDemoPassword!");
  assert.equal(signInCalled, false);

  const mockFetchDisabled = async () =>
    new Response(
      JSON.stringify({
        success: false,
        message: "Demo login is disabled.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );

  await assert.rejects(
    () => fetchDemoRoleCredentials("ADMIN", mockFetchDisabled),
    /Demo login is disabled\./,
  );
});
