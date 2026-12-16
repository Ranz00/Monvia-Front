// reglas del registro: las mismas que aplica el backend en POST /auth/register
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD = 6

export type ErroresRegistro = { name?: string; email?: string; password?: string }

// devuelve un mensaje por cada campo con problemas; si está todo bien, un objeto vacío
export function validarRegistro(name: string, email: string, password: string): ErroresRegistro {
  const errores: ErroresRegistro = {}

  if (!name.trim()) errores.name = 'Escribe tu nombre'

  if (!email.trim()) errores.email = 'Escribe tu correo'
  else if (!EMAIL_REGEX.test(email.trim())) {
    errores.email = 'Escribe un correo válido, por ejemplo nombre@correo.com'
  }

  if (!password) errores.password = 'Escribe una contraseña'
  else if (password.length < MIN_PASSWORD) {
    errores.password = `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`
  }

  return errores
}
