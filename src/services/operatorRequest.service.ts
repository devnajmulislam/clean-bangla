import { apiFetch, getAuthToken } from "@/services/api";
import type {
  ListOperatorRequestsParams,
  OperatorCollectionRequest,
  OperatorCollectionRequestDetails,
  OperatorDashboardStats,
  ProcessRecyclingPayload,
  RecordCollectionPayload,
  SchedulePickupPayload,
} from "@/types/operatorRequest";
import type { ApiResponse } from "@/types/user";
import type { PaginatedResponse, UploadedImageData } from "@/types/wasteCategory";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export async function getOperatorDashboardStats(): Promise<OperatorDashboardStats> {
  const res = await apiFetch<ApiResponse<OperatorDashboardStats>>(
    "/operator/dashboard/stats",
    { method: "GET" },
  );
  if (!res.data) {
    throw new Error("Failed to load operator dashboard statistics");
  }
  return res.data;
}

export async function listOperatorRequests(
  params: ListOperatorRequestsParams = {},
): Promise<PaginatedResponse<OperatorCollectionRequest>> {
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
  return apiFetch<PaginatedResponse<OperatorCollectionRequest>>(
    `/operator/requests${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
}

export async function getOperatorRequestById(
  id: string,
): Promise<OperatorCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<OperatorCollectionRequestDetails>>(
    `/operator/requests/${id}`,
    { method: "GET" },
  );
  if (!res.data) {
    throw new Error("Collection request not found");
  }
  return res.data;
}

export async function scheduleOperatorPickup(
  id: string,
  payload: SchedulePickupPayload,
): Promise<OperatorCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<OperatorCollectionRequestDetails>>(
    `/operator/requests/${id}/schedule`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  if (!res.data) {
    throw new Error("Failed to schedule pickup");
  }
  return res.data;
}

export async function recordOperatorCollection(
  id: string,
  payload: RecordCollectionPayload,
): Promise<OperatorCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<OperatorCollectionRequestDetails>>(
    `/operator/requests/${id}/collect`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  if (!res.data) {
    throw new Error("Failed to record collection");
  }
  return res.data;
}

export async function processOperatorRecycling(
  id: string,
  payload: ProcessRecyclingPayload,
): Promise<OperatorCollectionRequestDetails> {
  const res = await apiFetch<ApiResponse<OperatorCollectionRequestDetails>>(
    `/operator/requests/${id}/process`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  if (!res.data) {
    throw new Error("Failed to process recycling details");
  }
  return res.data;
}

export async function uploadCollectionProofImage(
  file: File,
): Promise<UploadedImageData> {
  const token = await getAuthToken();
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/operator/requests/upload-proof`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<
    UploadedImageData
  >;
  if (!response.ok || !payload.data) {
    throw new Error(payload.message ?? "Failed to upload proof image");
  }
  return payload.data;
}
