import { NavLink, useNavigate } from 'react-router-dom'
import ThemeButton from './ThemeButton'
import { logout } from '../api'

// menú de la billetera: solo las secciones que existen
const secciones = [
  { label: 'Inicio', to: '/app' },
  { label: 'Depositar', to: '/app/depositar' },
  { label: 'Intercambiar', to: '/app/intercambiar' },
]

export default function Navbar() {
  const navigate = useNavigate()

  function salir() {
    logout()
    navigate('/')
  }

  return (
    <header className="flex items-center justify-between gap-3 border-b border-borde px-4 py-3">
      <div className="flex min-w-0 items-center gap-3 sm:gap-6">
        <NavLink to="/" className="font-bold text-acento">
          MonVia
        </NavLink>
        <nav className="flex min-w-0 gap-1 overflow-x-auto">
          {secciones.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              end
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${
                  isActive ? 'bg-acento/15 text-acento' : 'text-suave hover:text-texto'
                }`
              }
            >
              {s.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ThemeButton />
        <button
          onClick={salir}
          className="rounded-lg border border-borde px-3 py-1.5 text-sm text-suave"
        >
          Salir
        </button>
      </div>
    </header>
  )
}
