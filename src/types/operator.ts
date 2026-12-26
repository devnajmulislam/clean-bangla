export interface Operator {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  role: "OPERATOR";
  isActive: boolean;
  emailVerified: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateOperatorPayload {
  name: string;
  email: string;
  phone?: string;
}

export interface CreateOperatorResponse {
  operator: Operator;
  temporaryPassword: string;
}

export interface UpdateOperatorPayload {
  name?: string;
  phone?: string;
}
