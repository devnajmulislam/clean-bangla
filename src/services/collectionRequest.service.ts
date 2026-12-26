import { apiFetch, getAuthToken } from "@/services/api";
import type {
  CollectionRequest,
  CollectionRequestDetails,
  CreateCollectionRequestPayload,
  CustomerAnalytics,
  MyRequestsResponse,
  PaymentStatus,
  RequestStatus,
} from "@/types/collectionRequest";
import type { ServiceArea } from "@/types/serviceArea";
import type { ApiResponse } from "@/types/user";
import type {
  PaginatedResponse,
  UploadedImageData,
  WasteCategory,
} from "@/types/wasteCategory";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export async function listPublicCategories(): Promise<WasteCategory[]> {
  const response = await fetch(
    `${API_BASE_URL}/waste-categories/public?limit=100`,
    { cache: "no-store" },
  );
  const payload = (await response.json()) as PaginatedResponse<WasteCategory>;
  if (!response.ok) {
    throw new Error(payload.message ?? "Failed to load waste categories");
  }
  return payload.data ?? [];
}

export async function listPublicCategoriesPaginated(params?: {
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: "name" | "pricePerKg" | "createdAt";
  sortOrder?: "asc" | "desc";
}): Promise<PaginatedResponse<WasteCategory>> {
  const sp = new URLSearchParams();
  if (params?.search) sp.set("search", params.search);
  if (params?.page) sp.set("page", String(params.page));
  if (params?.limit) sp.set("limit", String(params.limit));
  if (params?.sortBy) sp.set("sortBy", params.sortBy);
  if (params?.sortOrder) sp.set("sortOrder", params.sortOrder);

  const response = await fetch(
    `${API_BASE_URL}/waste-categories/public${sp.toString() ? `?${sp.toString()}` : ""}`,
    { cache: "no-store" },
  );
  const payload = (await response.json()) as PaginatedResponse<WasteCategory>;
  if (!response.ok) {
    throw new Error(payload.message ?? "Failed to load waste categories");
  }
  return payload;
}

export async function listPublicServiceAreas(): Promise<ServiceArea[]> {
  const response = await fetch(
    `${API_BASE_URL}/service-areas/public?limit=100`,
    { cache: "no-store" },
  );
  const payload = (await response.json()) as PaginatedResponse<ServiceArea>;
  if (!response.ok) {
    throw new Error(payload.message ?? "Failed to load service areas");
  }
  return payload.data ?? [];
}

export async function uploadWasteImage(file: File): Promise<UploadedImageData> {
  const token = await getAuthToken();
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `${API_BASE_URL}/collection-requests/upload-image`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    },
  );

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<
    UploadedImageData
  >;
  if (!response.ok || !payload.data) {
    throw new Error(payload.message ?? "Failed to upload waste image");
  }

  return payload.data;
}

export async function createCollectionRequest(
  payload: CreateCollectionRequestPayload,
): Promise<CollectionRequest> {
  const response = await apiFetch<ApiResponse<CollectionRequest>>(
    "/collection-requests",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  if (!response.data) {
    throw new Error("Failed to create collection request");
  }
  return response.data;
}

export interface ListMyRequestsParams {
  search?: string;
  requestStatus?: RequestStatus;
  paymentStatus?: PaymentStatus;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "preferredPickupDate" | "estimatedTotalFee";
  sortOrder?: "asc" | "desc";
}

export async function listMyRequests(
  params: ListMyRequestsParams = {},
): Promise<MyRequestsResponse> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set("search", params.search);
  if (params.requestStatus) {
    searchParams.set("requestStatus", params.requestStatus);
  }
  if (params.paymentStatus) {
    searchParams.set("paymentStatus", params.paymentStatus);
  }
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const qs = searchParams.toString();
  return apiFetch<MyRequestsResponse>(
    `/collection-requests/my-requests${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
}

export async function getMyRequestById(
  id: string,
): Promise<CollectionRequestDetails> {
  const response = await apiFetch<ApiResponse<CollectionRequestDetails>>(
    `/collection-requests/my-requests/${id}`,
    { method: "GET" },
  );
  if (!response.data) {
    throw new Error("Collection request not found");
  }
  return response.data;
}

export async function cancelMyRequest(
  id: string,
  reason?: string,
): Promise<CollectionRequestDetails> {
  const response = await apiFetch<ApiResponse<CollectionRequestDetails>>(
    `/collection-requests/${id}/cancel`,
    {
      method: "PATCH",
      body: JSON.stringify(reason ? { reason } : {}),
    },
  );
  if (!response.data) {
    throw new Error("Failed to cancel collection request");
  }
  return response.data;
}

export async function getMyAnalytics(): Promise<CustomerAnalytics> {
  const response = await apiFetch<ApiResponse<CustomerAnalytics>>(
    "/collection-requests/my-analytics",
    { method: "GET" },
  );
  if (!response.data) {
    throw new Error("Failed to load customer analytics");
  }
  return response.data;
}
