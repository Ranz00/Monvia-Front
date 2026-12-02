import ThemeButton from './ThemeButton'

// el menú del documento; las que no existen todavía muestran un aviso 
const secciones = ['Inicio', 'Cambiar', 'Movimientos', 'Cotizaciones']

type Props = {
  activa: string
  onCambiar: (seccion: string) => void
  onSalir: () => void
}

export default function Navbar({ activa, onCambiar, onSalir }: Props) {
  return (
    <header className="flex items-center justify-between gap-3 border-b border-borde px-4 py-3">
      <div className="flex items-center gap-6">
        <span className="font-bold text-acento">MonVia</span>
        <nav className="flex gap-1 overflow-x-auto">
          {secciones.map((s) => (
            <button
              key={s}
              onClick={() => onCambiar(s)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${
                activa === s
                  ? 'bg-acento/15 text-acento'
                  : 'text-suave hover:text-texto'
              }`}
            >
              {s}
            </button>
          ))}
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ThemeButton />
        <button
          onClick={onSalir}
          className="rounded-lg border border-borde px-3 py-1.5 text-sm text-suave"
        >
          Salir
        </button>
      </div>
    </header>
  )
}
