import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, getToken, saveToken } from '../api'
import PasswordInput from '../components/PasswordInput'
import ThemeButton from '../components/ThemeButton'
import { ui } from '../components/ui'
import { MIN_PASSWORD, validarRegistro } from '../validacion'

type Props = { mode: 'login' | 'register' }

// aria-invalid pinta el borde de rojo cuando el campo tiene un error
const claseInput = `${ui.input} aria-invalid:border-negativo`

// una sola pantalla para ingresar y para crear cuenta
export default function Auth({ mode }: Props) {
  const navigate = useNavigate()
  const isRegister = mode === 'register'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [intentado, setIntentado] = useState(false)

  // los errores aparecen recién al apretar "Crear cuenta" y se van al corregir cada campo
  const errores = isRegister && intentado ? validarRegistro(name, email, password) : {}

  // si ya tiene sesión no tiene sentido mostrar el login
  if (getToken()) return <Navigate to="/app" replace />

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    if (isRegister) {
      setIntentado(true)
      const [primero] = Object.keys(validarRegistro(name, email, password))
      if (primero) {
        // lleva al usuario al primer campo con error
        e.currentTarget.querySelector<HTMLInputElement>(`[name="${primero}"]`)?.focus()
        return
      }
    }

    setLoading(true)
    try {
      const { token } = isRegister
        ? await api.register(name.trim(), email.trim(), password)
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
        <form
          onSubmit={handleSubmit}
          // en el registro los mensajes son propios, no los del navegador
          noValidate={isRegister}
          className={`${ui.card} space-y-4 p-6`}
        >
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
            <div>
              <label className={ui.label}>
                Nombre
                <input
                  className={claseInput}
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  aria-invalid={Boolean(errores.name)}
                  aria-describedby={errores.name ? 'error-name' : undefined}
                />
              </label>
              {errores.name && (
                <p id="error-name" className={`${ui.error} mt-1`}>
                  {errores.name}
                </p>
              )}
            </div>
          )}

          <div>
            <label className={ui.label}>
              Correo
              <input
                className={claseInput}
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                aria-invalid={Boolean(errores.email)}
                aria-describedby={errores.email ? 'error-email' : undefined}
              />
            </label>
            {errores.email && (
              <p id="error-email" className={`${ui.error} mt-1`}>
                {errores.email}
              </p>
            )}
          </div>

          <div>
            {/* el botón de ojo va fuera del label para que no forme parte de su texto */}
            <div className={ui.label}>
              <label htmlFor="password">Contraseña</label>
              <PasswordInput
                id="password"
                name="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                aria-invalid={Boolean(errores.password)}
                aria-describedby={isRegister ? 'ayuda-password' : undefined}
              />
            </div>
            {isRegister && (
              <p
                id="ayuda-password"
                className={errores.password ? `${ui.error} mt-1` : 'mt-1 text-xs text-suave'}
              >
                {errores.password ?? `Mínimo ${MIN_PASSWORD} caracteres.`}
              </p>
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
