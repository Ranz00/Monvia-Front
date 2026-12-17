import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import ThemeButton from './ThemeButton'
import { logout } from '../api'

// menú de la billetera: solo las secciones que existen
const secciones = [
  { label: 'Inicio', to: '/app' },
  { label: 'Depositar', to: '/app/depositar' },
  { label: 'Intercambiar', to: '/app/intercambiar' },
  { label: 'Transferir', to: '/app/transferir' },
  { label: 'Metas', to: '/app/metas' },
  { label: 'Alertas', to: '/app/alertas' },
]

export default function Navbar() {
  const navigate = useNavigate()
  const [abierto, setAbierto] = useState(false)

  useEffect(() => {
    if (!abierto) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAbierto(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [abierto])

  function salir() {
    logout()
    navigate('/')
  }

  return (
    <div className="border-b border-borde">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <NavLink to="/" className="font-bold text-acento">
            MonVia
          </NavLink>

          {/* menú horizontal solo en pantallas medianas o grandes */}
          <nav className="hidden gap-1 md:flex">
            {secciones.map((s) => (
              <NavLink
                key={s.to}
                to={s.to}
                end
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-acento/15 text-acento' : 'text-suave hover:text-texto'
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
            className="hidden rounded-lg border border-borde px-3 py-1.5 text-sm text-suave hover:text-texto md:block"
          >
            Salir
          </button>

          {/* botón hamburguesa solo en celular */}
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={abierto}
            className="grid h-9 w-9 place-items-center rounded-lg border border-borde bg-tarjeta text-texto md:hidden"
          >
            {abierto ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* menú desplegable en celular */}
      {abierto && (
        <nav
          aria-label="Menú móvil"
          className="flex flex-col gap-1 border-t border-borde bg-tarjeta px-4 py-3 md:hidden"
        >
          {secciones.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              end
              onClick={() => setAbierto(false)}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-acento/15 font-semibold text-acento' : 'text-suave hover:text-texto'
                }`
              }
            >
              {s.label}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => {
              setAbierto(false)
              salir()
            }}
            className="mt-1 rounded-lg border-t border-borde px-3 pt-3 pb-2 text-left text-sm text-negativo hover:opacity-90"
          >
            Salir
          </button>
        </nav>
      )}
    </div>
  )
}