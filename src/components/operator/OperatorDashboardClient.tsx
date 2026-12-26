"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Loader2,
  PackageCheck,
  Recycle,
  Scale,
  Trash2,
  Truck,
} from "lucide-react";
import {
  RecyclingSplitChart,
  StatusBarChart,
} from "@/components/analytics/AnalyticsCharts";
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
  getOperatorDashboardStats,
  listOperatorRequests,
} from "@/services/operatorRequest.service";
import type {
  OperatorCollectionRequest,
  OperatorDashboardStats,
} from "@/types/operatorRequest";

interface OperatorDashboardClientProps {
  operatorName: string;
}

export function OperatorDashboardClient({
  operatorName,
}: OperatorDashboardClientProps) {
  const [stats, setStats] = useState<OperatorDashboardStats | null>(null);
  const [recentRequests, setRecentRequests] = useState<
    OperatorCollectionRequest[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [statsData, reqRes] = await Promise.all([
          getOperatorDashboardStats(),
          listOperatorRequests({ page: 1, limit: 5 }),
        ]);
        if (!active) return;
        setStats(statsData);
        setRecentRequests(reqRes.data);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to load operator dashboard.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const statCards = [
    {
      label: "Total Assigned",
      value: stats ? String(stats.totalAssigned) : "0",
      icon: ClipboardList,
    },
    {
      label: "Pending (Approved)",
      value: stats ? String(stats.approved) : "0",
      icon: Clock,
    },
    {
      label: "Scheduled Pickups",
      value: stats ? String(stats.scheduled) : "0",
      icon: Truck,
    },
    {
      label: "Awaiting Payment",
      value: stats ? String(stats.awaitingPayment) : "0",
      icon: CreditCard,
    },
    {
      label: "Paid (To Process)",
      value: stats ? String(stats.paidAwaitingProcessing) : "0",
      icon: PackageCheck,
    },
    {
      label: "Completed",
      value: stats ? String(stats.completed) : "0",
      icon: CheckCircle2,
    },
    {
      label: "Collected Weight",
      value: stats ? `${stats.totalCollectedWeight.toFixed(2)} kg` : "0.00 kg",
      icon: Scale,
    },
    {
      label: "Recyclable Weight",
      value: stats ? `${stats.totalRecyclableWeight.toFixed(2)} kg` : "0.00 kg",
      icon: Recycle,
    },
    {
      label: "Non-Recyclable",
      value: stats
        ? `${stats.totalNonRecyclableWeight.toFixed(2)} kg`
        : "0.00 kg",
      icon: Trash2,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Operator Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome, {operatorName}. View your assigned waste pickups, collected
          weights, and recycling progress.
        </p>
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

      {/* Real Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {isLoading ? "—" : item.value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      {stats && (
        <div className="grid gap-6 lg:grid-cols-2">
          <StatusBarChart
            title="Assigned Requests by Status"
            description="Workflow distribution for your assigned pickups"
            data={stats.requestsByStatus}
          />
          <RecyclingSplitChart
            title="Your Processed Recycling Breakdown"
            description="Recyclable vs. non-recyclable weight from your assigned requests"
            recyclableWeight={stats.totalRecyclableWeight}
            nonRecyclableWeight={stats.totalNonRecyclableWeight}
          />
        </div>
      )}

      {/* Recent Assigned Requests */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Assigned Requests</CardTitle>
            <CardDescription>
              Pickups assigned to you by CleanBangla administrators.
            </CardDescription>
          </div>
          <Link href="/operator/requests">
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
              Loading assigned requests...
            </div>
          ) : recentRequests.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No pickup requests are assigned to you yet.
            </p>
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
                    <p className="text-xs text-muted-foreground">
                      Customer: {req.customer?.name ?? "Customer"} ·{" "}
                      {req.pickupAddress.serviceAreaName}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(req.preferredPickupDate).toLocaleDateString()} (
                      {req.preferredPickupTime})
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                      ৳{(req.finalTotalFee ?? req.estimatedTotalFee).toFixed(2)}
                    </span>
                    <Link href={`/operator/requests/${req.id}`}>
                      <Button variant="outline" size="sm">
                        Open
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
