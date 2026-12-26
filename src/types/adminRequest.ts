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

export interface AdminAnalytics {
  summary: {
    totalRequests: number;
    completedRequests: number;
    totalCustomers: number;
    activeOperators: number;
    totalVerifiedRevenue: number;
    totalCollectedWeight: number;
    totalRecyclableWeight: number;
    totalNonRecyclableWeight: number;
  };
  requestsByStatus: Array<{ status: string; count: number }>;
  monthlyRequestTrends: Array<{ month: string; count: number }>;
  monthlyRevenueTrends: Array<{
    month: string;
    revenue: number;
    count: number;
  }>;
  recyclingBreakdown: {
    recyclableWeight: number;
    nonRecyclableWeight: number;
  };
  wasteByCategory: Array<{
    categoryName: string;
    collectedWeight: number;
    recyclableWeight: number;
    nonRecyclableWeight: number;
    itemCount: number;
  }>;
  areaWiseStats: Array<{
    areaName: string;
    totalRequests: number;
    completedRequests: number;
    cancelledOrRejected: number;
    totalCollectedWeight: number;
  }>;
  recyclingCenterPerformance: Array<{
    centerName: string;
    processedRecords: number;
    requestCount: number;
    totalRecyclableWeight: number;
    totalNonRecyclableWeight: number;
    totalProcessedWeight: number;
  }>;
}
