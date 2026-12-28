import type {
  OperatorCollectionRequest,
  OperatorDashboardStats,
} from "@/types/operatorRequest";
import type { PaginatedResponse } from "@/types/wasteCategory";

export interface OperatorDashboardCardItem {
  label: string;
  value: string;
  isUnavailable: boolean;
  href?: string;
  linkLabel?: string;
}

/**
 * Formats an Operator dashboard metric without displaying misleading "0" values
 * when statistics are still loading or failed to load.
 */
export function formatOperatorMetricValue(
  stats: OperatorDashboardStats | null,
  isLoading: boolean,
  getValue: (loaded: OperatorDashboardStats) => string,
): { value: string; isUnavailable: boolean } {
  if (stats) {
    return { value: getValue(stats), isUnavailable: false };
  }
  if (isLoading) {
    return { value: "Loading...", isUnavailable: false };
  }
  return { value: "Unavailable", isUnavailable: true };
}

/**
 * Builds the Operator dashboard stat cards, including "Collected Requests"
 * and the link from "Paid (To Process)" to `/operator/recycling`.
 */
export function buildOperatorStatCards(
  stats: OperatorDashboardStats | null,
  isLoading: boolean,
): OperatorDashboardCardItem[] {
  const metric = (getValue: (s: OperatorDashboardStats) => string) =>
    formatOperatorMetricValue(stats, isLoading, getValue);

  return [
    { label: "Total Assigned", ...metric((s) => String(s.totalAssigned)) },
    { label: "Pending (Approved)", ...metric((s) => String(s.approved)) },
    { label: "Scheduled Pickups", ...metric((s) => String(s.scheduled)) },
    {
      label: "Collected Requests",
      ...metric((s) =>
        String(
          s.collectedRequests ??
            s.collected +
              s.awaitingPayment +
              s.paidAwaitingProcessing +
              s.completed,
        ),
      ),
    },
    { label: "Awaiting Payment", ...metric((s) => String(s.awaitingPayment)) },
    {
      label: "Paid (To Process)",
      ...metric((s) => String(s.paidAwaitingProcessing)),
      href: "/operator/recycling",
      linkLabel: "Open recycling queue",
    },
    { label: "Completed", ...metric((s) => String(s.completed)) },
    {
      label: "Collected Weight",
      ...metric((s) => `${s.totalCollectedWeight.toFixed(2)} kg`),
    },
    {
      label: "Recyclable Weight",
      ...metric((s) => `${s.totalRecyclableWeight.toFixed(2)} kg`),
    },
    {
      label: "Non-Recyclable",
      ...metric((s) => `${s.totalNonRecyclableWeight.toFixed(2)} kg`),
    },
  ];
}

export interface DashboardControllerCallbacks {
  onLoadingChange: (loading: boolean) => void;
  onErrorChange: (error: string | null) => void;
  onDataLoaded: (
    stats: OperatorDashboardStats,
    recentRequests: OperatorCollectionRequest[],
  ) => void;
}

/**
 * Coordinates Operator dashboard fetch & retry lifecycle cleanly without leaving
 * stale errors or stale responses from cancelled calls.
 */
export function createOperatorDashboardController(
  fetchStats: () => Promise<OperatorDashboardStats>,
  fetchRecentRequests: () => Promise<
    PaginatedResponse<OperatorCollectionRequest>
  >,
  callbacks: DashboardControllerCallbacks,
) {
  let activeSeq = 0;
  let disposed = false;

  const load = async (): Promise<boolean> => {
    if (disposed) return false;
    activeSeq += 1;
    const seq = activeSeq;

    callbacks.onLoadingChange(true);
    callbacks.onErrorChange(null);

    try {
      const [statsData, reqRes] = await Promise.all([
        fetchStats(),
        fetchRecentRequests(),
      ]);
      if (disposed || seq !== activeSeq) return false;
      callbacks.onDataLoaded(statsData, reqRes.data);
      callbacks.onErrorChange(null);
      return true;
    } catch (err) {
      if (disposed || seq !== activeSeq) return false;
      callbacks.onErrorChange(
        err instanceof Error
          ? err.message
          : "Failed to load operator dashboard.",
      );
      return false;
    } finally {
      if (!disposed && seq === activeSeq) {
        callbacks.onLoadingChange(false);
      }
    }
  };

  const dispose = () => {
    disposed = true;
    activeSeq += 1;
  };

  return { load, dispose };
}
