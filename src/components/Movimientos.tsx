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

// "2026-12-04" -> "04/12/2026"
function mostrarDia(dia: string) {
  const [anio, mes, d] = dia.split('-')
  return `${d}/${mes}/${anio}`
}

type Props = {
  movimientos: Transaction[]
  decimalesPorMoneda: Record<string, number>
}

// lista de movimientos con filtro por día: muestra los primeros 5 y el resto con "Ver más"
export default function Movimientos({ movimientos, decimalesPorMoneda }: Props) {
  const [dia, setDia] = useState('')
  const [verTodos, setVerTodos] = useState(false)

  // primero se filtra por día y después se corta en 5
  const filtrados = dia ? movimientos.filter((m) => diaLocal(m.created_at) === dia) : movimientos
  const visibles = verTodos ? filtrados : filtrados.slice(0, MOVIMIENTOS_VISIBLES)
  const ocultos = filtrados.length - visibles.length

  function cambiarDia(valor: string) {
    setDia(valor)
    // con otro filtro se vuelve a la vista corta
    setVerTodos(false)
  }

  return (
    <section className={ui.card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Últimos movimientos</h2>
        {movimientos.length > 0 && (
          <div className="flex items-center gap-2">
            <label htmlFor="filtro-dia" className="text-xs text-suave">
              Filtrar por día
            </label>
            <input
              id="filtro-dia"
              type="date"
              value={dia}
              onChange={(e) => cambiarDia(e.target.value)}
              className="rounded-lg border border-borde bg-fondo px-2 py-1 text-xs text-texto outline-none focus:border-acento"
            />
            {dia && (
              <button
                type="button"
                onClick={() => cambiarDia('')}
                className="text-xs text-acento hover:underline"
              >
                Quitar filtro
              </button>
            )}
          </div>
        )}
      </div>

      {movimientos.length === 0 ? (
        <p className="mt-3 text-sm text-suave">Aún no hay movimientos.</p>
      ) : filtrados.length === 0 ? (
        <p className="mt-3 text-sm text-suave">No hay movimientos el {mostrarDia(dia)}.</p>
      ) : (
        <>
          <ul className="mt-1 divide-y divide-borde">
            {visibles.map((m) => {
              const { icono, titulo } = describir(m)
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
                    {m.entries.map((e) => {
                      const positivo = Number(e.amount) > 0
                      const decimales = decimalesPorMoneda[e.currency] ?? 2
                      return (
                        <p key={e.currency} className={positivo ? 'text-positivo' : ''}>
                          {positivo ? '+' : '-'}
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
