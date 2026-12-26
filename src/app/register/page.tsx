import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getDashboardPathByRole } from "@/lib/roles";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Register",
};

export default async function RegisterPage() {
  const session = await getServerSession();
  if (session?.user) {
    const role = (session.user as Record<string, unknown>).role;
    redirect(getDashboardPathByRole(typeof role === "string" ? role : null));
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-background px-4 py-12">
      <RegisterForm />
    </main>
  );
}
