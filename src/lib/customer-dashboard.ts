import type {
  CollectionRequest,
  CustomerAnalytics,
} from "@/types/collectionRequest";
import type { NotificationItem } from "@/types/notification";
import type { PaginatedResponse } from "@/types/wasteCategory";

export interface CustomerDashboardCardItem {
  id:
    | "pendingRequests"
    | "scheduledPickups"
    | "pendingPayment"
    | "completed"
    | "totalRequests"
    | "totalAmountPaid"
    | "collectedWeight";
  label: string;
  value: string;
  helperText?: string;
  isUnavailable: boolean;
}

/**
 * Formats a Customer dashboard metric safely so loading or failed fetches
 * never display misleading "0" numbers.
 */
export function formatCustomerMetricValue(
  analytics: CustomerAnalytics | null,
  isLoading: boolean,
  getValue: (loaded: CustomerAnalytics) => string,
): { value: string; isUnavailable: boolean } {
  if (analytics) {
    return { value: getValue(analytics), isUnavailable: false };
  }
  if (isLoading) {
    return { value: "Loading...", isUnavailable: false };
  }
  return { value: "Unavailable", isUnavailable: true };
}

export function buildCustomerDashboardMetrics(
  analytics: CustomerAnalytics | null,
  isLoading: boolean,
): {
  primaryCards: CustomerDashboardCardItem[];
  summaryCards: CustomerDashboardCardItem[];
} {
  const metric = (getValue: (loaded: CustomerAnalytics) => string) =>
    formatCustomerMetricValue(analytics, isLoading, getValue);

  const primaryCards: CustomerDashboardCardItem[] = [
    {
      id: "pendingRequests",
      label: "Pending Requests",
      helperText: "Awaiting approval or scheduling",
      ...metric((a) => String(a.pendingRequests ?? 0)),
    },
    {
      id: "scheduledPickups",
      label: "Scheduled Pickups",
      helperText: "Assigned & scheduled by operator",
      ...metric((a) => String(a.scheduledPickups ?? 0)),
    },
    {
      id: "pendingPayment",
      label: "Pending Payment",
      helperText: "Awaiting payment checkout",
      ...metric((a) => String(a.pendingPaymentCount)),
    },
    {
      id: "completed",
      label: "Completed",
      helperText: "Picked up, paid & recycled",
      ...metric((a) => String(a.completedRequests)),
    },
  ];

  const summaryCards: CustomerDashboardCardItem[] = [
    {
      id: "totalRequests",
      label: "Total Requests",
      ...metric((a) => String(a.totalRequests)),
    },
    {
      id: "totalAmountPaid",
      label: "Total Amount Paid",
      ...metric((a) => `৳${Number(a.totalAmountPaid ?? 0).toFixed(2)}`),
    },
    {
      id: "collectedWeight",
      label: "Collected Weight",
      ...metric((a) => `${Number(a.totalCollectedWeight).toFixed(2)} kg`),
    },
  ];

  return { primaryCards, summaryCards };
}

export interface CustomerDashboardControllerCallbacks {
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
  onAnalyticsChange: (analytics: CustomerAnalytics | null) => void;
  onRecentRequestsChange: (requests: CollectionRequest[]) => void;
  onRecentRequestsErrorChange: (error: string | null) => void;
  onNotificationsChange: (notifications: NotificationItem[]) => void;
  onNotificationsLoadingChange: (loading: boolean) => void;
  onNotificationsErrorChange: (error: string | null) => void;
}

/**
 * Coordinates Customer dashboard data loading across analytics, recent requests,
 * and notifications with explicit error propagation and stale-response protection.
 */
