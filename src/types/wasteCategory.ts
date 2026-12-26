export interface WasteCategory {
  id: string;
  name: string;
  description: string;
  image: string;
  acceptedWaste: string[];
  pricePerKg: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWasteCategoryPayload {
  name: string;
  description: string;
  image: string;
  imagePublicId?: string;
  acceptedWaste: string[];
  pricePerKg: number;
}

export interface UpdateWasteCategoryPayload {
  name?: string;
  description?: string;
  image?: string;
  imagePublicId?: string;
  acceptedWaste?: string[];
  pricePerKg?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message: string;
  meta: PaginationMeta;
  data: T[];
}

export interface UploadedImageData {
  url: string;
  publicId: string;
}
