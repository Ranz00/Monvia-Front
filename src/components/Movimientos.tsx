import { useState } from 'react'
import type { Transaction } from '../api'
import { formatAmount, formatDate } from '../format'
import { ui } from './ui'

// cuántos movimientos se ven antes de apretar "Ver más movimientos"
const MOVIMIENTOS_VISIBLES = 5

// cómo se muestra cada tipo de movimiento
function describir(t: Transaction) {
  const sale = t.entries.find((e) => Number(e.amount) < 0)
  const entra = t.entries.find((e) => Number(e.amount) > 0)

  if (t.type === 'swap' && sale && entra) {
    return { icono: '💱', titulo: `Intercambio ${sale.currency} → ${entra.currency}` }
  }
  if (t.type === 'deposit') return { icono: '🏦', titulo: 'Depósito' }
  if (t.type === 'transfer') return { icono: '💸', titulo: 'Transferencia' }
  return { icono: '•', titulo: t.type }
}

// "2026-12-04T19:39:25Z" -> "2026-12-04" en la hora local del usuario,
// el mismo formato que devuelve <input type="date">
function diaLocal(iso: string) {
  const d = new Date(iso)
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

const claseFecha =
  'mt-1 block w-full min-w-0 rounded-lg border border-borde bg-fondo px-2 py-1 text-xs text-texto outline-none focus:border-acento'

type Props = {
  movimientos: Transaction[]
  decimalesPorMoneda: Record<string, number>
}

// lista de movimientos con filtro por período: muestra los primeros 5 y el resto con "Ver más"
export default function Movimientos({ movimientos, decimalesPorMoneda }: Props) {
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [verTodos, setVerTodos] = useState(false)

  // las fechas son "aaaa-mm-dd", así que se pueden comparar como texto
  const periodoInvalido = desde !== '' && hasta !== '' && desde > hasta

  // primero se filtra por período (los dos días incluidos) y después se corta en 5;
  // si falta una de las fechas, ese lado queda sin límite
  const filtrados = movimientos.filter((m) => {
    const dia = diaLocal(m.created_at)
    return (!desde || dia >= desde) && (!hasta || dia <= hasta)
  })
  const visibles = verTodos ? filtrados : filtrados.slice(0, MOVIMIENTOS_VISIBLES)
  const ocultos = filtrados.length - visibles.length

  function cambiarPeriodo(nuevoDesde: string, nuevoHasta: string) {
    setDesde(nuevoDesde)
    setHasta(nuevoHasta)
    // con otro filtro se vuelve a la vista corta
    setVerTodos(false)
  }

  return (
    <section className={ui.card}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-sm font-semibold">Últimos movimientos</h2>
        {movimientos.length > 0 && (
          <div className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
            <label className="min-w-0 flex-1 text-xs text-suave sm:flex-none">
              Desde
              <input
                type="date"
                value={desde}
                onChange={(e) => cambiarPeriodo(e.target.value, hasta)}
                className={claseFecha}
              />
            </label>
            <label className="min-w-0 flex-1 text-xs text-suave sm:flex-none">
              Hasta
              <input
                type="date"
                value={hasta}
                onChange={(e) => cambiarPeriodo(desde, e.target.value)}
                className={claseFecha}
              />
            </label>
            {(desde || hasta) && (
              <button
                type="button"
                onClick={() => cambiarPeriodo('', '')}
                className="py-1 text-xs text-acento hover:underline"
              >
                Quitar filtro
              </button>
            )}
          </div>
        )}
      </div>

      {movimientos.length === 0 ? (
        <p className="mt-3 text-sm text-suave">Aún no hay movimientos.</p>
      ) : periodoInvalido ? (
        <p role="alert" className={`${ui.error} mt-3`}>
          La fecha "Desde" no puede ser posterior a "Hasta".
        </p>
      ) : filtrados.length === 0 ? (
        <p className="mt-3 text-sm text-suave">No hay movimientos en ese período.</p>
      ) : (
        <>
          <ul className="mt-1 divide-y divide-borde">
            {visibles.map((m) => {
              const { icono, titulo } = describir(m)
              // en una transferencia la API manda los dos asientos (el que sale y el que
              // entra) a los dos usuarios, sin decir cuál es el propio: se muestra el
              // monto una sola vez y sin signo
              const sinSigno = m.type === 'transfer' && m.entries.length > 1
              const asientos = sinSigno ? m.entries.slice(0, 1) : m.entries
              return (
                <li key={m.id} className="flex items-center gap-3 py-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-fondo">
                    {icono}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm">{titulo}</p>
                    <p className="text-xs text-suave">{formatDate(m.created_at)}</p>
                  </div>
                  {/* un renglón por asiento: lo que sale y lo que entra */}
                  <div className="ml-auto text-right text-sm font-semibold">
                    {asientos.map((e) => {
                      const positivo = !sinSigno && Number(e.amount) > 0
                      const decimales = decimalesPorMoneda[e.currency] ?? 2
                      return (
                        <p key={e.currency} className={positivo ? 'text-positivo' : ''}>
                          {sinSigno ? '' : positivo ? '+' : '-'}
                          {formatAmount(Math.abs(Number(e.amount)), decimales)} {e.currency}
                        </p>
                      )
                    })}
                  </div>
                </li>
              )
            })}
          </ul>

          {ocultos > 0 && (
            <button
              type="button"
              onClick={() => setVerTodos(true)}
              className={`${ui.secondaryButton} mt-2 w-full`}
            >
              Ver más movimientos ({ocultos})
            </button>
          )}
          {verTodos && filtrados.length > MOVIMIENTOS_VISIBLES && (
            <button
              type="button"
              onClick={() => setVerTodos(false)}
              className={`${ui.secondaryButton} mt-2 w-full`}
            >
              Ver menos
            </button>
          )}
        </>
      )}
    </section>
  )
}
