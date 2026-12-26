import type { Metadata } from "next";
import { CreateOperatorForm } from "@/components/admin/CreateOperatorForm";

export const metadata: Metadata = {
  title: "Create Operator",
};

export default function AdminCreateOperatorPage() {
  return <CreateOperatorForm />;
}
