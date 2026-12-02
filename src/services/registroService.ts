import type {
  ApiErrorResponse,
  RegistroFormData,
  RegistroResponse,
} from "../types/registro";

const API_BASE_URL =
  (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
  "http://localhost:3000";

export async function registrarUsuario(
  data: RegistroFormData
): Promise<RegistroResponse> {
  const response = await fetch(`${API_BASE_URL}/api/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: data.name.trim(),
      email: data.email.trim(),
      password: data.password,
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | (RegistroResponse & ApiErrorResponse)
    | null;

  if (!response.ok) {
    const errorMessage =
      payload?.error ||
      payload?.message ||
      `Error en el registro (código ${response.status})`;
    throw new Error(errorMessage);
  }

  return payload ?? {};
}