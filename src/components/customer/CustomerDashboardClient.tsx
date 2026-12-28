"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Leaf,
  Loader2,
  PlusCircle,
  RefreshCw,
  Scale,
  Wallet,
} from "lucide-react";
import { StatusBarChart } from "@/components/analytics/AnalyticsCharts";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  buildCustomerDashboardMetrics,
  createCustomerDashboardController,
  getPaymentStatusPresentation,
  getRequestStatusPresentation,
  type CustomerDashboardCardItem,
} from "@/lib/customer-dashboard";
import { resolveCustomerRequestRowPricing } from "@/lib/customer-requests-list";
import { cn } from "@/lib/utils";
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

interface CardVisualStyle {
  iconWrapClass: string;
  accentBorderClass: string;
  valueClass?: string;
}

const CARD_VISUAL_STYLES: Record<
  CustomerDashboardCardItem["id"],
  CardVisualStyle
> = {
  pendingRequests: {
    iconWrapClass:
      "bg-amber-500/12 text-amber-600 dark:bg-amber-400/15 dark:text-amber-400",
    accentBorderClass: "hover:border-amber-500/40 dark:hover:border-amber-400/40",
  },
  scheduledPickups: {
    iconWrapClass:
      "bg-blue-500/12 text-blue-600 dark:bg-blue-400/15 dark:text-blue-400",
    accentBorderClass: "hover:border-blue-500/40 dark:hover:border-blue-400/40",
  },
  pendingPayment: {
    iconWrapClass:
      "bg-orange-500/12 text-orange-600 dark:bg-orange-400/15 dark:text-orange-400",
    accentBorderClass:
      "hover:border-orange-500/40 dark:hover:border-orange-400/40",
  },
  completed: {
    iconWrapClass:
      "bg-[#016300]/12 text-[#016300] dark:bg-[#49C843]/15 dark:text-[#72DF60]",
    accentBorderClass:
      "hover:border-[#016300]/45 dark:hover:border-[#49C843]/45",
  },
  totalRequests: {
    iconWrapClass:
      "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/15 dark:text-emerald-400",
    accentBorderClass:
      "hover:border-emerald-500/40 dark:hover:border-emerald-400/40",
  },
  totalAmountPaid: {
    iconWrapClass:
      "bg-[#016300]/12 text-[#016300] dark:bg-[#49C843]/15 dark:text-[#72DF60]",
    accentBorderClass:
      "hover:border-[#016300]/45 dark:hover:border-[#49C843]/45",
    valueClass: "text-[#016300] dark:text-[#72DF60]",
  },
  collectedWeight: {
    iconWrapClass:
      "bg-teal-500/12 text-teal-600 dark:bg-teal-400/15 dark:text-teal-400",
    accentBorderClass: "hover:border-teal-500/40 dark:hover:border-teal-400/40",
  },
};

function getCardIcon(id: CustomerDashboardCardItem["id"]) {
  switch (id) {
    case "pendingRequests":
      return <Clock className="h-4 w-4" />;
    case "scheduledPickups":
      return <CalendarClock className="h-4 w-4" />;
    case "pendingPayment":
      return <CreditCard className="h-4 w-4" />;
    case "completed":
      return <CheckCircle2 className="h-4 w-4" />;
    case "totalRequests":
      return <ClipboardList className="h-4 w-4" />;
    case "totalAmountPaid":
      return <Wallet className="h-4 w-4" />;
    case "collectedWeight":
      return <Scale className="h-4 w-4" />;
  }
}

