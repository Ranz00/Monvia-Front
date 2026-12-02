export interface RegistroFormData {
  name: string;
  email: string;
  password: string;
}

export interface RegistroCreatedData {
  userId: number;
  name: string;
  email: string;
  walletId: number;
}

export interface RegistroResponse {
  message?: string;
  data?: RegistroCreatedData;
}

export interface ApiErrorResponse {
  error?: string;
  message?: string;
}
