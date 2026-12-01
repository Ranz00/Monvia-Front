import type { ApiErrorResponse, RegistroFormData, RegistroResponse } from "../types/registro";

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://localhost:3000";

export async function registrarUsuario(data: RegistroFormData): Promise<RegistroResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  const payload = (await response.json().catch(() => null)) as
    | (RegistroResponse & ApiErrorResponse)
    | null;

  if (!response.ok) {
    const errorMessage =
      payload?.message || payload?.error || `Error en el registro (código ${response.status})`;
    throw new Error(errorMessage);
  }

  return payload ?? {};
}