"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Loader2,
  PlusCircle,
  Scale,
} from "lucide-react";
import { StatusBarChart } from "@/components/analytics/AnalyticsCharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getMyAnalytics,
  listMyRequests,
} from "@/services/collectionRequest.service";
import { listMyNotifications } from "@/services/notification.service";
import type {
  CollectionRequest,
  CustomerAnalytics,
} from "@/types/collectionRequest";
import type { NotificationItem } from "@/types/notification";

interface CustomerDashboardClientProps {
  customerName: string;
}

export function CustomerDashboardClient({
  customerName,
}: CustomerDashboardClientProps) {
  const [analytics, setAnalytics] = useState<CustomerAnalytics | null>(null);
  const [recentRequests, setRecentRequests] = useState<CollectionRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [analyticsRes, reqRes, notifRes] = await Promise.all([
          getMyAnalytics(),
          listMyRequests({
            page: 1,
            limit: 5,
            sortBy: "createdAt",
            sortOrder: "desc",
          }),
          listMyNotifications(1, 5).catch(() => ({ data: [] as NotificationItem[] })),
        ]);
        if (!active) return;
        setAnalytics(analyticsRes);
        setRecentRequests(reqRes.data);
        setNotifications(notifRes.data);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load dashboard.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Customer Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back, {customerName}. Track your waste pickup requests,
            payments, and recycling progress.
          </p>
        </div>
        <Link href="/dashboard/request-pickup">
          <Button className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700">
            <PlusCircle className="h-4 w-4" />
            Request Pickup
          </Button>
        </Link>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Requests
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? "—" : (analytics?.totalRequests ?? 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Payment
            </CardTitle>
            <CreditCard className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? "—" : (analytics?.pendingPaymentCount ?? 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completed
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? "—" : (analytics?.completedRequests ?? 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Collected Weight
            </CardTitle>
            <Scale className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading
                ? "—"
                : `${(analytics?.totalCollectedWeight ?? 0).toFixed(2)} kg`}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Breakdown & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        {analytics && (
          <StatusBarChart
            title="Your Requests by Status"
            description="Status overview of your submitted pickups"
            data={analytics.requestsByStatus}
          />
        )}

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-emerald-600" />
              Recent Notifications
            </CardTitle>
            <CardDescription>
              Updates on approvals, pickups, and payments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading notifications...
              </div>
            ) : notifications.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                No notifications yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-3 text-sm ${
                      n.isRead ? "bg-white" : "border-emerald-200 bg-emerald-50/50"
                    }`}
                  >
                    <p className="font-medium text-slate-900">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {n.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Pickup Requests</CardTitle>
            <CardDescription>
              Your most recently submitted waste collection requests.
            </CardDescription>
          </div>
          <Link href="/dashboard/requests">
            <Button variant="ghost" size="sm" className="gap-1">
              View All
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading recent requests...
            </div>
          ) : recentRequests.length === 0 ? (
            <div className="space-y-3 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                You have not submitted any pickup requests yet.
              </p>
              <Link href="/dashboard/request-pickup">
                <Button
                  size="sm"
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Schedule Your First Pickup
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">
                        {req.requestNumber}
                      </span>
                      <Badge variant="secondary">{req.requestStatus}</Badge>
                      <Badge variant="outline">{req.paymentStatus}</Badge>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      Preferred pickup:{" "}
                      {new Date(req.preferredPickupDate).toLocaleDateString()} (
                      {req.preferredPickupTime})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      ৳{(req.finalTotalFee ?? req.estimatedTotalFee).toFixed(2)}
                    </span>
                    <Link href={`/dashboard/requests/${req.id}`}>
                      <Button variant="outline" size="sm">
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
