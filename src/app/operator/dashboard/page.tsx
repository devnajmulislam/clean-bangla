import type { Metadata } from "next";
import { OperatorDashboardClient } from "@/components/operator/OperatorDashboardClient";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Operator Dashboard",
};

export default async function OperatorDashboardPage() {
  const session = await getServerSession();
  return (
    <OperatorDashboardClient
      operatorName={session?.user?.name ?? "Operator"}
    />
  );
}
