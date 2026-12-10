import { useEffect, useState } from 'react'
import { api, type Rates } from '../api'
import { currencyColors, formatAmount } from '../format'
import { ratesUsdDirecto } from '../frankfurter'

// cada 5 minutos se piden las tasas otra vez (el backend también las guarda 5 min)
const REFRESCO_MS = 5 * 60 * 1000

// 1 A = ? B. Las tasas vienen como "1 USD = X moneda", así que se cruza pasando por USD
function cruces(rates: Rates) {
  const porUsd: Record<string, number> = { USD: 1, ...rates.rates }
  const codigos = Object.keys(porUsd)
  const pares: { par: string; desde: string; valor: number }[] = []

  for (const a of codigos) {
    for (const b of codigos) {
      if (a !== b) pares.push({ par: `${a}/${b}`, desde: a, valor: porUsd[b] / porUsd[a] })
    }
  }
  return pares
}

// valores grandes con 2 decimales, chicos (ej: USD/BTC) con 4 cifras significativas
function formatRate(valor: number) {
  if (valor >= 100) return formatAmount(valor, 2)
  if (valor >= 1) return formatAmount(valor, 4)
  return valor.toLocaleString('es-AR', { maximumSignificantDigits: 4 })
}

// cinta infinita: la lista va dos veces seguidas y se desplaza la mitad del ancho,
// así cuando termina la primera copia la segunda ocupa exactamente su lugar
export default function Ticker() {
  const [rates, setRates] = useState<Rates | null>(null)

  useEffect(() => {
    // primero el backend; si no responde, directo a Frankfurter para que la cinta siempre se vea
    const cargar = () =>
      api
        .rates('USD')
        .catch(() => ratesUsdDirecto())
        .then(setRates)
        .catch(() => {})
    cargar()
    const id = setInterval(cargar, REFRESCO_MS)
    return () => clearInterval(id)
  }, [])

  // si fallan las dos fuentes (ej: sin internet) no se muestra nada
  if (!rates) return null

  const pares = cruces(rates)

  const lista = (oculta: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={oculta || undefined}>
      {pares.map((p) => (
        <li key={p.par} className="flex items-center gap-2 px-5 text-xs whitespace-nowrap">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: currencyColors[p.desde] }}
          />
          <span className="text-suave">{p.par}</span>
          <span className="font-semibold">{formatRate(p.valor)}</span>
        </li>
      ))}
    </ul>
  )

  return (
    <div
      className="group relative overflow-hidden border-b border-borde bg-tarjeta py-2"
      aria-label={`Cotizaciones Frankfurter del ${rates.date}`}
    >
      {/* se pausa al pasar el mouse para poder leer */}
      <div className="flex w-max animate-ticker group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {lista(false)}
        {lista(true)}
      </div>

      {/* bordes difuminados para que los valores entren y salgan suave */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-tarjeta to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-tarjeta to-transparent" />
    </div>
  )
}
