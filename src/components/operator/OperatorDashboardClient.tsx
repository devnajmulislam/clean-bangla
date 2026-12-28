"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  Package,
  PackageCheck,
  Recycle,
  RefreshCw,
  Scale,
  Trash2,
  Truck,
} from "lucide-react";
import {
  RecyclingSplitChart,
  StatusBarChart,
  WasteByCategoryChart,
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
  buildOperatorStatCards,
  createOperatorDashboardController,
} from "@/lib/operator-dashboard";
import {
  getOperatorDashboardStats,
  listOperatorRequests,
} from "@/services/operatorRequest.service";
import type {
  OperatorCollectionRequest,
  OperatorDashboardStats,
} from "@/types/operatorRequest";

const fetchRecentRequests = () => listOperatorRequests({ page: 1, limit: 5 });

const CARD_ICONS: Record<string, typeof ClipboardList> = {
  "Total Assigned": ClipboardList,
  "Pending (Approved)": Clock,
  "Scheduled Pickups": Truck,
  "Collected Requests": Package,
  "Awaiting Payment": CreditCard,
  "Paid (To Process)": PackageCheck,
  Completed: CheckCircle2,
  "Collected Weight": Scale,
  "Recyclable Weight": Recycle,
  "Non-Recyclable": Trash2,
};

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
  const controllerRef = useRef<ReturnType<
    typeof createOperatorDashboardController
  > | null>(null);

  useEffect(() => {
    const controller = createOperatorDashboardController(
      getOperatorDashboardStats,
      fetchRecentRequests,
      {
        onLoadingChange: setIsLoading,
        onErrorChange: setErrorMessage,
        onDataLoaded: (statsData, loadedRequests) => {
          setStats(statsData);
          setRecentRequests(loadedRequests);
        },
      },
    );
    controllerRef.current = controller;
    void controller.load();

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const handleRetry = useCallback(() => {
    void controllerRef.current?.load();
  }, []);

  const statCards = buildOperatorStatCards(stats, isLoading);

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
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRetry}
            disabled={isLoading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Real Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((item) => {
          const Icon = CARD_ICONS[item.label] ?? ClipboardList;
          return (
            <Card key={item.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-brand" />
              </CardHeader>
              <CardContent className="space-y-2">
                <div
                  className={
                    item.isUnavailable || (isLoading && !stats)
                      ? "text-base font-medium text-muted-foreground"
                      : "text-2xl font-bold"
                  }
                >
                  {item.value}
                </div>
                {item.href && (
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline"
                  >
                    {item.linkLabel}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      {stats ? (
        <div className="space-y-6">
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
          <WasteByCategoryChart
            title="Waste Category Distribution"
            description={`Collected, recyclable, and non-recyclable weight per category (Total collected: ${stats.totalCollectedWeight.toFixed(2)} kg)`}
            data={stats.wasteCategoryDistribution ?? []}
          />
        </div>
      ) : isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-border bg-card py-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading dashboard charts and statistics...
        </div>
      ) : null}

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
          ) : errorMessage && recentRequests.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Unable to load recent requests. Use Retry above to try again.
            </p>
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
                    <span className="text-sm font-semibold text-brand">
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
