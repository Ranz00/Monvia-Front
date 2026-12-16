import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, getToken, saveToken } from '../api'
import PasswordInput from '../components/PasswordInput'
import ThemeButton from '../components/ThemeButton'
import { ui } from '../components/ui'

type Props = { mode: 'login' | 'register' }

// una sola pantalla para ingresar y para crear cuenta
export default function Auth({ mode }: Props) {
  const navigate = useNavigate()
  const isRegister = mode === 'register'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // si ya tiene sesión no tiene sentido mostrar el login
  if (getToken()) return <Navigate to="/app" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token } = isRegister
        ? await api.register(name, email, password)
        : await api.login(email, password)
      saveToken(token)
      navigate('/app')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-fondo text-texto">
      <header className="flex items-center justify-between border-b border-borde px-4 py-3">
        <Link to="/" className="font-bold text-acento">
          MonVia
        </Link>
        <ThemeButton />
      </header>

      <main className="mx-auto max-w-sm p-4 pt-12 sm:p-6 sm:pt-16">
        <form onSubmit={handleSubmit} className={`${ui.card} space-y-4 p-6`}>
          <div>
            <h1 className="text-xl font-bold">
              {isRegister ? 'Crear cuenta' : 'Ingresar'}
            </h1>
            <p className="mt-1 text-sm text-suave">
              {isRegister
                ? 'Abre tu billetera en USD, EUR, GBP y BTC.'
                : 'Entra a tu billetera MonVia.'}
            </p>
          </div>

          {isRegister && (
            <label className={ui.label}>
              Nombre
              <input
                className={ui.input}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </label>
          )}

          <label className={ui.label}>
            Correo
            <input
              className={ui.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>

          {/* el botón de ojo va fuera del label para que no forme parte de su texto */}
          <div className={ui.label}>
            <label htmlFor="password">Contraseña</label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={isRegister ? 6 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
            {isRegister && (
              <span className="mt-1 block text-xs">Mínimo 6 caracteres.</span>
            )}
          </div>

          {error && <p className={ui.error}>{error}</p>}

          <button type="submit" disabled={loading} className={`${ui.primaryButton} w-full`}>
            {loading ? 'Un momento…' : isRegister ? 'Crear cuenta' : 'Ingresar'}
          </button>

          <p className="text-center text-sm text-suave">
            {isRegister ? '¿Ya tienes cuenta? ' : '¿No tienes cuenta? '}
            <Link to={isRegister ? '/login' : '/registro'} className="text-acento">
              {isRegister ? 'Ingresa' : 'Créala gratis'}
            </Link>
          </p>
        </form>
      </main>
    </div>
  )
}
