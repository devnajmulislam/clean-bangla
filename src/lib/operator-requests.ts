import type { PaymentStatus, RequestStatus } from "@/types/collectionRequest";
import type { ListOperatorRequestsParams } from "@/types/operatorRequest";

export const OPERATOR_REQUEST_STATUS_OPTIONS: Array<"ALL" | RequestStatus> = [
  "ALL",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

export const OPERATOR_PAYMENT_STATUS_OPTIONS: Array<"ALL" | PaymentStatus> = [
  "ALL",
  "UNPAID",
  "PENDING",
  "PAID",
  "FAILED",
];

export interface OperatorRequestFilterState {
  search: string;
  requestStatus: "ALL" | RequestStatus;
  paymentStatus: "ALL" | PaymentStatus;
  sortBy: "createdAt" | "preferredPickupDate";
  sortOrder: "asc" | "desc";
  page: number;
}

export const INITIAL_OPERATOR_REQUEST_FILTERS: OperatorRequestFilterState = {
  search: "",
  requestStatus: "ALL",
  paymentStatus: "ALL",
  sortBy: "preferredPickupDate",
  sortOrder: "asc",
  page: 1,
};

/**
 * Updates filter or sort fields and resets pagination back to page 1 so
 * changing search, status, payment status, or sort never strands users on stale pages.
 */
export function applyOperatorFilterChange(
  prev: OperatorRequestFilterState,
  patch: Partial<Omit<OperatorRequestFilterState, "page">>,
): OperatorRequestFilterState {
  return {
    ...prev,
    ...patch,
    page: 1,
  };
}

export function buildOperatorRequestsQuery(
  state: OperatorRequestFilterState,
  limit = 10,
): ListOperatorRequestsParams {
  return {
    search: state.search.trim() || undefined,
    requestStatus:
      state.requestStatus === "ALL" ? undefined : state.requestStatus,
    paymentStatus:
      state.paymentStatus === "ALL" ? undefined : state.paymentStatus,
    sortBy: state.sortBy,
    sortOrder: state.sortOrder,
    page: state.page,
    limit,
  };
}
