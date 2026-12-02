// datos de ejemplo hasta que exista el backend
const usuario = { nombre: 'Ana' }

const saldos = [
  { codigo: 'USD', monto: '2450.00' },
  { codigo: 'EUR', monto: '820.00' },
  { codigo: 'GBP', monto: '340.00' },
  { codigo: 'BTC', monto: '0.01500000' },
]

// tasas de ejemplo: 1 unidad = X USD
const tasas: Record<string, number> = { USD: 1, EUR: 1.1, GBP: 1.3, BTC: 80000 }

// un color por moneda, para el punto de la tarjeta y el donut
const colores: Record<string, string> = {
  USD: '#22d3ee',
  EUR: '#60a5fa',
  GBP: '#a78bfa',
  BTC: '#4ade80',
}

const conTasas = saldos.map((s) => ({
  ...s,
  usd: Number(s.monto) * tasas[s.codigo],
}))
const totalNum = conTasas.reduce((acc, s) => acc + s.usd, 0)
const total = totalNum.toFixed(2) // 4994.00

// el donut se arma con un conic-gradient: cada moneda ocupa su porción
let acumulado = 0
const porciones = conTasas
  .map((s) => {
    const desde = (acumulado / totalNum) * 100
    acumulado += s.usd
    return `${colores[s.codigo]} ${desde}% ${(acumulado / totalNum) * 100}%`
  })
  .join(', ')

const cotizaciones = [
  { par: 'EUR/USD', valor: '1.10' },
  { par: 'GBP/USD', valor: '1.30' },
  { par: 'BTC/USD', valor: '80,000.00' },
]

const movimientos = [
  {
    icono: '🛒',
    titulo: 'Compra de BTC',
    detalle: '28/11 · 14:32',
    monto: '-US$ 120.00',
    positivo: false,
  },
  {
    icono: '💱',
    titulo: 'Cambio EUR → USD',
    detalle: '27/11 · 09:15',
    monto: '+US$ 110.00',
    positivo: true,
  },
  {
    icono: '💸',
    titulo: 'Venta de GBP',
    detalle: '26/11 · 18:40',
    monto: '-£ 50.00',
    positivo: false,
  },
  {
    icono: '🏦',
    titulo: 'Depósito simulado',
    detalle: '25/11 · 10:00',
    monto: '+US$ 2,000.00',
    positivo: true,
  },
]

const acciones = ['Comprar', 'Vender', 'Cambiar']

export default function Dashboard() {
  return (
    <main className="mx-auto max-w-5xl space-y-4 p-4 sm:p-6">
      <p className="text-sm text-suave">Hola, {usuario.nombre}</p>

      <section className="grid gap-3 lg:grid-cols-[26rem_1fr]">
        {/* tarjeta con proporción de tarjeta bancaria real */}
        <div
          className="flex aspect-[1.586] flex-col justify-between rounded-2xl p-5 text-[#06251a] shadow-lg shadow-black/30"
          style={{
            background: 'linear-gradient(120deg,#4ade80,#22d3ee 55%,#60a5fa)',
          }}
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
            <p className="mt-3 text-2xl font-bold">US$ {total}</p>
            <p className="text-xs opacity-70">Fondos simulados</p>
          </div>

          <div className="flex items-end justify-between text-sm">
            <span className="tracking-[0.2em]">•••• 4568</span>
            <span className="text-base font-bold italic">VISA</span>
          </div>
        </div>

        {/* acciones al lado de la tarjeta */}
        <div className="rounded-2xl border border-borde bg-tarjeta p-4">
          <h2 className="text-sm font-semibold">Acciones rápidas</h2>
          <div className="mt-3 grid grid-cols-3 gap-2 lg:grid-cols-1">
            {acciones.map((accion) => (
              <button
                key={accion}
                className="rounded-lg border border-borde bg-fondo px-3 py-2 text-sm"
              >
                {accion}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* saldos por moneda */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {conTasas.map((s) => (
          <div
            key={s.codigo}
            className="rounded-2xl border border-borde bg-tarjeta p-4"
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: colores[s.codigo] }}
              />
              <p className="text-sm text-suave">{s.codigo}</p>
            </div>
            <p className="mt-2 text-xl font-semibold">{s.monto}</p>
            <p className="text-xs text-suave">≈ US$ {s.usd.toFixed(2)}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* distribución */}
        <section className="rounded-2xl border border-borde bg-tarjeta p-4">
          <h2 className="text-sm font-semibold">Distribución por moneda</h2>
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
              {conTasas.map((s) => (
                <li key={s.codigo} className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: colores[s.codigo] }}
                  />
                  <span className="text-suave">{s.codigo}</span>
                  <span className="ml-auto">
                    {((s.usd / totalNum) * 100).toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* cotizaciones */}
        <section className="rounded-2xl border border-borde bg-tarjeta p-4">
          <h2 className="text-sm font-semibold">Cotizaciones</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {cotizaciones.map((c) => (
              <li key={c.par} className="flex justify-between">
                <span className="text-suave">{c.par}</span>
                <span className="font-semibold">{c.valor}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-suave">
            Datos de ejemplo · CurrencyFreaks · hace 12 min
          </p>
        </section>
      </div>

      {/* últimos movimientos */}
      <section className="rounded-2xl border border-borde bg-tarjeta p-4">
        <h2 className="text-sm font-semibold">Últimos movimientos</h2>
        <ul className="mt-1 divide-y divide-borde">
          {movimientos.map((m) => (
            <li key={m.titulo} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-fondo">
                {m.icono}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm">{m.titulo}</p>
                <p className="text-xs text-suave">{m.detalle}</p>
              </div>
              <p
                className={`ml-auto text-sm font-semibold ${m.positivo ? 'text-positivo' : ''}`}
              >
                {m.monto}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
