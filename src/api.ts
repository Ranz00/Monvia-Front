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

export type Rates = {
  base: string
  date: string | null
  source?: string | null
  rates: Record<string, number>
  // tasa de la segunda fuente por moneda, solo para comparar
  alternativas?: Record<string, { rate: number; source: string }>
}

export type Rate = {
  date: string
  base: string
  quote: string
  rate: number
  source?: string
}

export type Goal = {
  id: string
  name: string
  currency: string
  targetAmount: string
  saved: string
  decimals: number
}

export type RateAlert = {
  id: string
  base: string
  quote: string
  direction: 'above' | 'below'
  targetRate: string
  triggeredAt: string | null
  triggeredRate: string | null
  rate: number | null
  created_at: string
}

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

// clave por operación: si se reintenta la misma (mismo body) se reusa, y el backend no la duplica
const clavesEnCurso = new Map<string, string>()

function claveNueva() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

async function conClave<T>(firma: string, llamar: (key: string) => Promise<T>) {
  const key = clavesEnCurso.get(firma) ?? claveNueva()
  clavesEnCurso.set(firma, key)
  try {
    const res = await llamar(key)
    clavesEnCurso.delete(firma)
    return res
  } catch (err) {
    // error del servidor (4xx/5xx): la operación no quedó hecha, la próxima usa clave nueva
    if (err instanceof Error && !(err as { red?: boolean }).red) clavesEnCurso.delete(firma)
    throw err
  }
}

// manda el token si hay, y si la API responde error lanza su mensaje
async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; key?: string } = {},
) {
  // modo demo: no llama al backend, simula la respuesta (ver demo.ts)
  if (DEMO) return (await demoRequest(path, options.method ?? 'GET', options.body)) as T

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (options.key) headers['Idempotency-Key'] = options.key

  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    // sin respuesta: no se sabe si el backend alcanzó a guardar (se reintenta con la misma clave)
    const err = new Error('No se pudo conectar con el servidor')
    ;(err as { red?: boolean }).red = true
    throw err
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
    conClave(`deposit:${currency}:${amount}`, (key) =>
      request<{ currency: string; amount: string }>('/deposit', {
        method: 'POST',
        body: { currency, amount },
        key,
      }),
    ),
  swap: (from: string, to: string, amount: string) =>
    conClave(`swap:${from}:${to}:${amount}`, (key) =>
      request<{ from: string; to: string; amount: string; converted: string; rate: number }>(
        '/swap',
        { method: 'POST', body: { from, to, amount }, key },
      ),
    ),
  transfer: (email: string, currency: string, amount: string) =>
    conClave(`transfer:${email}:${currency}:${amount}`, (key) =>
      request<{ transactionId: string; currency: string; amount: string; to: string }>(
        '/transfers',
        { method: 'POST', body: { email, currency, amount }, key },
      ),
    ),
  goals: () => request<Goal[]>('/goals'),
  createGoal: (name: string, currency: string, targetAmount: string) =>
    request<{ id: string }>('/goals', {
      method: 'POST',
      body: { name, currency, targetAmount },
    }),
  deleteGoal: (id: string) => request<{ ok: boolean }>(`/goals/${id}`, { method: 'DELETE' }),
  alerts: () => request<RateAlert[]>('/alerts'),
  createAlert: (base: string, quote: string, direction: 'above' | 'below', targetRate: string) =>
    request<{ id: string }>('/alerts', {
      method: 'POST',
      body: { base, quote, direction, targetRate },
    }),
  deleteAlert: (id: string) => request<{ ok: boolean }>(`/alerts/${id}`, { method: 'DELETE' }),
}

// descarga los movimientos como CSV (mismos filtros que el backend)
export async function descargarMovimientosCsv(
  filtros: { currency?: string; type?: string; from?: string; to?: string } = {},
) {
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor) params.set(clave, valor)
  }
  const query = params.toString()

  let csv: string
  if (DEMO) {
    // en modo demo el CSV se arma con los movimientos simulados
    const txs = (await demoRequest('/transactions', 'GET')) as Transaction[]
    const filas = ['fecha,tipo,estado,moneda,monto,tasa,fuente']
    for (const t of txs) {
      const dia = t.created_at.slice(0, 10)
      if (filtros.from && dia < filtros.from) continue
      if (filtros.to && dia > filtros.to) continue
      if (filtros.type && t.type !== filtros.type) continue
      for (const e of t.entries) {
        if (filtros.currency && e.currency !== filtros.currency) continue
        filas.push(
          [t.created_at.slice(0, 16).replace('T', ' '), t.type, t.status, e.currency, e.amount, e.rate ?? '', ''].join(','),
        )
      }
    }
    csv = '\uFEFF' + filas.join('\r\n') + '\r\n'
  } else {
    const headers: Record<string, string> = {}
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`

    let res: Response
    try {
      res = await fetch(`${API_URL}/api/transactions.csv${query ? `?${query}` : ''}`, { headers })
    } catch {
      throw new Error('No se pudo conectar con el servidor')
    }
    if (res.status === 401 && token) {
      logout()
      throw new Error('Sesión vencida, vuelve a ingresar')
    }
    if (!res.ok) {
      const data = await res.json().catch(() => null)
      throw new Error(data?.error ?? `Error ${res.status}`)
    }
    csv = await res.text()
  }

  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = 'monvia-movimientos.csv'
  enlace.click()
  URL.revokeObjectURL(url)
}
