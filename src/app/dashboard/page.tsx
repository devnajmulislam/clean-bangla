import type { Metadata } from "next";
import Link from "next/link";
import { UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Customer Dashboard",
};

export default async function CustomerDashboardPage() {
  const session = await getServerSession();

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Customer Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back, {session?.user?.name ?? "Customer"}.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserCheck className="h-5 w-5 text-emerald-600" />
              Account &amp; Profile
            </CardTitle>
            <CardDescription>
              View and update your personal contact details.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-sm text-muted-foreground">
              Manage your full name and phone number, and check your account
              status.
            </p>
            <Link href="/dashboard/profile">
              <Button className="bg-emerald-600 text-white hover:bg-emerald-700">
                Manage Profile
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
