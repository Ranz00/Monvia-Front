// todas las llamadas al backend pasan por acá
import { DEMO, demoRequest } from './demo'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

// ---------- tipos de lo que devuelve la API ----------

export type User = { id: string; name: string; email: string }

export type Currency = { code: string; name: string; type: string; decimals: number }

export type Balance = { currency: string; name: string; decimals: number; amount: string }

export type Transaction = {
  id: string
  type: 'deposit' | 'buy' | 'sell' | 'swap' | 'transfer'
  status: string
  created_at: string
  entries: { currency: string; amount: string; rate: string | null }[]
}

export type Rates = { base: string; date: string | null; rates: Record<string, number> }

export type Rate = { date: string; base: string; quote: string; rate: number }

// ---------- sesión ----------

export function getToken() {
  return localStorage.getItem('token')
}

export function saveToken(token: string) {
  localStorage.setItem('token', token)
}

export function logout() {
  localStorage.removeItem('token')
}

// ---------- fetch ----------

// manda el token si hay, y si la API responde error lanza su mensaje
async function request<T>(path: string, options: { method?: string; body?: unknown } = {}) {
  // modo demo: no llama al backend, simula la respuesta (ver demo.ts)
  if (DEMO) return (await demoRequest(path, options.method ?? 'GET', options.body)) as T

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor')
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    // token vencido: se borra para que el usuario vuelva a ingresar
    if (res.status === 401 && token) logout()
    throw new Error(data?.error ?? `Error ${res.status}`)
  }
  return data as T
}

export const api = {
  register: (name: string, email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    }),
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),
  me: () => request<{ user: User; balances: Balance[] }>('/me'),
  transactions: () => request<Transaction[]>('/transactions'),
  currencies: () => request<Currency[]>('/currencies'),
  rates: (base = 'USD') => request<Rates>(`/rates?base=${base}`),
  rate: (from: string, to: string) => request<Rate>(`/rates/${from}/${to}`),
  deposit: (currency: string, amount: string) =>
    request<{ currency: string; amount: string }>('/deposit', {
      method: 'POST',
      body: { currency, amount },
    }),
  swap: (from: string, to: string, amount: string) =>
    request<{ from: string; to: string; amount: string; converted: string; rate: number }>(
      '/swap',
      { method: 'POST', body: { from, to, amount } },
    ),
  transfer: (email: string, currency: string, amount: string) =>
    request<{ transactionId: string; currency: string; amount: string; to: string }>(
      '/transfers',
      { method: 'POST', body: { email, currency, amount } },
    ),
}