export function CustomerDashboardClient({
  customerName,
}: CustomerDashboardClientProps) {
  const [analytics, setAnalytics] = useState<CustomerAnalytics | null>(null);
  const [recentRequests, setRecentRequests] = useState<CollectionRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recentRequestsError, setRecentRequestsError] = useState<string | null>(
    null,
  );
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(true);
  const [notificationsError, setNotificationsError] = useState<string | null>(
    null,
  );

  const controllerRef = useRef<ReturnType<
    typeof createCustomerDashboardController
  > | null>(null);

  useEffect(() => {
    const controller = createCustomerDashboardController(
      {
        fetchAnalytics: getMyAnalytics,
        fetchRecentRequests: () =>
          listMyRequests({
            page: 1,
            limit: 5,
            sortBy: "createdAt",
            sortOrder: "desc",
          }),
        fetchNotifications: () => listMyNotifications(1, 5),
      },
      {
        onLoadingChange: setIsLoading,
        onErrorChange: setErrorMessage,
        onAnalyticsChange: setAnalytics,
        onRecentRequestsChange: setRecentRequests,
        onRecentRequestsErrorChange: setRecentRequestsError,
        onNotificationsChange: setNotifications,
        onNotificationsLoadingChange: setIsLoadingNotifications,
        onNotificationsErrorChange: setNotificationsError,
      },
    );
    controllerRef.current = controller;
    void controller.loadAll();

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const { primaryCards, summaryCards } = buildCustomerDashboardMetrics(
    analytics,
    isLoading,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header Banner */}
      <section className="rounded-xl border border-border/80 bg-gradient-to-r from-[#016300]/10 via-card to-card p-5 shadow-2xs dark:from-[#49C843]/14 dark:via-card dark:to-card sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#016300]/25 bg-[#016300]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#016300] dark:border-[#49C843]/30 dark:bg-[#49C843]/15 dark:text-[#72DF60]">
              <Leaf className="h-3 w-3 shrink-0" />
              <span>Eco Recycling Overview</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Customer Dashboard
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Welcome back,{" "}
              <span className="font-medium text-foreground">
                {customerName}
              </span>
              . Track your waste pickup requests, payments, and recycling
              progress.
            </p>
          </div>
          <Link
            href="/dashboard/request-pickup"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full shrink-0 gap-2 bg-[#016300] px-4 text-white shadow-xs hover:bg-[#014d00] dark:bg-[#49C843] dark:text-slate-950 dark:hover:bg-[#72DF60] sm:w-auto",
            )}
          >
            <PlusCircle className="h-4 w-4" />
            <span>Request Pickup</span>
          </Link>
        </div>
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 break-words">{errorMessage}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading}
            onClick={() => {
              void controllerRef.current?.loadAll();
            }}
            className="w-fit shrink-0 gap-1.5 border-destructive/40 bg-background text-foreground hover:bg-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </Button>
        </div>
      )}

      {/* Primary Workflow Cards */}
      <div className="grid grid-cols-1 gap-4 min-[460px]:grid-cols-2 lg:grid-cols-4">
        {primaryCards.map((card) => {
          const style = CARD_VISUAL_STYLES[card.id];
          return (
            <Card
              key={card.id}
              className={cn(
                "min-w-0 transition-all duration-150 hover:shadow-sm",
                style.accentBorderClass,
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {card.label}
                </CardTitle>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    style.iconWrapClass,
                  )}
                >
                  {getCardIcon(card.id)}
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <div
                  className={cn(
                    "text-2xl font-bold tabular-nums tracking-tight",
                    card.isUnavailable
                      ? "text-sm font-medium text-muted-foreground"
                      : style.valueClass,
                  )}
                >
                  {card.value}
                </div>
                {card.helperText && (
                  <p className="text-xs leading-snug text-muted-foreground">
                    {card.helperText}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Summary Totals Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => {
          const style = CARD_VISUAL_STYLES[card.id];
          return (
            <Card
              key={card.id}
              className={cn(
                "min-w-0 transition-all duration-150 hover:shadow-sm",
                style.accentBorderClass,
              )}
            >
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="truncate text-sm font-medium text-muted-foreground">
                  {card.label}
                </CardTitle>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    style.iconWrapClass,
                  )}
                >
                  {getCardIcon(card.id)}
                </span>
              </CardHeader>
              <CardContent>
                <div
                  className={cn(
                    "text-2xl font-bold tabular-nums tracking-tight",
                    card.isUnavailable
                      ? "text-sm font-medium text-muted-foreground"
                      : style.valueClass,
                  )}
                >
                  {card.value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Status Breakdown & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {analytics ? (
          <StatusBarChart
            title="Your Requests by Status"
            description="Status overview of your submitted pickups"
            data={analytics.requestsByStatus}
          />
        ) : (
          <Card className="min-w-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Your Requests by Status</CardTitle>
              <CardDescription>
                Status overview of your submitted pickups
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading status breakdown...
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Status breakdown is currently unavailable.
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#016300]/12 text-[#016300] dark:bg-[#49C843]/15 dark:text-[#72DF60]">
                <Bell className="h-4 w-4" />
              </span>
              <span>Recent Notifications</span>
            </CardTitle>
            <CardDescription>
              Updates on approvals, pickups, and payments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingNotifications ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading notifications...
              </div>
            ) : notificationsError ? (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="min-w-0 break-words">
                    {notificationsError}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoadingNotifications}
                  onClick={() => {
                    void controllerRef.current?.retryNotifications();
                  }}
                  className="w-fit shrink-0 gap-1.5 border-destructive/40 bg-background text-foreground hover:bg-muted"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No notifications yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={cn(
                      "rounded-lg border p-3 text-sm transition-colors",
                      n.isRead
                        ? "border-border bg-background/80"
                        : "border-[#016300]/30 bg-[#016300]/6 dark:border-[#49C843]/30 dark:bg-[#49C843]/10",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-medium text-foreground">
                        {n.title}
                      </p>
                      {!n.isRead && (
                        <Badge className="shrink-0 bg-[#016300] text-[10px] text-white hover:bg-[#016300] dark:bg-[#49C843] dark:text-slate-950">
                          New
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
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
      <Card className="min-w-0">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle>Recent Pickup Requests</CardTitle>
            <CardDescription>
              Your most recently submitted waste collection requests.
            </CardDescription>
          </div>
          <Link
            href="/dashboard/requests"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "w-fit shrink-0 gap-1",
            )}
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading recent requests...
            </div>
          ) : recentRequestsError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">
                  {recentRequestsError}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  void controllerRef.current?.loadAll();
                }}
                className="w-fit shrink-0 gap-1.5 border-destructive/40 bg-background text-foreground hover:bg-muted"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Try Again
              </Button>
            </div>
          ) : recentRequests.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-dashed border-border py-10 text-center">
              <p className="text-sm text-muted-foreground">
                You have not submitted any pickup requests yet.
              </p>
              <Link
                href="/dashboard/request-pickup"
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "bg-[#016300] text-white hover:bg-[#014d00] dark:bg-[#49C843] dark:text-slate-950 dark:hover:bg-[#72DF60]",
                )}
              >
                Schedule Your First Pickup
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentRequests.map((req) => {
                const pricing = resolveCustomerRequestRowPricing(req);
                const reqStatus = getRequestStatusPresentation(
                  req.requestStatus,
                );
                const payStatus = getPaymentStatusPresentation(
                  req.paymentStatus,
                );

                return (
                  <div
                    key={req.id}
                    className="-mx-2 flex flex-col justify-between gap-3 rounded-lg px-2 py-3.5 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:px-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-foreground">
                          {req.requestNumber}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1.5 font-medium",
                            reqStatus.badgeClass,
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              reqStatus.dotClass,
                            )}
                          />
                          {reqStatus.label}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1.5 font-medium",
                            payStatus.badgeClass,
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              payStatus.dotClass,
                            )}
                          />
                          {payStatus.label}
                        </Badge>
                      </div>
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Preferred pickup:{" "}
                          {new Date(
                            req.preferredPickupDate,
                          ).toLocaleDateString()}{" "}
                          ({req.preferredPickupTime})
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <span className="block text-sm font-semibold tabular-nums text-[#016300] dark:text-[#72DF60]">
                          {pricing.feeText}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {pricing.feeLabel} · {pricing.weightText}
                        </span>
                      </div>
                      <Link
                        href={`/dashboard/requests/${req.id}`}
                        className={buttonVariants({
                          variant: "outline",
                          size: "sm",
                        })}
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
