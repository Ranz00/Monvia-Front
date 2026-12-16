import { describe, expect, it } from 'vitest'
import { validarRegistro } from './validacion'

const nombre = 'Ana Núñez'
const correo = 'ana@correo.com'
const clave = 'secreta1'

describe('validarRegistro', () => {
  it.each([
    ['datos comunes', nombre, correo, clave],
    ['espacios a los costados', `  ${nombre} `, ` ${correo} `, clave],
    ['los mínimos', 'Al', 'a@b.co', 'a'.repeat(8)],
    ['los máximos', 'a'.repeat(40), `${'a'.repeat(114)}@b.com`, 'a'.repeat(72)],
  ])('acepta %s', (_caso, name, email, password) => {
    expect(validarRegistro(name, email, password)).toEqual({})
  })

  it.each([
    ['nombre de una letra', 'name', 'A', correo, clave],
    ['nombre de 41 letras', 'name', 'a'.repeat(41), correo, clave],
    ['nombre con números', 'name', 'Ana2', correo, clave],
    ['correo sin dominio completo', 'email', nombre, 'ana@correo', clave],
    ['correo de 121 caracteres', 'email', nombre, `${'a'.repeat(115)}@b.com`, clave],
    ['contraseña de 7 caracteres', 'password', nombre, correo, 'a'.repeat(7)],
    ['contraseña de 73 caracteres', 'password', nombre, correo, 'a'.repeat(73)],
  ])('rechaza %s', (_caso, campo, name, email, password) => {
    expect(Object.keys(validarRegistro(name, email, password))).toEqual([campo])
  })
})
