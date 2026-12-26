import type { Metadata } from "next";
import { AreasListClient } from "@/components/admin/AreasListClient";

export const metadata: Metadata = {
  title: "Service Areas",
};

export default function AdminAreasPage() {
  return <AreasListClient />;
}