export function createCustomerDashboardController(
  deps: {
    fetchAnalytics: () => Promise<CustomerAnalytics>;
    fetchRecentRequests: () => Promise<PaginatedResponse<CollectionRequest>>;
    fetchNotifications: () => Promise<{ data: NotificationItem[] }>;
  },
  callbacks: CustomerDashboardControllerCallbacks,
) {
  let dashboardSeq = 0;
  let notifSeq = 0;
  let disposed = false;

  const loadAll = async (): Promise<boolean> => {
    if (disposed) return false;
    dashboardSeq += 1;
    notifSeq += 1;
    const currentSeq = dashboardSeq;
    const currentNotifSeq = notifSeq;

    callbacks.onLoadingChange(true);
    callbacks.onNotificationsLoadingChange(true);
    callbacks.onErrorChange(null);
    callbacks.onRecentRequestsErrorChange(null);
    callbacks.onNotificationsErrorChange(null);

    const [analyticsOutcome, requestsOutcome, notificationsOutcome] =
      await Promise.allSettled([
        deps.fetchAnalytics(),
        deps.fetchRecentRequests(),
        deps.fetchNotifications(),
      ]);

    if (disposed || currentSeq !== dashboardSeq) {
      return false;
    }

    const fatalMessages: string[] = [];

    if (analyticsOutcome.status === "fulfilled") {
      callbacks.onAnalyticsChange(analyticsOutcome.value);
    } else {
      callbacks.onAnalyticsChange(null);
      fatalMessages.push(
        analyticsOutcome.reason instanceof Error
          ? analyticsOutcome.reason.message
          : "Failed to load dashboard metrics.",
      );
    }

    if (requestsOutcome.status === "fulfilled") {
      callbacks.onRecentRequestsChange(requestsOutcome.value.data);
      callbacks.onRecentRequestsErrorChange(null);
    } else {
      const msg =
        requestsOutcome.reason instanceof Error
          ? requestsOutcome.reason.message
          : "Failed to load recent requests.";
      callbacks.onRecentRequestsErrorChange(msg);
      if (analyticsOutcome.status === "rejected") {
        fatalMessages.push(msg);
      }
    }

    if (currentNotifSeq === notifSeq) {
      if (notificationsOutcome.status === "fulfilled") {
        callbacks.onNotificationsChange(notificationsOutcome.value.data);
        callbacks.onNotificationsErrorChange(null);
      } else {
        callbacks.onNotificationsChange([]);
        callbacks.onNotificationsErrorChange(
          notificationsOutcome.reason instanceof Error
            ? notificationsOutcome.reason.message
            : "Failed to load notifications.",
        );
      }
      callbacks.onNotificationsLoadingChange(false);
    }

    callbacks.onErrorChange(
      fatalMessages.length > 0 ? fatalMessages[0] : null,
    );
    callbacks.onLoadingChange(false);

    return analyticsOutcome.status === "fulfilled";
  };

  const retryNotifications = async (): Promise<boolean> => {
    if (disposed) return false;
    notifSeq += 1;
    const currentNotifSeq = notifSeq;

    callbacks.onNotificationsLoadingChange(true);
    callbacks.onNotificationsErrorChange(null);

    try {
      const res = await deps.fetchNotifications();
      if (disposed || currentNotifSeq !== notifSeq) return false;
      callbacks.onNotificationsChange(res.data);
      callbacks.onNotificationsErrorChange(null);
      return true;
    } catch (err) {
      if (disposed || currentNotifSeq !== notifSeq) return false;
      callbacks.onNotificationsErrorChange(
        err instanceof Error ? err.message : "Failed to load notifications.",
      );
      return false;
    } finally {
      if (!disposed && currentNotifSeq === notifSeq) {
        callbacks.onNotificationsLoadingChange(false);
      }
    }
  };

  const dispose = () => {
    disposed = true;
    dashboardSeq += 1;
    notifSeq += 1;
  };

  return {
    loadAll,
    retryNotifications,
    dispose,
  };
}

export interface DashboardStatusPresentation {
  label: string;
  badgeClass: string;
  dotClass: string;
}

