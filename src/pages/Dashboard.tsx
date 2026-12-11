import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Balance, type Rates, type Transaction, type User } from '../api'
import { ui } from '../components/ui'
import { currencyColors, formatAmount, formatDate } from '../format'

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

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null)
  const [saldos, setSaldos] = useState<Balance[]>([])
  const [movimientos, setMovimientos] = useState<Transaction[]>([])
  const [rates, setRates] = useState<Rates | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // saldos y movimientos son obligatorios; las cotizaciones pueden fallar
    Promise.all([api.me(), api.transactions()])
      .then(([me, txs]) => {
        setUser(me.user)
        setSaldos(me.balances)
        setMovimientos(txs)
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))

    api.rates('USD').then(setRates).catch(() => setRates(null))
  }, [])

  if (loading) return <p className="p-6 text-suave">Cargando tu billetera…</p>

  if (error) {
    return (
      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <p className={ui.error}>{error}</p>
        <Link to="/login" className="mt-2 inline-block text-sm text-acento">
          Volver a ingresar
        </Link>
      </div>
    )
  }

  // valor de cada saldo en USD: la API da 1 USD = X moneda, entonces monto / X
  const conUsd = saldos.map((s) => {
    const rate = s.currency === 'USD' ? 1 : rates?.rates[s.currency]
    return { ...s, usd: rate ? Number(s.amount) / rate : null }
  })
  const decimalesPorMoneda = Object.fromEntries(saldos.map((s) => [s.currency, s.decimals]))
  const totalUsd = rates ?conUsd.reduce((acc, s) => acc + (s.usd ?? 0), 0) : null

  // el donut se arma con un conic-gradient: cada moneda ocupa su porción
  let acumulado = 0
  const porciones =
    totalUsd && totalUsd > 0
      ? conUsd
          .map((s) => {
            const desde = (acumulado / totalUsd) * 100
            acumulado += s.usd ?? 0
            return `${currencyColors[s.currency]} ${desde}% ${(acumulado / totalUsd) * 100}%`
          })
          .join(', ')
      : ''

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <p className="text-sm text-suave">Hola, {user?.name}</p>

      <section className="grid gap-3 lg:grid-cols-[26rem_1fr]">
        {/* tarjeta con proporción de tarjeta bancaria real */}
        <div
          className="flex aspect-[1.586] flex-col justify-between rounded-2xl p-5 text-[#06251a] shadow-lg shadow-black/30"
          style={{ background: 'linear-gradient(120deg,#4ade80,#22d3ee 55%,#60a5fa)' }}
        >
          <div className="flex items-start justify-between">
            <span className="font-bold tracking-wide">MonVia</span>
            {/* ícono de pago sin contacto */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M6 9a10 10 0 0 1 12 0" />
              <path d="M9 13a6 6 0 0 1 6 0" />
              <path d="M12 17h.01" />
            </svg>
          </div>

          <div>
            <div className="h-7 w-10 rounded-md bg-[#06251a]/20" />
            <p className="mt-3 text-2xl font-bold">
              {totalUsd === null ? 'US$ —' : `US$ ${formatAmount(totalUsd)}`}
            </p>
            <p className="text-xs opacity-70">Total aproximado · fondos simulados</p>
          </div>

          <div className="flex items-end justify-between text-sm">
            <span className="truncate tracking-wide">{user?.name}</span>
            <span className="min-w-0 truncate pl-3 text-xs opacity-70">{user?.email}</span>
          </div>
        </div>

        {/* acciones al lado de la tarjeta */}
        <div className={ui.card}>
          <h2 className="text-sm font-semibold">Acciones rápidas</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-1">
            <Link
              to="/app/depositar"
              className="rounded-lg border border-borde bg-fondo px-3 py-2 text-center text-sm hover:border-acento"
            >
              Depositar
            </Link>
            <Link
              to="/app/intercambiar"
              className="rounded-lg border border-borde bg-fondo px-3 py-2 text-center text-sm hover:border-acento"
            >
              Intercambiar
            </Link>
            <button
              disabled
              title="Próximamente"
              className="cursor-not-allowed rounded-lg border border-borde bg-fondo px-3 py-2 text-sm text-suave opacity-60"
            >
              Transferir · pronto
            </button>
          </div>
        </div>
      </section>

      {/* saldos por moneda */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {conUsd.map((s) => (
          <div key={s.currency} className={ui.card}>
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: currencyColors[s.currency] }}
              />
              <p className="text-sm text-suave">{s.currency}</p>
            </div>
            <p className="mt-2 text-xl font-semibold">{formatAmount(s.amount, s.decimals)}</p>
            <p className="text-xs text-suave">
              {s.usd === null ? s.name : `≈ US$ ${formatAmount(s.usd)}`}
            </p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* distribución */}
        <section className={ui.card}>
          <h2 className="text-sm font-semibold">Distribución por moneda</h2>
          {porciones ? (
            <div className="mt-4 flex items-center gap-6">
              {/* el círculo del centro tapa el conic-gradient y lo convierte en anillo */}
              <div className="relative h-28 w-28 shrink-0">
                <div
                  className="h-full w-full rounded-full"
                  style={{ background: `conic-gradient(${porciones})` }}
                />
                <div className="absolute inset-4 rounded-full bg-tarjeta" />
              </div>
              <ul className="w-full space-y-1 text-sm">
                {conUsd.map((s) => (
                  <li key={s.currency} className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: currencyColors[s.currency] }}
                    />
                    <span className="text-suave">{s.currency}</span>
                    <span className="ml-auto">
                      {(((s.usd ?? 0) / (totalUsd ?? 1)) * 100).toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-3 text-sm text-suave">
              {rates
                ? 'Todavía no tienes saldo. Haz tu primer depósito para ver la distribución.'
                : 'Sin cotizaciones por ahora, no se puede calcular la distribución.'}
            </p>
          )}
        </section>

        {/* cotizaciones */}
        <section className={ui.card}>
          <h2 className="text-sm font-semibold">Cotizaciones</h2>
          {rates ? (
            <>
              <ul className="mt-3 space-y-2 text-sm">
                {Object.entries(rates.rates).map(([code, rate]) => (
                  <li key={code} className="flex justify-between">
                    <span className="text-suave">{code}/USD</span>
                    <span className="font-semibold">
                      {formatAmount(1 / rate, code === 'BTC' ? 2 : 4)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-suave">Frankfurter · {rates.date}</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-suave">No se pudieron cargar las cotizaciones.</p>
          )}
        </section>
      </div>

      {/* últimos movimientos */}
      <section className={ui.card}>
        <h2 className="text-sm font-semibold">Últimos movimientos</h2>
        {movimientos.length === 0 ? (
          <p className="mt-3 text-sm text-suave">Aún no hay movimientos.</p>
        ) : (
          <ul className="mt-1 divide-y divide-borde">
            {movimientos.map((m) => {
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
        )}
      </section>
    </main>
  )
}
