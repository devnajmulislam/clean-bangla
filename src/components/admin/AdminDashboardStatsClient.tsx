"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Recycle,
  RefreshCw,
  Scale,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import {
  AreaWiseStatsChart,
  MonthlyTrendChart,
  RecyclingCenterPerformanceChart,
  RecyclingSplitChart,
  StatusBarChart,
  WasteByCategoryChart,
} from "@/components/analytics/AnalyticsCharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAdminAnalytics } from "@/services/adminRequest.service";
import type { AdminAnalytics } from "@/types/adminRequest";

export function AdminDashboardStatsClient() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedRange, setAppliedRange] = useState<{
    startDate?: string;
    endDate?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    getAdminAnalytics(appliedRange)
      .then((data) => {
        if (!active) return;
        setAnalytics(data);
        setErrorMessage(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to load platform analytics.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedRange, refreshTick]);

  const handleApplyFilter = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setIsLoading(false);
      setErrorMessage("From Date cannot be later than To Date.");
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setAppliedRange({
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    });
  };

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
    setIsLoading(true);
    setErrorMessage(null);
    setAppliedRange({});
  };

  const summary = analytics?.summary;

  const metricCards = [
    {
      label: "Total Requests",
      value: summary ? String(summary.totalRequests) : "—",
      icon: ClipboardList,
    },
    {
      label: "Completed Requests",
      value: summary ? String(summary.completedRequests) : "—",
      icon: CheckCircle2,
    },
    {
      label: "Total Customers",
      value: summary ? String(summary.totalCustomers) : "—",
      icon: Users,
    },
    {
      label: "Active Operators",
      value: summary ? String(summary.activeOperators) : "—",
      icon: UserCheck,
    },
    {
      label: "Verified Revenue",
      value: summary
        ? `BDT ${summary.totalVerifiedRevenue.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
        : "—",
      icon: Banknote,
    },
    {
      label: "Collected Weight",
      value: summary ? `${summary.totalCollectedWeight.toFixed(2)} kg` : "—",
      icon: Scale,
    },
    {
      label: "Recyclable Weight",
      value: summary ? `${summary.totalRecyclableWeight.toFixed(2)} kg` : "—",
      icon: Recycle,
    },
    {
      label: "Non-Recyclable Weight",
      value: summary
        ? `${summary.totalNonRecyclableWeight.toFixed(2)} kg`
        : "—",
      icon: Trash2,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <form
        onSubmit={handleApplyFilter}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4"
      >
        <div className="space-y-1">
          <label
            htmlFor="admin-start-date"
            className="block text-xs font-medium text-muted-foreground"
          >
            From Date
          </label>
          <input
            id="admin-start-date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground dark:bg-input/30 dark:[color-scheme:dark]"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="admin-end-date"
            className="block text-xs font-medium text-muted-foreground"
          >
            To Date
          </label>
          <input
            id="admin-end-date"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-1.5 text-sm text-foreground dark:bg-input/30 dark:[color-scheme:dark]"
          />
        </div>
        <Button type="submit" size="sm" variant="default">
          Apply Filter
        </Button>
        {(appliedRange.startDate || appliedRange.endDate) && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleClearFilter}
          >
            Clear
          </Button>
        )}
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={triggerReload}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Summary Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((item) => {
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
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  ) : (
                    item.value
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Analytics Charts */}
      {analytics && (
        <div className="grid gap-6 lg:grid-cols-2">
          <StatusBarChart
            title="Collection Requests by Status"
            description="Current breakdown across all request stages"
            data={analytics.requestsByStatus}
          />

          <RecyclingSplitChart
            recyclableWeight={analytics.recyclingBreakdown.recyclableWeight}
            nonRecyclableWeight={
              analytics.recyclingBreakdown.nonRecyclableWeight
            }
          />

          <MonthlyTrendChart
            title="Monthly Collection Request Trends"
            description="Number of pickup requests created per month"
            data={analytics.monthlyRequestTrends.map((m) => ({
              label: m.month,
              value: m.count,
            }))}
            barColorClass="bg-emerald-600"
          />

          <MonthlyTrendChart
            title="Monthly Verified Revenue Trends"
            description="Verified SSLCOMMERZ payments (BDT) per month"
            data={analytics.monthlyRevenueTrends.map((m) => ({
              label: m.month,
              value: m.revenue,
              formattedValue: `৳${m.revenue.toFixed(0)}`,
            }))}
            barColorClass="bg-teal-600"
            emptyMessage="No verified payments recorded for the selected range."
          />

          <WasteByCategoryChart data={analytics.wasteByCategory} />

          <AreaWiseStatsChart data={analytics.areaWiseStats} />

          <RecyclingCenterPerformanceChart
            data={analytics.recyclingCenterPerformance}
          />
        </div>
      )}
    </div>
  );
}
