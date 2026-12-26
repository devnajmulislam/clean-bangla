import type { Metadata } from "next";
import { OperatorDetailsClient } from "@/components/admin/OperatorDetailsClient";

export const metadata: Metadata = {
  title: "Operator Details",
};

export default async function AdminOperatorDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OperatorDetailsClient operatorId={id} />;
}
