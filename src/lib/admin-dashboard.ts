import type { AdminAnalytics } from "@/types/adminRequest";

export type AdminDashboardMetricKey =
  | "totalRequests"
  | "pendingRequests"
  | "scheduledPickups"
  | "completedRequests"
  | "totalCustomers"
  | "activeOperators"
  | "totalVerifiedRevenue"
  | "totalCollectedWeight"
  | "totalRecyclableWeight"
  | "totalNonRecyclableWeight";

export interface AdminDashboardMetricCard {
  key: AdminDashboardMetricKey;
  label: string;
  value: string;
}

function getStatusCount(
  analytics: AdminAnalytics | null,
  status: string,
): number {
  const match = analytics?.requestsByStatus.find(
    (entry) => entry.status === status,
  );
  return match?.count ?? 0;
}

/**
 * Builds Admin dashboard KPI summary cards by reusing the analytics summary
 * and `requestsByStatus` breakdown.
 */
export function buildAdminDashboardMetricCards(
  analytics: AdminAnalytics | null,
): AdminDashboardMetricCard[] {
  const summary = analytics?.summary;

  return [
    {
      key: "totalRequests",
      label: "Total Requests",
      value: summary ? String(summary.totalRequests) : "—",
    },
    {
      key: "pendingRequests",
      label: "Pending Requests",
      value: analytics ? String(getStatusCount(analytics, "REQUESTED")) : "—",
    },
    {
      key: "scheduledPickups",
      label: "Scheduled Pickups",
      value: analytics ? String(getStatusCount(analytics, "SCHEDULED")) : "—",
    },
    {
      key: "completedRequests",
      label: "Completed Requests",
      value: summary ? String(summary.completedRequests) : "—",
    },
    {
      key: "totalCustomers",
      label: "Total Customers",
      value: summary ? String(summary.totalCustomers) : "—",
    },
    {
      key: "activeOperators",
      label: "Active Operators",
      value: summary ? String(summary.activeOperators) : "—",
    },
    {
      key: "totalVerifiedRevenue",
      label: "Verified Revenue",
      value: summary
        ? `BDT ${summary.totalVerifiedRevenue.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`
        : "—",
    },
    {
      key: "totalCollectedWeight",
      label: "Collected Weight",
      value: summary ? `${summary.totalCollectedWeight.toFixed(2)} kg` : "—",
    },
    {
      key: "totalRecyclableWeight",
      label: "Recyclable Weight",
      value: summary ? `${summary.totalRecyclableWeight.toFixed(2)} kg` : "—",
    },
    {
      key: "totalNonRecyclableWeight",
      label: "Non-Recyclable Weight",
      value: summary
        ? `${summary.totalNonRecyclableWeight.toFixed(2)} kg`
        : "—",
    },
  ];
}
