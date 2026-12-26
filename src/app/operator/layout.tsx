import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { OperatorSidebar } from "@/components/operator/OperatorSidebar";
import { getDashboardPathByRole } from "@/lib/roles";
import { getServerSession } from "@/lib/session";

export default async function OperatorLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login?callbackUrl=/operator/dashboard");
  }

  const role = (session.user as Record<string, unknown>).role;
  const normalizedRole = typeof role === "string" ? role : "CUSTOMER";

  if (normalizedRole !== "OPERATOR") {
    redirect(getDashboardPathByRole(normalizedRole));
  }

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <OperatorSidebar />
      <main className="flex-1 p-6 sm:p-8">{children}</main>
    </div>
  );
}
