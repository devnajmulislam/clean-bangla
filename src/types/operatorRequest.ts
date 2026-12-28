import type { SafeUserSummary } from "@/types/adminRequest";
import type {
  CollectionRequest,
  PaymentStatus,
  RequestStatus,
  RequestStatusHistoryItem,
} from "@/types/collectionRequest";

export interface OperatorWasteCategoryStat {
  categoryName: string;
  collectedWeight: number;
  recyclableWeight: number;
  nonRecyclableWeight: number;
  itemCount: number;
}

export interface OperatorDashboardStats {
  totalAssigned: number;
  approved: number;
  scheduled: number;
  collected: number;
  collectedRequests?: number;
  awaitingPayment: number;
  paidAwaitingProcessing: number;
  pendingRequests: number;
  completed: number;
  totalCollectedWeight: number;
  totalRecyclableWeight: number;
  totalNonRecyclableWeight: number;
  requestsByStatus: Array<{ status: string; count: number }>;
  wasteCategoryDistribution?: OperatorWasteCategoryStat[];
}

export interface OperatorCollectionRequest extends CollectionRequest {
  customer: SafeUserSummary | null;
}

export interface OperatorCollectionRequestDetails
  extends OperatorCollectionRequest {
  statusHistory: RequestStatusHistoryItem[];
}

export interface ListOperatorRequestsParams {
  search?: string;
  requestStatus?: RequestStatus;
  paymentStatus?: PaymentStatus;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "preferredPickupDate" | "estimatedTotalFee";
  sortOrder?: "asc" | "desc";
}

export interface SchedulePickupPayload {
  scheduledDate: string;
  scheduledTime: string;
  note?: string;
}

export interface RecordCollectionPayload {
  wasteItems: Array<{
    categoryId: string;
    actualWeight: number;
  }>;
  collectionNotes?: string;
  collectionProofImage?: string;
  collectionProofPublicId?: string;
}

export interface ProcessRecyclingPayload {
  wasteItems: Array<{
    categoryId: string;
    recyclableWeight: number;
    nonRecyclableWeight: number;
    recyclingCenter?: string;
    processingNotes?: string;
  }>;
}
