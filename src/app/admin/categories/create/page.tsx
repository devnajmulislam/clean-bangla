import type { Metadata } from "next";
import { CreateCategoryForm } from "@/components/admin/CreateCategoryForm";

export const metadata: Metadata = {
  title: "Create Waste Category",
};

export default function AdminCreateCategoryPage() {
  return <CreateCategoryForm />;
}
