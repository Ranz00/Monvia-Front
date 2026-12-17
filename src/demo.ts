// MODO DEMO: simula el backend en el navegador para probar las pantallas sin API.
// Se activa con "npm run dev:demo" (lee .env.demo). Con "npm run dev" se usa la API real.
// Los datos se guardan en localStorage ("demo-wallet"). Las tasas son reales (Frankfurter).
import type { Balance, Transaction } from './api'
import { ratesUsdDirecto } from './frankfurter'

export const DEMO = import.meta.env.VITE_DEMO === 'true'

const monedas = [
  { code: 'USD', name: 'Dólar estadounidense', type: 'fiat', decimals: 2 },
  { code: 'EUR', name: 'Euro', type: 'fiat', decimals: 2 },
  { code: 'GBP', name: 'Libra esterlina', type: 'fiat', decimals: 2 },
  { code: 'BTC', name: 'Bitcoin', type: 'crypto', decimals: 8 },
]

// por si Frankfurter no responde: 1 USD = X
const tasasRespaldo: Record<string, number> = { EUR: 0.92, GBP: 0.77, BTC: 0.0000189 }

type Estado = {
  saldos: Record<string, number>
  movimientos: Transaction[]
  metas?: MetaDemo[]
  alertas?: AlertaDemo[]
}

type MetaDemo = {
  id: string
  name: string
  currency: string
  targetAmount: string
  created_at: string
}

type AlertaDemo = {
  id: string
  base: string
  quote: string
  direction: 'above' | 'below'
  targetRate: string
  triggeredAt: string | null
  triggeredRate: string | null
  created_at: string
}

function leer(): Estado {
  const guardado = localStorage.getItem('demo-wallet')
  if (guardado) return { metas: [], alertas: [], ...JSON.parse(guardado) }
  return { saldos: { USD: 0, EUR: 0, GBP: 0, BTC: 0 }, movimientos: [], metas: [], alertas: [] }
}

function guardar(estado: Estado) {
  localStorage.setItem('demo-wallet', JSON.stringify(estado))
}

const decimalesDe = (code: string) => monedas.find((m) => m.code === code)?.decimals ?? 2

async function tasasUsd(): Promise<{ date: string; rates: Record<string, number> }> {
  try {
    const { date, rates } = await ratesUsdDirecto()
    return { date: date ?? 'sin fecha', rates }
  } catch {
    return { date: 'sin conexión', rates: tasasRespaldo }
  }
}

// tasa de "from" a "to" pasando por USD
async function tasaPar(from: string, to: string) {
  const { date, rates } = await tasasUsd()
  const usd = { USD: 1, ...rates } as Record<string, number>
  return { date, base: from, quote: to, source: 'Frankfurter', rate: usd[to] / usd[from] }
}

function nuevoMovimiento(type: Transaction['type'], entries: Transaction['entries']): Transaction {
  return {
    id: String(Date.now()),
    type,
    status: 'completed',
    created_at: new Date().toISOString(),
    entries,
  }
}

