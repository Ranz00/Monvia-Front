import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, type Balance, type Rate } from '../api'
import AmountInput from '../components/AmountInput'
import Aviso from '../components/Aviso'
import ConfirmDialog from '../components/ConfirmDialog'
import { ui } from '../components/ui'
import { formatAmount, fuenteTasas, validateAmount } from '../format'

// intercambio: pasa parte de una moneda a otra con la cotización del backend
// ej: de 1000 USD cambio 500 a EUR -> quedan 500 USD y el equivalente en EUR
export default function Exchange() {
  const [saldos, setSaldos] = useState<Balance[]>([])
  const [desde, setDesde] = useState('USD')
  const [hacia, setHacia] = useState('EUR')
  const [monto, setMonto] = useState('')
  const [tasa, setTasa] = useState<Rate | null>(null)
  const [tasaFallo, setTasaFallo] = useState(false)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)

  function cargarSaldos() {
    return api
      .me()
      .then((me) => setSaldos(me.balances))
      .catch((err: Error) => setError(err.message))
  }

  useEffect(() => {
    cargarSaldos()
  }, [])

  // cada vez que cambia el par se pide la tasa para la vista previa
  useEffect(() => {
    if (desde === hacia) return
    let vigente = true
    api
      .rate(desde, hacia)
      .then((r) => {
        if (vigente) {
          setTasa(r)
          setTasaFallo(false)
        }
      })
      .catch(() => vigente && setTasaFallo(true))
    // si el usuario cambia rápido de moneda, se ignora la respuesta vieja
    return () => {
      vigente = false
    }
  }, [desde, hacia])

  const origen = saldos.find((s) => s.currency === desde)
  const destino = saldos.find((s) => s.currency === hacia)
  const decimalesOrigen = origen?.decimals ?? 2
  const decimalesDestino = destino?.decimals ?? 2

  // la tasa en pantalla solo sirve si es del par elegido
  const tasaActual = tasa && tasa.base === desde && tasa.quote === hacia ? tasa : null
  const montoValido = monto !== '' && !validateAmount(monto, decimalesOrigen)
  const recibes = tasaActual && montoValido ? Number(monto) * tasaActual.rate : null

  function cambiarDesde(code: string) {
    // si elige la misma moneda que el destino, se invierten
    if (code === hacia) setHacia(desde)
    setDesde(code)
    setError('')
  }

  function cambiarHacia(code: string) {
    if (code === desde) setDesde(hacia)
    setHacia(code)
    setError('')
  }

  // atajos de compra y venta: comprar = USD -> moneda, vender = moneda -> USD
  function comprar() {
    setDesde('USD')
    if (hacia === 'USD') setHacia('EUR')
    setError('')
  }

  function vender() {
    setHacia('USD')
    if (desde === 'USD') setDesde('EUR')
    setError('')
  }

  // al apretar "Intercambiar" se valida y se pide confirmación; todavía no se intercambia
  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setExito('')

    const problema = validateAmount(monto, decimalesOrigen)
    if (problema) return setError(problema)
    if (origen && Number(monto) > Number(origen.amount)) return setError('Saldo insuficiente')

    setConfirmando(true)
  }

  function cerrarConfirmacion() {
    setConfirmando(false)
  }

  // recién al confirmar se llama a la API
  async function intercambiar() {
    setConfirmando(false)
    setEnviando(true)
    try {
      const r = await api.swap(desde, hacia, monto)
      setExito(
        `Cambiaste ${formatAmount(r.amount, decimalesOrigen)} ${r.from} por ${formatAmount(r.converted, decimalesDestino)} ${r.to}.`,
      )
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
        <h1 className="text-xl font-bold">Intercambiar</h1>
        <p className="text-sm text-suave">
          Pasa parte de una moneda a otra con la cotización del día.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={comprar} className={ui.secondaryButton}>
            Comprar
          </button>
          <button type="button" onClick={vender} className={ui.secondaryButton}>
            Vender
          </button>
          <span className="text-xs text-suave">
            Comprar: USD → otra moneda · Vender: otra moneda → USD
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={`${ui.card} space-y-4`}>
        <div className="grid grid-cols-2 gap-3">
          <label className={ui.label}>
            Desde
            <select
              className={ui.input}
              value={desde}
              onChange={(e) => cambiarDesde(e.target.value)}
            >
              {saldos.map((s) => (
                <option key={s.currency} value={s.currency}>
                  {s.currency}
                </option>
              ))}
            </select>
          </label>
          <label className={ui.label}>
            Hacia
            <select
              className={ui.input}
              value={hacia}
              onChange={(e) => cambiarHacia(e.target.value)}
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
          Monto en {desde}
          <AmountInput
            value={monto}
            onChange={setMonto}
            decimals={decimalesOrigen}
            placeholder={decimalesOrigen > 2 ? '0,00150000' : '500,00'}
          />
          {origen && (
            <span className="mt-1 block text-xs">
              Disponible: {formatAmount(origen.amount, decimalesOrigen)} {desde}
            </span>
          )}
        </label>

        {/* vista previa */}
        <div className="rounded-lg border border-borde bg-fondo p-3 text-sm">
          {tasaActual ? (
            <>
              <p className="text-suave">
                1 {desde} = {tasaActual.rate.toLocaleString('es-AR', { maximumFractionDigits: 8 })}{' '}
                {hacia}
              </p>
              <p className="mt-1">
                Recibes aprox.{' '}
                <span className="font-semibold text-positivo">
                  {recibes === null ? '—' : `${formatAmount(recibes, decimalesDestino)} ${hacia}`}
                </span>
              </p>
              <p className="mt-1 text-xs text-suave">
                {fuenteTasas()} · {tasaActual.date}. El monto final se calcula al
                confirmar.
              </p>
            </>
          ) : (
            <p className={tasaFallo ? ui.error : 'text-suave'}>
              {tasaFallo ? 'No se pudo obtener la cotización. Intenta de nuevo en un rato.' : 'Buscando cotización…'}
            </p>
          )}
        </div>

        {error && <Aviso tipo="error">{error}</Aviso>}
        {exito && <Aviso tipo="exito">{exito}</Aviso>}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={enviando || !saldos.length}
            className={ui.primaryButton}
          >
            {enviando ? 'Intercambiando…' : 'Intercambiar'}
          </button>
          <Link to="/app" className={ui.secondaryButton}>
            Volver
          </Link>
        </div>
      </form>

      <ConfirmDialog
        abierto={confirmando}
        onConfirmar={intercambiar}
        onCancelar={cerrarConfirmacion}
      >
        <p>
          Cambiar <strong>{monto && formatAmount(monto, decimalesOrigen)} {desde}</strong> a{' '}
          {hacia}.
        </p>
        {recibes !== null && (
          <p className="mt-1 text-suave">
            Recibes aprox. {formatAmount(recibes, decimalesDestino)} {hacia}. El monto final se
            calcula al confirmar.
          </p>
        )}
      </ConfirmDialog>
    </main>
  )
}
