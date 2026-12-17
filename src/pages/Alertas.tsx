import { useEffect, useState, type FormEvent } from 'react'
import { api, type Balance, type RateAlert } from '../api'
import AmountInput from '../components/AmountInput'
import Aviso from '../components/Aviso'
import { ui } from '../components/ui'
import { formatDate, validateAmount } from '../format'

// alertas de tasa: se evalúan al abrir esta página y el aviso se muestra acá
export default function Alertas() {
  const [alertas, setAlertas] = useState<RateAlert[]>([])
  const [saldos, setSaldos] = useState<Balance[]>([])
  const [base, setBase] = useState('USD')
  const [quote, setQuote] = useState('EUR')
  const [direccion, setDireccion] = useState<'above' | 'below'>('above')
  const [objetivo, setObjetivo] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [cargando, setCargando] = useState(true)

  function cargar() {
    return Promise.all([api.alerts(), api.me()])
      .then(([a, me]) => {
        setAlertas(a)
        setSaldos(me.balances)
      })
      .catch((err: Error) => setError(err.message))
  }

  useEffect(() => {
    void cargar().finally(() => setCargando(false))
  }, [])

  async function crear(e: FormEvent) {
    e.preventDefault()
    setError('')
    setExito('')

    if (base === quote) return setError('Elige dos monedas distintas')
    const problema = validateAmount(objetivo, 8)
    if (problema) return setError(problema)

    try {
      await api.createAlert(base, quote, direccion, objetivo)
      setObjetivo('')
      setExito('Alerta creada.')
      await cargar()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function borrar(id: string) {
    setError('')
    try {
      await api.deleteAlert(id)
      await cargar()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-bold">Alertas de tasa</h1>
        <p className="text-sm text-suave">
          Avisan cuando la tasa de un par llega al valor indicado. Se revisan cada vez que
          abres esta página, con la cotización del momento.
        </p>
      </div>

      <form onSubmit={crear} className={`${ui.card} space-y-3`}>
        <h2 className="text-sm font-semibold">Nueva alerta</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={ui.label}>
            1 unidad de
            <select
              className={ui.input}
              value={base}
              onChange={(e) => setBase(e.target.value)}
            >
              {saldos.map((s) => (
                <option key={s.currency} value={s.currency}>
                  {s.currency}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.label}>
            Condición
            <select
              className={ui.input}
              value={direccion}
              onChange={(e) => setDireccion(e.target.value as 'above' | 'below')}
            >
              <option value="above">Sube a</option>
              <option value="below">Baja a</option>
            </select>
          </label>
          <label className={ui.label}>
            En moneda
            <select
              className={ui.input}
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
            >
              {saldos.map((s) => (
                <option key={s.currency} value={s.currency}>
                  {s.currency}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className={ui.label}>
          Tasa objetivo ({quote} por 1 {base})
          <AmountInput
            value={objetivo}
            onChange={setObjetivo}
            decimals={8}
            placeholder="0,92"
          />
        </label>

        {error && <Aviso tipo="error">{error}</Aviso>}
        {exito && <Aviso tipo="exito">{exito}</Aviso>}

        <button type="submit" disabled={!saldos.length} className={ui.primaryButton}>
          Crear alerta
        </button>
      </form>

      <section className={ui.card}>
        <h2 className="text-sm font-semibold">Mis alertas</h2>
        {cargando ? (
          <p className="mt-3 text-sm text-suave">Cargando alertas…</p>
        ) : alertas.length === 0 ? (
          <p className="mt-3 text-sm text-suave">Todavía no tienes alertas.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {alertas.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-borde bg-fondo p-3"
              >
                <div className="min-w-0 text-sm">
                  <p className="truncate font-semibold">
                    {a.base}/{a.quote}{' '}
                    {a.direction === 'above' ? 'sube a' : 'baja a'} {Number(a.targetRate)}
                  </p>
                  <p className="text-xs text-suave">
                    {a.rate !== null
                      ? `Ahora: ${a.rate.toLocaleString('es-AR', { maximumFractionDigits: 8 })}`
                      : 'Sin cotización disponible ahora'}
                    {a.triggeredAt &&
                      ` · Disparada en ${Number(a.triggeredRate ?? 0).toLocaleString('es-AR', { maximumFractionDigits: 8 })} (${formatDate(a.triggeredAt)})`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {a.triggeredAt && (
                    <span className="rounded-full bg-positivo/15 px-2 py-0.5 text-xs text-positivo">
                      Disparada
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => void borrar(a.id)}
                    className="text-xs text-suave hover:text-negativo"
                  >
                    Eliminar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
