import { NextResponse } from "next/server";
import {
  getDemoRoleCatalog,
  isDemoLoginEnabled,
  resolveDemoRoleCredentials,
  type DemoRoleKey,
} from "@/lib/demo-accounts";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = new Set<DemoRoleKey>(["ADMIN", "OPERATOR", "CUSTOMER"]);

export async function GET() {
  return NextResponse.json(
    {
      success: true,
      enabled: isDemoLoginEnabled(),
      roles: getDemoRoleCatalog(),
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON request body." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawRole =
    body && typeof body === "object"
      ? (body as { role?: unknown }).role
      : undefined;
  const role =
    typeof rawRole === "string" ? (rawRole.trim().toUpperCase() as DemoRoleKey) : null;

  if (!role || !ALLOWED_ROLES.has(role)) {
    return NextResponse.json(
      {
        success: false,
        message: "Role must be ADMIN, OPERATOR, or CUSTOMER.",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const credentials = resolveDemoRoleCredentials(role);
  if (!credentials) {
    return NextResponse.json(
      {
        success: false,
        message:
          "Demo credentials for this role are not enabled or configured on the server.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: credentials,
    },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
