import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getToken, type Rates } from '../api'
import ThemeButton from '../components/ThemeButton'
import Ticker from '../components/Ticker'
import { ui } from '../components/ui'
import { currencyColors, formatAmount, fuenteTasas } from '../format'

// las 3 funciones de la billetera
const funciones = [
  {
    icono: '🏦',
    titulo: 'Depósito',
    texto: 'Carga dinero en la moneda que elijas: dólares, euros, libras o bitcoin.',
    disponible: true,
  },
  {
    icono: '💱',
    titulo: 'Intercambio',
    texto:
      'Pasa parte de una moneda a otra. Si tienes 1.000 USD, cambia 500 a euros y quédate con las dos.',
    disponible: true,
  },
  {
    icono: '💸',
    titulo: 'Transferencia',
    texto: 'Envía dinero a otro usuario de MonVia solo con su correo.',
    disponible: true,
  },
]

const beneficios = [
  {
    titulo: 'Varias monedas, una billetera',
    texto: 'Un saldo separado para USD, EUR, GBP y BTC, siempre a la vista.',
  },
  {
    titulo: 'Cotizaciones reales',
    texto: 'Los intercambios usan la cotización del día (CurrencyFreaks y Frankfurter) y antes de confirmar ves cuánto recibes.',
  },
  {
    titulo: 'Historial de movimientos',
    texto: 'Cada depósito e intercambio queda registrado con su fecha y la tasa aplicada.',
  },
  {
    titulo: 'Sin riesgo',
    texto: 'Es una billetera de práctica: el dinero es simulado, no hay tarjetas ni pagos reales.',
  },
]

// ancho del contenido: los fondos ocupan toda la pantalla, el texto queda centrado
const contenedor = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'

