import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { OperatorSidebar } from "@/components/operator/OperatorSidebar";
import { getDashboardPathByRole } from "@/lib/roles";
import { getServerSessionState } from "@/lib/session";

export default async function OperatorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { session, unavailable } = await getServerSessionState();

  if (unavailable) {
    throw new Error("Authentication service is temporarily unavailable.");
  }

  if (!session?.user) {
    redirect("/login?callbackUrl=/operator/dashboard");
  }

  const role = (session.user as Record<string, unknown>).role;
  const normalizedRole = typeof role === "string" ? role : "CUSTOMER";

  if (normalizedRole !== "OPERATOR") {
    redirect(getDashboardPathByRole(normalizedRole));
  }

  return (
    <div className="flex flex-1 flex-col min-w-0 md:flex-row">
      <OperatorSidebar />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
