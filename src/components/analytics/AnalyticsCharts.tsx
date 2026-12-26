"use client";

import { BarChart3, PieChart, TrendingUp } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface StatusBarChartProps {
  title?: string;
  description?: string;
  data: Array<{ status: string; count: number }>;
}

const STATUS_COLORS: Record<string, string> = {
  REQUESTED: "bg-amber-500",
  APPROVED: "bg-blue-500",
  REJECTED: "bg-rose-500",
  SCHEDULED: "bg-indigo-500",
  COLLECTED: "bg-cyan-500",
  AWAITING_PAYMENT: "bg-orange-500",
  PAID: "bg-teal-500",
  COMPLETED: "bg-emerald-600",
  CANCELLED: "bg-slate-400",
};

function formatStatusLabel(status: string): string {
  return status.replace(/_/g, " ");
}

export function StatusBarChart({
  title = "Requests by Status",
  description = "Distribution across workflow stages",
  data,
}: StatusBarChartProps) {
  const nonZeroTotal = data.reduce((sum, item) => sum + item.count, 0);
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <BarChart3 className="h-4 w-4 text-emerald-600" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {nonZeroTotal === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No collection requests recorded yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.map((item) => {
              const pct = Math.round((item.count / maxCount) * 100);
              const colorClass =
                STATUS_COLORS[item.status] ?? "bg-emerald-600";
              return (
                <div key={item.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {formatStatusLabel(item.status)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${colorClass}`}
                      style={{ width: `${item.count === 0 ? 0 : Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface MonthlyTrendChartProps {
  title: string;
  description: string;
  data: Array<{ label: string; value: number; formattedValue?: string }>;
  barColorClass?: string;
  emptyMessage?: string;
}

export function MonthlyTrendChart({
  title,
  description,
  data,
  barColorClass = "bg-emerald-600",
  emptyMessage = "No monthly data available for the selected range.",
}: MonthlyTrendChartProps) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </div>
        ) : (
          <div className="flex h-48 items-end gap-3 overflow-x-auto pt-4 pb-1">
            {data.map((item) => {
              const heightPct = Math.round((item.value / maxVal) * 100);
              return (
                <div
                  key={item.label}
                  className="flex min-w-[52px] flex-1 flex-col items-center gap-1.5"
                >
                  <span className="text-[11px] font-semibold text-slate-700">
                    {item.formattedValue ?? item.value}
                  </span>
                  <div className="flex h-32 w-full items-end justify-center rounded-md bg-slate-50 px-1.5">
                    <div
                      className={`w-full max-w-[32px] rounded-t-md transition-all ${barColorClass}`}
                      style={{
                        height: `${item.value === 0 ? 0 : Math.max(8, heightPct)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface RecyclingSplitChartProps {
  title?: string;
  description?: string;
  recyclableWeight: number;
  nonRecyclableWeight: number;
}

export function RecyclingSplitChart({
  title = "Recycling Distribution",
  description = "Recyclable vs. non-recyclable processed weight (kg)",
  recyclableWeight,
  nonRecyclableWeight,
}: RecyclingSplitChartProps) {
  const total = recyclableWeight + nonRecyclableWeight;
  const recyclablePct =
    total > 0 ? Math.round((recyclableWeight / total) * 100) : 0;
  const nonRecyclablePct = total > 0 ? 100 - recyclablePct : 0;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const recyclableDash = (recyclablePct / 100) * circumference;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <PieChart className="h-4 w-4 text-emerald-600" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No processed recycling weights recorded yet.
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 100 100"
                className="h-28 w-28 -rotate-90"
                aria-label="Recycling breakdown donut chart"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="12"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="12"
                  strokeDasharray={`${recyclableDash} ${circumference}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-sm font-bold text-slate-900">
                  {recyclablePct}%
                </p>
                <p className="text-[10px] text-muted-foreground">Recycled</p>
              </div>
            </div>

            <div className="flex-1 space-y-3 text-sm w-full">
              <div className="flex items-center justify-between rounded-lg bg-emerald-50/70 px-3 py-2">
                <span className="flex items-center gap-2 font-medium text-emerald-900">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                  Recyclable
                </span>
                <span className="font-semibold text-emerald-900">
                  {recyclableWeight.toFixed(2)} kg ({recyclablePct}%)
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-100 px-3 py-2">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
                  Non-Recyclable
                </span>
                <span className="font-semibold text-slate-900">
                  {nonRecyclableWeight.toFixed(2)} kg ({nonRecyclablePct}%)
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
