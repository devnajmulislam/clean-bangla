import type { Metadata } from "next";
import { OperatorRequestsListClient } from "@/components/operator/OperatorRequestsListClient";

export const metadata: Metadata = {
  title: "Assigned Requests",
};

export default function OperatorRequestsPage() {
  return <OperatorRequestsListClient />;
}
