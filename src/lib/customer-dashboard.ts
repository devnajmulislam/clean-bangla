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
