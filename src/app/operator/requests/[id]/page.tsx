import type { Metadata } from "next";
import { OperatorRequestDetailsClient } from "@/components/operator/OperatorRequestDetailsClient";

export const metadata: Metadata = {
  title: "Assigned Request Details",
};

export default async function OperatorRequestDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OperatorRequestDetailsClient requestId={id} />;
}
