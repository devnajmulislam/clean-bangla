import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getDashboardPathByRole } from "@/lib/roles";
import { getServerSession } from "@/lib/session";

export default async function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login?callbackUrl=/dashboard");
  }

  const role = (session.user as Record<string, unknown>).role;
  const normalizedRole = typeof role === "string" ? role : "CUSTOMER";

  if (normalizedRole !== "CUSTOMER") {
    redirect(getDashboardPathByRole(normalizedRole));
  }

  return <>{children}</>;
}
