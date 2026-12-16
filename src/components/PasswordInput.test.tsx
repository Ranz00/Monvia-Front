import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import Auth from '../pages/Auth'

// se prueba dentro de las pantallas de ingreso y registro, que son las que lo usan
describe.each([
  { mode: 'login' as const, pantalla: 'ingreso' },
  { mode: 'register' as const, pantalla: 'registro' },
])('Botón para ver la contraseña en $pantalla', ({ mode }) => {
  beforeEach(() => {
    localStorage.clear()
    render(
      <MemoryRouter>
        <Auth mode={mode} />
      </MemoryRouter>,
    )
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('empieza oculta, se muestra y se vuelve a ocultar sin perder lo escrito', async () => {
    const user = userEvent.setup()
    const campo = screen.getByLabelText('Contraseña')
    await user.type(campo, 'secreta1')
    expect(campo).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(campo).toHaveAttribute('type', 'text')
    expect(campo).toHaveValue('secreta1')

    await user.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(campo).toHaveAttribute('type', 'password')
    expect(campo).toHaveValue('secreta1')
  })

  it('apretar el ojo no envía el formulario', async () => {
    const login = vi.spyOn(api, 'login')
    const register = vi.spyOn(api, 'register')
    const user = userEvent.setup()
    if (mode === 'register') await user.type(screen.getByLabelText('Nombre'), 'Ana')
    await user.type(screen.getByLabelText('Correo'), 'ana@correo.com')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta1')

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))

    expect(login).not.toHaveBeenCalled()
    expect(register).not.toHaveBeenCalled()
  })
})
