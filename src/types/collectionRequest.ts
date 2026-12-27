import type { PaginationMeta } from "@/types/wasteCategory";

export type RequestStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "SCHEDULED"
  | "COLLECTED"
  | "AWAITING_PAYMENT"
  | "PAID"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED";

export interface WasteItemSnapshot {
  categoryId: string;
  categoryName: string;
  categoryImage: string;
  estimatedWeight: number;
  pricePerKg: number;
  estimatedFee: number;
  actualWeight: number | null;
  finalFee: number | null;
  recyclableWeight: number | null;
  nonRecyclableWeight: number | null;
  processingStatus: "PENDING" | "PROCESSED";
  processingNotes: string | null;
  recyclingCenter: string | null;
  processedAt: string | null;
}

export interface PickupAddress {
  addressDetails: string;
  city: string;
  district: string;
  serviceAreaId: string;
  serviceAreaName: string;
}

export interface RequestStatusHistoryItem {
  id: string;
  requestId: string;
  status: RequestStatus;
  changedBy: string;
  changedByRole: "CUSTOMER" | "OPERATOR" | "ADMIN";
  location: string | null;
  note: string | null;
  createdAt: string;
}

export interface CollectionRequest {
  id: string;
  requestNumber: string;
  customerId: string;
  assignedOperatorId: string | null;
  wasteItems: WasteItemSnapshot[];
  pickupAddress: PickupAddress;
  preferredPickupDate: string;
  preferredPickupTime: string;
  specialInstructions: string | null;
  description: string | null;
  wasteImage: string | null;
  estimatedTotalWeight: number;
  estimatedTotalFee: number;
  actualTotalWeight: number | null;
  finalTotalFee: number | null;
  collectionProofImage: string | null;
  collectionNotes: string | null;
  collectionDate: string | null;
  rejectionReason: string | null;
  requestStatus: RequestStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerOperatorSummary {
  id: string;
  name: string;
  phone: string | null;
}

export interface CollectionRequestDetails extends CollectionRequest {
  assignedOperator?: CustomerOperatorSummary | null;
  statusHistory: RequestStatusHistoryItem[];
}

export interface CustomerDashboardStats {
  totalRequests: number;
  requestedCount: number;
  completedCount: number;
}

export interface CustomerAnalytics {
  totalRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  completedRequests: number;
  pendingPaymentCount: number;
  totalAmountPaid: number;
  totalCollectedWeight: number;
  requestsByStatus: Array<{ status: string; count: number }>;
}

export interface MyRequestsResponse {
  success: boolean;
  message: string;
  meta: PaginationMeta;
  stats: CustomerDashboardStats;
  data: CollectionRequest[];
}

export interface CreateCollectionRequestPayload {
  wasteItems: Array<{
    categoryId: string;
    estimatedWeight: number;
  }>;
  pickupAddress: {
    addressDetails: string;
    city: string;
    district: string;
    serviceAreaId: string;
  };
  preferredPickupDate: string;
  preferredPickupTime: string;
  specialInstructions?: string;
  description?: string;
  wasteImage?: string;
  wasteImagePublicId?: string;
}
