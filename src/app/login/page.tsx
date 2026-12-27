import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getDemoRoleCatalog } from "@/lib/demo-accounts";
import { getDashboardPathByRole } from "@/lib/roles";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Login",
};

export default async function LoginPage() {
  const session = await getServerSession();
  if (session?.user) {
    const role = (session.user as Record<string, unknown>).role;
    redirect(getDashboardPathByRole(typeof role === "string" ? role : null));
  }

  const demoRoles = getDemoRoleCatalog();

  return (
    <main className="flex flex-1 items-center justify-center bg-background px-4 py-12">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading...</div>}>
        <LoginForm demoRoles={demoRoles} />
      </Suspense>
    </main>
  );
}