const REQUEST_STATUS_STYLES: Record<string, DashboardStatusPresentation> = {
  REQUESTED: {
    label: "Pending",
    badgeClass:
      "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/35 dark:bg-amber-400/15 dark:text-amber-300",
    dotClass: "bg-amber-500 dark:bg-amber-400",
  },
  APPROVED: {
    label: "Approved",
    badgeClass:
      "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:border-sky-400/35 dark:bg-sky-400/15 dark:text-sky-300",
    dotClass: "bg-sky-500 dark:bg-sky-400",
  },
  SCHEDULED: {
    label: "Scheduled",
    badgeClass:
      "border-blue-500/35 bg-blue-500/10 text-blue-700 dark:border-blue-400/35 dark:bg-blue-400/15 dark:text-blue-300",
    dotClass: "bg-blue-500 dark:bg-blue-400",
  },
  COLLECTED: {
    label: "Collected",
    badgeClass:
      "border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:border-cyan-400/35 dark:bg-cyan-400/15 dark:text-cyan-300",
    dotClass: "bg-cyan-500 dark:bg-cyan-400",
  },
  AWAITING_PAYMENT: {
    label: "Awaiting Payment",
    badgeClass:
      "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:border-orange-400/35 dark:bg-orange-400/15 dark:text-orange-300",
    dotClass: "bg-orange-500 dark:bg-orange-400",
  },
  PAID: {
    label: "Paid",
    badgeClass:
      "border-teal-500/35 bg-teal-500/10 text-teal-700 dark:border-teal-400/35 dark:bg-teal-400/15 dark:text-teal-300",
    dotClass: "bg-teal-500 dark:bg-teal-400",
  },
  COMPLETED: {
    label: "Completed",
    badgeClass:
      "border-[#016300]/35 bg-[#016300]/10 text-[#016300] dark:border-[#49C843]/40 dark:bg-[#49C843]/15 dark:text-[#72DF60]",
    dotClass: "bg-[#016300] dark:bg-[#49C843]",
  },
  REJECTED: {
    label: "Rejected",
    badgeClass:
      "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300",
    dotClass: "bg-rose-500 dark:bg-rose-400",
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass:
      "border-slate-400/40 bg-slate-500/10 text-slate-700 dark:border-slate-500/40 dark:bg-slate-500/15 dark:text-slate-300",
    dotClass: "bg-slate-400",
  },
};

const PAYMENT_STATUS_STYLES: Record<string, DashboardStatusPresentation> = {
  UNPAID: {
    label: "Unpaid",
    badgeClass:
      "border-border bg-muted/60 text-muted-foreground dark:bg-muted/40",
    dotClass: "bg-muted-foreground",
  },
  PENDING: {
    label: "Payment Pending",
    badgeClass:
      "border-orange-500/35 bg-orange-500/10 text-orange-700 dark:border-orange-400/35 dark:bg-orange-400/15 dark:text-orange-300",
    dotClass: "bg-orange-500 dark:bg-orange-400",
  },
  PAID: {
    label: "Paid",
    badgeClass:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/35 dark:bg-emerald-400/15 dark:text-emerald-300",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  FAILED: {
    label: "Payment Failed",
    badgeClass:
      "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:border-rose-400/35 dark:bg-rose-400/15 dark:text-rose-300",
    dotClass: "bg-rose-500 dark:bg-rose-400",
  },
};

function formatFallbackStatus(status: string): string {
  return status
    .trim()
    .toLowerCase()
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => `${part[0].toUpperCase()}${part.slice(1)}`)
    .join(" ");
}

export function getRequestStatusPresentation(
  status?: string | null,
): DashboardStatusPresentation {
  const key = (status ?? "").trim().toUpperCase();
  if (key && REQUEST_STATUS_STYLES[key]) {
    return REQUEST_STATUS_STYLES[key];
  }
  return {
    label: key ? formatFallbackStatus(key) : "Unknown",
    badgeClass: "border-border bg-secondary text-secondary-foreground",
    dotClass: "bg-muted-foreground",
  };
}

export function getPaymentStatusPresentation(
  status?: string | null,
): DashboardStatusPresentation {
  const key = (status ?? "").trim().toUpperCase();
  if (key && PAYMENT_STATUS_STYLES[key]) {
    return PAYMENT_STATUS_STYLES[key];
  }
  return {
    label: key ? formatFallbackStatus(key) : "Unpaid",
    badgeClass: "border-border bg-muted/60 text-muted-foreground",
    dotClass: "bg-muted-foreground",
  };
}
