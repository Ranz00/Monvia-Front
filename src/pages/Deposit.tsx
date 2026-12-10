import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type Balance } from '../api'
import { ui } from '../components/ui'
import { formatAmount, validateAmount } from '../format'

// depósito simulado: el usuario elige moneda y monto, y se suma a su saldo
export default function Deposit() {
  const [saldos, setSaldos] = useState<Balance[]>([])
  const [moneda, setMoneda] = useState('USD')
  const [monto, setMonto] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [enviando, setEnviando] = useState(false)

  function cargarSaldos() {
    return api
      .me()
      .then((me) => setSaldos(me.balances))
      .catch((err: Error) => setError(err.message))
  }

  useEffect(() => {
    cargarSaldos()
  }, [])

  const actual = saldos.find((s) => s.currency === moneda)
  const decimales = actual?.decimals ?? 2

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setExito('')

    const problema = validateAmount(monto, decimales)
    if (problema) return setError(problema)

    setEnviando(true)
    try {
      await api.deposit(moneda, monto)
      setExito(`Depositaste ${formatAmount(monto, decimales)} ${moneda}.`)
      setMonto('')
      await cargarSaldos()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-xl font-bold">Depositar</h1>
        <p className="text-sm text-suave">
          Suma dinero a tu billetera en la moneda que elijas. Es un depósito simulado.
        </p>
      </div>

      <form onSubmit={handleSubmit} className={`${ui.card} space-y-4`}>
        <label className={ui.label}>
          Moneda
          <select
            className={ui.input}
            value={moneda}
            onChange={(e) => {
              setMoneda(e.target.value)
              setError('')
            }}
          >
            {saldos.map((s) => (
              <option key={s.currency} value={s.currency}>
                {s.currency} · {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className={ui.label}>
          Monto
          <input
            className={ui.input}
            inputMode="decimal"
            placeholder={decimales > 2 ? '0.00150000' : '100.00'}
            value={monto}
            onChange={(e) => setMonto(e.target.value.replace(',', '.'))}
          />
          {actual && (
            <span className="mt-1 block text-xs">
              Saldo actual: {formatAmount(actual.amount, decimales)} {moneda}
            </span>
          )}
        </label>

        {error && <p className={ui.error}>{error}</p>}
        {exito && <p className={ui.success}>{exito}</p>}

        <div className="flex gap-2">
          <button type="submit" disabled={enviando || !saldos.length} className={ui.primaryButton}>
            {enviando ? 'Depositando…' : 'Depositar'}
          </button>
          <Link to="/app" className={ui.secondaryButton}>
            Volver
          </Link>
        </div>
      </form>
    </main>
  )
}
