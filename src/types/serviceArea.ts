export interface ServiceArea {
  id: string;
  name: string;
  city: string;
  district: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServiceAreaPayload {
  name: string;
  city: string;
  district: string;
  description?: string;
}

export interface UpdateServiceAreaPayload {
  name?: string;
  city?: string;
  district?: string;
  description?: string;
}
