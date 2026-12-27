import { apiFetch, apiUpload } from "@/services/api";
import type { ApiResponse } from "@/types/user";
import type {
  CreateWasteCategoryPayload,
  PaginatedResponse,
  UpdateWasteCategoryPayload,
  UploadedImageData,
  WasteCategory,
} from "@/types/wasteCategory";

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
  return apiUpload<UploadedImageData>("/waste-categories/upload-image", file, {
    method: "POST",
    fallbackMessage: "Failed to upload category image",
  });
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
