import type { Metadata } from "next";
import { CategoriesListClient } from "@/components/admin/CategoriesListClient";

export const metadata: Metadata = {
  title: "Waste Categories",
};

export default function AdminCategoriesPage() {
  return <CategoriesListClient />;
}
