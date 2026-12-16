// reglas del registro: las mismas que aplica el backend en POST /auth/register
const NAME_REGEX = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{2,40}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_EMAIL = 120
export const MIN_PASSWORD = 8
const MAX_PASSWORD = 72

export type ErroresRegistro = { name?: string; email?: string; password?: string }

// devuelve un mensaje por cada campo con problemas; si está todo bien, un objeto vacío
export function validarRegistro(name: string, email: string, password: string): ErroresRegistro {
  const errores: ErroresRegistro = {}
  // el backend también quita los espacios de los costados antes de validar
  const nombre = name.trim()
  const correo = email.trim()

  if (!nombre) errores.name = 'Escribe tu nombre'
  else if (!NAME_REGEX.test(nombre)) {
    errores.name = 'El nombre debe tener entre 2 y 40 letras, sin números ni símbolos'
  }

  if (!correo) errores.email = 'Escribe tu correo'
  else if (correo.length > MAX_EMAIL) {
    errores.email = `El correo no puede superar los ${MAX_EMAIL} caracteres`
  } else if (!EMAIL_REGEX.test(correo)) {
    errores.email = 'Escribe un correo válido, por ejemplo nombre@correo.com'
  }

  if (!password) errores.password = 'Escribe una contraseña'
  else if (password.length < MIN_PASSWORD) {
    errores.password = `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres`
  } else if (password.length > MAX_PASSWORD) {
    errores.password = `La contraseña no puede superar los ${MAX_PASSWORD} caracteres`
  }

  return errores
}
