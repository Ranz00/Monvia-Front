import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type Balance } from '../api'
import AmountInput from '../components/AmountInput'
import Aviso from '../components/Aviso'
import ConfirmDialog from '../components/ConfirmDialog'
import { ui } from '../components/ui'
import { formatAmount, validateAmount } from '../format'

// misma regla que usa el backend para los correos
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// transferencia: envía saldo a otro usuario de MonVia, en la misma moneda
export default function Transfer() {
  const [saldos, setSaldos] = useState<Balance[]>([])
  const [miCorreo, setMiCorreo] = useState('')
  const [correo, setCorreo] = useState('')
  const [moneda, setMoneda] = useState('USD')
  const [monto, setMonto] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)

  function cargarSaldos() {
    return api
      .me()
      .then((me) => {
        setSaldos(me.balances)
        setMiCorreo(me.user.email)
      })
      .catch((err: Error) => setError(err.message))
  }

  useEffect(() => {
    cargarSaldos()
  }, [])

  const actual = saldos.find((s) => s.currency === moneda)
  const decimales = actual?.decimals ?? 2
  // el backend guarda los correos en minúsculas y sin espacios
  const destinatario = correo.trim().toLowerCase()

  // al apretar "Transferir" se valida y se pide confirmación; todavía no se transfiere
  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setExito('')

    if (!EMAIL_REGEX.test(destinatario)) return setError('Escribe un correo válido')
    if (destinatario === miCorreo.toLowerCase()) {
      return setError('No puedes transferirte a ti mismo')
    }
    const problema = validateAmount(monto, decimales)
    if (problema) return setError(problema)
    if (actual && Number(monto) > Number(actual.amount)) return setError('Saldo insuficiente')

    setConfirmando(true)
  }

  function cerrarConfirmacion() {
    setConfirmando(false)
  }

  // recién al confirmar se llama a la API
  async function transferir() {
    setConfirmando(false)
    setEnviando(true)
    try {
      const r = await api.transfer(destinatario, moneda, monto)
      setExito(`Transferiste ${formatAmount(r.amount, decimales)} ${r.currency} a ${r.to}.`)
      setCorreo('')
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
        <h1 className="text-xl font-bold">Transferir</h1>
        <p className="text-sm text-suave">
          Envía dinero a otro usuario de MonVia solo con su correo.
        </p>
      </div>

      {/* noValidate: los errores se muestran con nuestro aviso, no con el del navegador */}
      <form onSubmit={handleSubmit} noValidate className={`${ui.card} space-y-4`}>
        <label className={ui.label}>
          Correo del destinatario
          <input
            type="email"
            className={ui.input}
            autoComplete="off"
            placeholder="nombre@correo.com"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
          />
        </label>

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
          <AmountInput
            value={monto}
            onChange={setMonto}
            decimals={decimales}
            placeholder={decimales > 2 ? '0,00150000' : '100,00'}
          />
          {actual && (
            <span className="mt-1 block text-xs">
              Disponible: {formatAmount(actual.amount, decimales)} {moneda}
            </span>
          )}
        </label>

        {error && <Aviso tipo="error">{error}</Aviso>}
        {exito && <Aviso tipo="exito">{exito}</Aviso>}

        <div className="flex gap-2">
          <button type="submit" disabled={enviando || !saldos.length} className={ui.primaryButton}>
            {enviando ? 'Transfiriendo…' : 'Transferir'}
          </button>
          <Link to="/app" className={ui.secondaryButton}>
            Volver
          </Link>
        </div>
      </form>

      <ConfirmDialog
        abierto={confirmando}
        onConfirmar={transferir}
        onCancelar={cerrarConfirmacion}
      >
        Transferir <strong>{monto && formatAmount(monto, decimales)} {moneda}</strong> a{' '}
        <strong className="break-all">{destinatario}</strong>.
      </ConfirmDialog>
    </main>
  )
}
