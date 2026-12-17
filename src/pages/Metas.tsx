import { useEffect, useState, type FormEvent } from 'react'
import { api, type Balance, type Goal } from '../api'
import AmountInput from '../components/AmountInput'
import Aviso from '../components/Aviso'
import { ui } from '../components/ui'
import { formatAmount, validateAmount } from '../format'

// metas de ahorro: el avance es el saldo actual de la moneda elegida
export default function Metas() {
  const [metas, setMetas] = useState<Goal[]>([])
  const [saldos, setSaldos] = useState<Balance[]>([])
  const [nombre, setNombre] = useState('')
  const [moneda, setMoneda] = useState('USD')
  const [objetivo, setObjetivo] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [cargando, setCargando] = useState(true)

  function cargar() {
    return Promise.all([api.goals(), api.me()])
      .then(([g, me]) => {
        setMetas(g)
        setSaldos(me.balances)
      })
      .catch((err: Error) => setError(err.message))
  }

  useEffect(() => {
    void cargar().finally(() => setCargando(false))
  }, [])

  const decimales = saldos.find((s) => s.currency === moneda)?.decimals ?? 2

  async function crear(e: FormEvent) {
    e.preventDefault()
    setError('')
    setExito('')

    if (!nombre.trim()) return setError('Escribe un nombre para la meta')
    const problema = validateAmount(objetivo, decimales)
    if (problema) return setError(problema)

    try {
      await api.createGoal(nombre.trim(), moneda, objetivo)
      setNombre('')
      setObjetivo('')
      setExito('Meta creada.')
      await cargar()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function borrar(id: string) {
    setError('')
    try {
      await api.deleteGoal(id)
      await cargar()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-bold">Metas de ahorro</h1>
        <p className="text-sm text-suave">
          El avance de cada meta se calcula con tu saldo actual en esa moneda.
        </p>
      </div>

      <form onSubmit={crear} className={`${ui.card} space-y-3`}>
        <h2 className="text-sm font-semibold">Nueva meta</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={ui.label}>
            Nombre
            <input
              className={ui.input}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Viaje"
              maxLength={60}
            />
          </label>
          <label className={ui.label}>
            Moneda
            <select
              className={ui.input}
              value={moneda}
              onChange={(e) => {
                setMoneda(e.target.value)
                setObjetivo('')
              }}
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
          Objetivo en {moneda}
          <AmountInput
            value={objetivo}
            onChange={setObjetivo}
            decimals={decimales}
            placeholder={decimales > 2 ? '0,50000000' : '1.000,00'}
          />
        </label>

        {error && <Aviso tipo="error">{error}</Aviso>}
        {exito && <Aviso tipo="exito">{exito}</Aviso>}

        <button type="submit" disabled={!saldos.length} className={ui.primaryButton}>
          Crear meta
        </button>
      </form>

      <section className={ui.card}>
        <h2 className="text-sm font-semibold">Mis metas</h2>
        {cargando ? (
          <p className="mt-3 text-sm text-suave">Cargando metas…</p>
        ) : metas.length === 0 ? (
          <p className="mt-3 text-sm text-suave">Todavía no tienes metas.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {metas.map((m) => {
              const pct = Math.min(100, (Number(m.saved) / Number(m.targetAmount)) * 100)
              const lograda = Number(m.saved) >= Number(m.targetAmount)
              return (
                <li key={m.id} className="rounded-lg border border-borde bg-fondo p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{m.name}</p>
                      <p className="text-xs text-suave">
                        {formatAmount(m.saved, m.decimals)} de{' '}
                        {formatAmount(m.targetAmount, m.decimals)} {m.currency} ·{' '}
                        {pct.toFixed(0)}%
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {lograda && (
                        <span className="rounded-full bg-positivo/15 px-2 py-0.5 text-xs text-positivo">
                          Lograda
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => void borrar(m.id)}
                        className="text-xs text-suave hover:text-negativo"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-tarjeta">
                    <div
                      className={`h-full rounded-full ${lograda ? 'bg-positivo' : 'bg-acento'}`}
                      style={{ width: `${pct}%` }}
                    />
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
