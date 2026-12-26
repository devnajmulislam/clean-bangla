import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CustomerProfileForm } from "@/components/profile/CustomerProfileForm";

export const metadata: Metadata = {
  title: "Operator Profile",
};

export default function OperatorProfilePage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div>
        <Link
          href="/operator/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Operator Dashboard
        </Link>
      </div>
      <CustomerProfileForm
        title="Operator Profile"
        description="Update your name, phone number, and profile photo. Email, role, and account status are read-only."
      />
    </div>
  );
}
