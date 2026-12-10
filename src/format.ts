// un color por moneda, para el punto de las tarjetas y el donut
export const currencyColors: Record<string, string> = {
  USD: '#22d3ee',
  EUR: '#60a5fa',
  GBP: '#a78bfa',
  BTC: '#4ade80',
}

// 2450.5 -> "2.450,50"  (BTC usa 8 decimales)
export function formatAmount(value: string | number, decimals = 2) {
  return Number(value).toLocaleString('es-AR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

// "2026-12-04T19:39:25Z" -> "04/12 · 14:39"
export function formatDate(iso: string) {
  const d = new Date(iso)
  const date = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
  const time = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  return `${date} · ${time}`
}

// valida el monto como texto: número positivo con hasta "decimals" decimales
export function validateAmount(text: string, decimals: number) {
  const regex = new RegExp(`^\\d{1,12}(\\.\\d{1,${decimals}})?$`)
  if (!regex.test(text)) return `Escribe un monto válido (hasta ${decimals} decimales, con punto)`
  if (Number(text) <= 0) return 'El monto debe ser mayor a 0'
  return ''
}