export default function Home() {
  const logueado = Boolean(getToken())
  const [rates, setRates] = useState<Rates | null>(null)

  // cotizaciones reales para la tarjeta de muestra; si fallan, no se muestran
  useEffect(() => {
    api.rates('USD').then(setRates).catch(() => setRates(null))
  }, [])

  return (
    <div className="min-h-screen bg-fondo text-texto">
      <header className="flex items-center justify-between gap-3 border-b border-borde px-4 py-3">
        <span className="font-bold text-acento">MonVia</span>
        <div className="flex items-center gap-2">
          <ThemeButton />
          {logueado ? (
            <Link to="/app" className={ui.primaryButton}>
              Ir a mi billetera
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg border border-borde px-3 py-1.5 text-sm text-suave hover:text-texto"
              >
                Ingresar
              </Link>
              <Link to="/registro" className={`${ui.primaryButton} hidden sm:inline-block`}>
                Crear cuenta
              </Link>
            </>
          )}
        </div>
      </header>

      <Ticker />

      <main>
        {/* bienvenida: ocupa todo el ancho, con brillos suaves de los colores del tema */}
        <section className="relative overflow-hidden border-b border-borde">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(40rem 26rem at 12% 20%, color-mix(in srgb, var(--color-acento) 16%, transparent), transparent 70%),' +
                'radial-gradient(36rem 26rem at 88% 85%, color-mix(in srgb, var(--color-positivo) 13%, transparent), transparent 70%)',
            }}
          />

          <div className={`${contenedor} relative grid items-center gap-10 py-12 lg:grid-cols-[1fr_30rem] lg:py-20`}>
            <div>
              <p className="text-sm text-acento">Billetera virtual multimoneda</p>
              <h1 className="mt-2 text-3xl font-bold sm:text-4xl lg:text-5xl lg:leading-tight">
                Tu dinero en varias monedas, en un solo lugar
              </h1>
              <p className="mt-4 max-w-xl text-suave lg:text-lg">
                Deposita, guarda e intercambia dólares, euros, libras y bitcoin con
                cotizaciones reales. Crea tu cuenta en un minuto y prueba MonVia con
                dinero simulado.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Link to={logueado ? '/app' : '/registro'} className={ui.primaryButton}>
                  {logueado ? 'Ir a mi billetera' : 'Crear mi billetera'}
                </Link>
                {!logueado && (
                  <Link to="/login" className={ui.secondaryButton}>
                    Ya tengo cuenta
                  </Link>
                )}
              </div>

              {/* las monedas disponibles, con su color */}
              <ul className="mt-8 flex flex-wrap gap-2">
                {Object.entries(currencyColors).map(([code, color]) => (
                  <li
                    key={code}
                    className="flex items-center gap-2 rounded-full border border-borde bg-tarjeta px-3 py-1 text-xs text-suave"
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
                    {code}
                  </li>
                ))}
              </ul>
            </div>

            {/* tarjeta de muestra con el mismo degradado del dashboard */}
            <div
              className="flex aspect-[1.586] flex-col justify-between rounded-2xl p-6 text-[#06251a] shadow-2xl shadow-black/30"
              style={{ background: 'linear-gradient(120deg,#4ade80,#22d3ee 55%,#60a5fa)' }}
            >
              <div className="flex items-start justify-between">
                <span className="text-lg font-bold tracking-wide">MonVia</span>
                <span className="text-xs opacity-70">Cotizaciones de hoy</span>
              </div>

              {rates ? (
                <ul className="space-y-1.5">
                  {Object.entries(rates.rates).map(([code, rate]) => (
                    <li key={code} className="flex justify-between">
                      <span>1 {code}</span>
                      {/* la API da USD -> X, acá mostramos X -> USD */}
                      <span className="font-semibold">
                        US$ {formatAmount(1 / rate, code === 'BTC' ? 0 : 4)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm opacity-70">USD · EUR · GBP · BTC</p>
              )}

              <p className="text-xs opacity-70">
                {rates?.date ? `${fuenteTasas()} · ${rates.date}` : 'Fondos simulados'}
              </p>
            </div>
          </div>
        </section>

        {/* las 3 funciones */}
        <section className={`${contenedor} py-12 lg:py-16`}>
          <h2 className="text-xl font-bold lg:text-2xl">Qué puedes hacer</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {funciones.map((f) => (
              <div key={f.titulo} className={`${ui.card} lg:p-6`}>
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-fondo text-lg">
                    {f.icono}
                  </span>
                  {!f.disponible && (
                    <span className="rounded-full border border-borde px-2 py-0.5 text-xs text-suave">
                      Próximamente
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-semibold">{f.titulo}</h3>
                <p className="mt-1 text-sm text-suave">{f.texto}</p>
              </div>
            ))}
          </div>
        </section>

        {/* banner promocional de borde a borde, con el degradado de la tarjeta */}
        <section
          className="text-[#06251a]"
          style={{ background: 'linear-gradient(120deg,#4ade80,#22d3ee 55%,#60a5fa)' }}
        >
          <div className={`${contenedor} flex flex-col items-start gap-6 py-10 md:flex-row md:items-center md:justify-between lg:py-12`}>
            <div>
              <p className="text-sm font-semibold opacity-70">Empieza hoy</p>
              <h2 className="mt-1 text-2xl font-bold lg:text-3xl">
                Abre tu billetera gratis, sin tarjeta y sin riesgo
              </h2>
              <p className="mt-2 max-w-2xl opacity-80">
                Practica depósitos e intercambios con dinero simulado y cotizaciones reales.
              </p>
            </div>
            <Link
              to={logueado ? '/app' : '/registro'}
              className="shrink-0 rounded-lg bg-[#06251a] px-5 py-3 text-sm font-semibold text-[#eaf2ff] hover:opacity-90"
            >
              {logueado ? 'Ir a mi billetera' : 'Crear mi billetera'}
            </Link>
          </div>
        </section>

        {/* beneficios */}
        <section className={`${contenedor} py-12 lg:py-16`}>
          <h2 className="text-xl font-bold lg:text-2xl">Por qué MonVia</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {beneficios.map((b, i) => (
              <div key={b.titulo} className={`${ui.card} lg:p-6`}>
                <span
                  className="block h-2 w-2 rounded-full"
                  style={{ background: Object.values(currencyColors)[i] }}
                />
                <h3 className="mt-3 font-semibold">{b.titulo}</h3>
                <p className="mt-1 text-sm text-suave">{b.texto}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-borde px-4 py-6 text-center text-xs text-suave">
        MonVia · Proyecto demo · Todo el dinero es simulado
      </footer>
    </div>
  )
}
