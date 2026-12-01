export interface RegistroFormData {
  nombre: string;
  email: string;
  password: string;
  monedaPrincipal?: string;
}

export interface RegistroResponse {
  message?: string;
  user?: {
    id?: string | number;
    nombre?: string;
    email: string;
    monedaPrincipal?: string;
  };
  token?: string;
}

export interface ApiErrorResponse {
  message?: string;
  error?: string;
}