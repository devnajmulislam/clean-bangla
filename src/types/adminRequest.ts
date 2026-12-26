import type {
  CollectionRequest,
  PaymentStatus,
  RequestStatus,
  RequestStatusHistoryItem,
} from "@/types/collectionRequest";
import type { PaginationMeta } from "@/types/wasteCategory";

export interface SafeUserSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
}

export interface AdminCollectionRequest extends CollectionRequest {
  customer: SafeUserSummary | null;
  assignedOperator: SafeUserSummary | null;
}

export interface AdminCollectionRequestDetails extends AdminCollectionRequest {
  statusHistory: RequestStatusHistoryItem[];
}

export interface AdminRequestsStats {
  totalRequests: number;
  requestedCount: number;
  approvedCount: number;
  completedCount: number;
}

export interface AdminRequestsResponse {
  success: boolean;
  message: string;
  meta: PaginationMeta;
  stats: AdminRequestsStats;
  data: AdminCollectionRequest[];
}

export interface ListAdminRequestsParams {
  search?: string;
  requestStatus?: RequestStatus;
  paymentStatus?: PaymentStatus;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "preferredPickupDate" | "estimatedTotalFee";
  sortOrder?: "asc" | "desc";
}
