import { useState } from 'react'
import { descargarMovimientosCsv, type Transaction } from '../api'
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

// tipos de movimiento que acepta el filtro (los mismos del backend)
const TIPOS: { valor: Transaction['type']; texto: string }[] = [
  { valor: 'deposit', texto: 'Depósitos' },
  { valor: 'swap', texto: 'Intercambios' },
  { valor: 'transfer', texto: 'Transferencias' },
  { valor: 'buy', texto: 'Compras' },
  { valor: 'sell', texto: 'Ventas' },
]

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
  const [moneda, setMoneda] = useState('')
  const [tipo, setTipo] = useState('')
  const [verTodos, setVerTodos] = useState(false)
  const [exportando, setExportando] = useState(false)
  const [errorCsv, setErrorCsv] = useState('')

  // las fechas son "aaaa-mm-dd", así que se pueden comparar como texto
  const periodoInvalido = desde !== '' && hasta !== '' && desde > hasta

  // monedas que aparecen en los movimientos, para el selector
  const monedas = [...new Set(movimientos.flatMap((m) => m.entries.map((e) => e.currency)))].sort()
  const hayFiltros = desde || hasta || moneda || tipo

  // primero se filtra por período (los dos días incluidos), moneda y tipo, y después se corta en 5;
  // si falta una de las fechas, ese lado queda sin límite
  const filtrados = movimientos.filter((m) => {
    const dia = diaLocal(m.created_at)
    return (
      (!desde || dia >= desde) &&
      (!hasta || dia <= hasta) &&
      (!moneda || m.entries.some((e) => e.currency === moneda)) &&
      (!tipo || m.type === tipo)
    )
  })
  const visibles = verTodos ? filtrados : filtrados.slice(0, MOVIMIENTOS_VISIBLES)
  const ocultos = filtrados.length - visibles.length

  function cambiarPeriodo(nuevoDesde: string, nuevoHasta: string) {
    setDesde(nuevoDesde)
    setHasta(nuevoHasta)
    // con otro filtro se vuelve a la vista corta
    setVerTodos(false)
  }

  function quitarFiltros() {
    setDesde('')
    setHasta('')
    setMoneda('')
    setTipo('')
    setVerTodos(false)
  }

  // el CSV se pide al backend con los mismos filtros elegidos en pantalla
  async function exportar() {
    setErrorCsv('')
    setExportando(true)
    try {
      await descargarMovimientosCsv({
        currency: moneda || undefined,
        type: tipo || undefined,
        from: desde || undefined,
        to: hasta || undefined,
      })
    } catch (err) {
      setErrorCsv((err as Error).message)
    } finally {
      setExportando(false)
    }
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
            <label className="min-w-0 flex-1 text-xs text-suave sm:flex-none">
              Moneda
              <select
                value={moneda}
                onChange={(e) => {
                  setMoneda(e.target.value)
                  setVerTodos(false)
                }}
                className={claseFecha}
              >
                <option value="">Todas</option>
                {monedas.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0 flex-1 text-xs text-suave sm:flex-none">
              Tipo
              <select
                value={tipo}
                onChange={(e) => {
                  setTipo(e.target.value)
                  setVerTodos(false)
                }}
                className={claseFecha}
              >
                <option value="">Todos</option>
                {TIPOS.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.texto}
                  </option>
                ))}
              </select>
            </label>
            {hayFiltros && (
              <button
                type="button"
                onClick={quitarFiltros}
                className="py-1 text-xs text-acento hover:underline"
              >
                Quitar filtro
              </button>
            )}
            <button
              type="button"
              onClick={() => void exportar()}
              disabled={exportando || periodoInvalido}
              className="rounded-lg border border-borde px-3 py-1 text-xs text-suave hover:text-texto disabled:opacity-50"
            >
              {exportando ? 'Exportando…' : 'Exportar CSV'}
            </button>
          </div>
        )}
      </div>

      {errorCsv && (
        <p role="alert" className={`${ui.error} mt-2`}>
          {errorCsv}
        </p>
      )}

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
