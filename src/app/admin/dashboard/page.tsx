import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, UserPlus, Users } from "lucide-react";
import { AdminDashboardStatsClient } from "@/components/admin/AdminDashboardStatsClient";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

export default async function AdminDashboardPage() {
  const session = await getServerSession();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as {session?.user?.name ?? "Administrator"}. Manage
          CleanBangla operators and platform operations.
        </p>
      </div>

      <AdminDashboardStatsClient />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <ClipboardList className="h-5 w-5 text-emerald-600" />
              Collection Requests
            </CardTitle>
            <CardDescription>
              Approve, reject, and assign operators to pickup requests.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/requests"
              className={buttonVariants({ variant: "outline" })}
            >
              Manage Requests
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5 text-emerald-600" />
              Operator Directory
            </CardTitle>
            <CardDescription>
              View, edit, activate, deactivate, or remove collection operators.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/operators"
              className={buttonVariants({ variant: "outline" })}
            >
              Manage Operators
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Onboard New Operator
            </CardTitle>
            <CardDescription>
              Create a new Operator account with a secure temporary password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/operators/create"
              className={buttonVariants({
                className: "bg-emerald-600 text-white hover:bg-emerald-700",
              })}
            >
              Create Operator
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