// responde lo mismo que respondería el backend para cada ruta
export async function demoRequest(path: string, method: string, body?: unknown): Promise<unknown> {
  const datos = (body ?? {}) as Record<string, string>
  const estado = leer()
  const usuario = { id: '1', name: datos.name || 'Usuario demo', email: 'demo@monvia.test' }

  if (path === '/auth/login' || path === '/auth/register') {
    return { token: 'demo', user: usuario }
  }

  if (path === '/me') {
    const balances: Balance[] = monedas.map((m) => ({
      currency: m.code,
      name: m.name,
      decimals: m.decimals,
      amount: (estado.saldos[m.code] ?? 0).toFixed(m.decimals),
    }))
    return { user: usuario, balances }
  }

  if (path === '/transactions') return estado.movimientos
  if (path === '/currencies') return monedas

  if (path.startsWith('/rates?')) {
    const { date, rates } = await tasasUsd()
    return { base: 'USD', date, source: 'Frankfurter', rates }
  }

  if (path.startsWith('/rates/')) {
    const [, , from, to] = path.split('/')
    return tasaPar(from, to)
  }

  if (path === '/deposit' && method === 'POST') {
    const monto = Number(datos.amount)
    estado.saldos[datos.currency] = (estado.saldos[datos.currency] ?? 0) + monto
    estado.movimientos.unshift(
      nuevoMovimiento('deposit', [{ currency: datos.currency, amount: datos.amount, rate: null }]),
    )
    guardar(estado)
    return { currency: datos.currency, amount: datos.amount }
  }

  if (path === '/swap' && method === 'POST') {
    const { from, to, amount } = datos
    const monto = Number(amount)
    if (monto > (estado.saldos[from] ?? 0)) throw new Error('Saldo insuficiente')

    const { rate } = await tasaPar(from, to)
    const converted = (monto * rate).toFixed(decimalesDe(to))

    estado.saldos[from] -= monto
    estado.saldos[to] = (estado.saldos[to] ?? 0) + Number(converted)
    estado.movimientos.unshift(
      nuevoMovimiento('swap', [
        { currency: from, amount: `-${amount}`, rate: String(rate) },
        { currency: to, amount: converted, rate: String(rate) },
      ]),
    )
    guardar(estado)
    return { from, to, amount, converted, rate }
  }

  // en la demo no hay otros usuarios: se acepta cualquier correo que no sea el propio
  if (path === '/transfers' && method === 'POST') {
    const { email, currency, amount } = datos
    if (email === usuario.email) throw new Error('No puedes transferirte a ti mismo')
    if (Number(amount) > (estado.saldos[currency] ?? 0)) throw new Error('Saldo insuficiente')

    estado.saldos[currency] -= Number(amount)
    // igual que el backend: un asiento del que envía y otro del que recibe
    const movimiento = nuevoMovimiento('transfer', [
      { currency, amount: `-${amount}`, rate: null },
      { currency, amount, rate: null },
    ])
    estado.movimientos.unshift(movimiento)
    guardar(estado)
    return { transactionId: movimiento.id, currency, amount, to: email }
  }

  if (path === '/goals' && method === 'GET') {
    return (estado.metas ?? []).map((m) => {
      const decimales = decimalesDe(m.currency)
      return {
        ...m,
        decimals: decimales,
        saved: (estado.saldos[m.currency] ?? 0).toFixed(decimales),
      }
    })
  }

  if (path === '/goals' && method === 'POST') {
    const meta: MetaDemo = {
      id: String(Date.now()),
      name: datos.name ?? '',
      currency: datos.currency ?? 'USD',
      targetAmount: datos.targetAmount ?? '0',
      created_at: new Date().toISOString(),
    }
    estado.metas = [meta, ...(estado.metas ?? [])]
    guardar(estado)
    return { id: meta.id }
  }

  if (path.startsWith('/goals/') && method === 'DELETE') {
    const id = path.split('/')[2]
    estado.metas = (estado.metas ?? []).filter((m) => m.id !== id)
    guardar(estado)
    return { ok: true }
  }

  if (path === '/alerts' && method === 'GET') {
    const alertas: (AlertaDemo & { rate: number | null })[] = []
    for (const a of estado.alertas ?? []) {
      let rate: number | null = null
      try {
        rate = (await tasaPar(a.base, a.quote)).rate
      } catch {
        // sin tasa: queda pendiente
      }
      if (!a.triggeredAt && rate !== null) {
        const objetivo = Number(a.targetRate)
        const cumple = a.direction === 'above' ? rate >= objetivo : rate <= objetivo
        if (cumple) {
          a.triggeredAt = new Date().toISOString()
          a.triggeredRate = String(rate)
        }
      }
      alertas.push({ ...a, rate })
    }
    guardar(estado)
    return alertas
  }

  if (path === '/alerts' && method === 'POST') {
    const alerta: AlertaDemo = {
      id: String(Date.now()),
      base: datos.base ?? 'USD',
      quote: datos.quote ?? 'EUR',
      direction: datos.direction === 'below' ? 'below' : 'above',
      targetRate: datos.targetRate ?? '0',
      triggeredAt: null,
      triggeredRate: null,
      created_at: new Date().toISOString(),
    }
    estado.alertas = [alerta, ...(estado.alertas ?? [])]
    guardar(estado)
    return { id: alerta.id }
  }

  if (path.startsWith('/alerts/') && method === 'DELETE') {
    const id = path.split('/')[2]
    estado.alertas = (estado.alertas ?? []).filter((a) => a.id !== id)
    guardar(estado)
    return { ok: true }
  }

  throw new Error(`Ruta no simulada en modo demo: ${method} ${path}`)
}
