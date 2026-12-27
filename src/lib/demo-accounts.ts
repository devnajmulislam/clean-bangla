export type DemoRoleKey = "ADMIN" | "OPERATOR" | "CUSTOMER";

export interface DemoRoleCardMeta {
  role: DemoRoleKey;
  title: string;
  description: string;
  available: boolean;
}

export interface DemoRoleCredentials {
  role: DemoRoleKey;
  email: string;
  password: string;
}

interface DemoRoleEnvSpec {
  role: DemoRoleKey;
  title: string;
  description: string;
  emailEnvKey: string;
  passwordEnvKey: string;
}

const DEMO_ROLE_SPECS: readonly DemoRoleEnvSpec[] = [
  {
    role: "ADMIN",
    title: "Admin",
    description: "Platform & demo request oversight",
    emailEnvKey: "DEMO_ADMIN_EMAIL",
    passwordEnvKey: "DEMO_ADMIN_PASSWORD",
  },
  {
    role: "OPERATOR",
    title: "Operator",
    description: "Pickup scheduling & recycling",
    emailEnvKey: "DEMO_OPERATOR_EMAIL",
    passwordEnvKey: "DEMO_OPERATOR_PASSWORD",
  },
  {
    role: "CUSTOMER",
    title: "Customer",
    description: "Pickup requests & payment tracking",
    emailEnvKey: "DEMO_CUSTOMER_EMAIL",
    passwordEnvKey: "DEMO_CUSTOMER_PASSWORD",
  },
];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getExcludedEmails(envMap: NodeJS.ProcessEnv): Set<string> {
  const excluded = new Set<string>();
  const candidates = [
    envMap.EXCLUDED_PERSONAL_ADMIN_EMAIL,
    envMap.ADMIN_EMAIL,
  ];
  for (const raw of candidates) {
    const normalized = raw?.trim().toLowerCase();
    if (normalized) {
      excluded.add(normalized);
    }
  }
  return excluded;
}

export function isDemoLoginEnabled(
  envMap: NodeJS.ProcessEnv = process.env,
): boolean {
  return envMap.DEMO_LOGIN_ENABLED?.trim().toLowerCase() === "true";
}

/**
 * Resolves a single role's dedicated demo credentials strictly from server-side
 * environment variables. Never falls back to hardcoded passwords or personal accounts.
 */
export function resolveDemoRoleCredentials(
  role: DemoRoleKey,
  envMap: NodeJS.ProcessEnv = process.env,
): DemoRoleCredentials | null {
  if (!isDemoLoginEnabled(envMap)) {
    return null;
  }

  const spec = DEMO_ROLE_SPECS.find((item) => item.role === role);
  if (!spec) {
    return null;
  }

  const email = envMap[spec.emailEnvKey]?.trim();
  const password = envMap[spec.passwordEnvKey];

  if (!email || !isValidEmail(email) || !password || !password.trim()) {
    return null;
  }

  const excludedEmails = getExcludedEmails(envMap);
  if (excludedEmails.has(email.toLowerCase())) {
    return null;
  }

  return {
    role: spec.role,
    email,
    password,
  };
}

/**
 * Returns public availability metadata for the three login role cards.
 * Never includes emails or passwords.
 */
export function getDemoRoleCatalog(
  envMap: NodeJS.ProcessEnv = process.env,
): DemoRoleCardMeta[] {
  return DEMO_ROLE_SPECS.map((spec) => ({
    role: spec.role,
    title: spec.title,
    description: spec.description,
    available: resolveDemoRoleCredentials(spec.role, envMap) !== null,
  }));
}
