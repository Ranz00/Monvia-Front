// llamada directa a Frankfurter desde el navegador, sin pasar por el backend.
// La usan el modo demo y la cinta de cotizaciones cuando la API no responde.
// Las monedas son las mismas del seed del backend.
import type { Rates } from './api'

const URL = 'https://api.frankfurter.dev/v2/rates?base=USD&quotes=EUR,GBP,BTC'

// 1 USD = X moneda, con el mismo formato que GET /api/rates?base=USD
export async function ratesUsdDirecto(): Promise<Rates> {
  const res = await fetch(URL)
  if (!res.ok) throw new Error(`Frankfurter respondió ${res.status}`)

  const data = (await res.json()) as { date: string; quote: string; rate: number }[]
  const rates: Record<string, number> = {}
  for (const r of data) rates[r.quote] = r.rate
  return { base: 'USD', date: data[0]?.date ?? null, source: 'Frankfurter', rates }
}
