import type { Metadata } from "next";
import { CreateAreaForm } from "@/components/admin/CreateAreaForm";

export const metadata: Metadata = {
  title: "Create Service Area",
};

export default function AdminCreateAreaPage() {
  return <CreateAreaForm />;
}
