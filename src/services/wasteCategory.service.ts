import { apiFetch, getAuthToken } from "@/services/api";
import type { ApiResponse } from "@/types/user";
import type {
  CreateWasteCategoryPayload,
  PaginatedResponse,
  UpdateWasteCategoryPayload,
  UploadedImageData,
  WasteCategory,
} from "@/types/wasteCategory";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export interface ListCategoriesParams {
  search?: string;
  isActive?: "true" | "false";
  page?: number;
  limit?: number;
  sortBy?: "name" | "pricePerKg" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export async function uploadCategoryImage(
  file: File,
): Promise<UploadedImageData> {
  const token = await getAuthToken();
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_BASE_URL}/waste-categories/upload-image`, {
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
    throw new Error(payload.message ?? "Failed to upload category image");
  }

  return payload.data;
}

export async function listAdminCategories(
  params: ListCategoriesParams = {},
): Promise<PaginatedResponse<WasteCategory>> {
  const searchParams = new URLSearchParams();
  if (params.search) searchParams.set("search", params.search);
  if (params.isActive) searchParams.set("isActive", params.isActive);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.sortBy) searchParams.set("sortBy", params.sortBy);
  if (params.sortOrder) searchParams.set("sortOrder", params.sortOrder);

  const qs = searchParams.toString();
  return apiFetch<PaginatedResponse<WasteCategory>>(
    `/waste-categories${qs ? `?${qs}` : ""}`,
    { method: "GET" },
  );
}

export async function createWasteCategory(
  payload: CreateWasteCategoryPayload,
): Promise<WasteCategory> {
  const response = await apiFetch<ApiResponse<WasteCategory>>(
    "/waste-categories",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  if (!response.data) {
    throw new Error("Failed to create waste category");
  }
  return response.data;
}

export async function updateWasteCategory(
  id: string,
  payload: UpdateWasteCategoryPayload,
): Promise<WasteCategory> {
  const response = await apiFetch<ApiResponse<WasteCategory>>(
    `/waste-categories/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
  );
  if (!response.data) {
    throw new Error("Failed to update waste category");
  }
  return response.data;
}

export async function updateWasteCategoryStatus(
  id: string,
  isActive: boolean,
): Promise<WasteCategory> {
  const response = await apiFetch<ApiResponse<WasteCategory>>(
    `/waste-categories/${id}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    },
  );
  if (!response.data) {
    throw new Error("Failed to update category status");
  }
  return response.data;
}

export async function deleteWasteCategory(id: string): Promise<void> {
  await apiFetch<ApiResponse<void>>(`/waste-categories/${id}`, {
    method: "DELETE",
  });
}
