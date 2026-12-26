import type { Metadata } from "next";
import { OperatorsListClient } from "@/components/admin/OperatorsListClient";

export const metadata: Metadata = {
  title: "Operators",
};

export default function AdminOperatorsPage() {
  return <OperatorsListClient />;
}
