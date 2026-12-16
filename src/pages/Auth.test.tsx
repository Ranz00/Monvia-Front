import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, saveToken } from '../api'
import Auth from './Auth'

// la API se simula: estos tests no llaman al backend
vi.mock('../api', () => ({
  api: { register: vi.fn(), login: vi.fn() },
  getToken: vi.fn(() => null),
  saveToken: vi.fn(),
}))

const usuario = { id: '1', name: 'Ana', email: 'ana@correo.com' }

function renderizar(mode: 'login' | 'register') {
  render(
    <MemoryRouter>
      <Auth mode={mode} />
    </MemoryRouter>,
  )
}

describe('Validación del registro', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('con el formulario vacío marca los tres campos y no llama a la API', async () => {
    const user = userEvent.setup()
    renderizar('register')
    expect(screen.queryByText('Escribe tu nombre')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(screen.getByText('Escribe tu nombre')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu correo')).toBeInTheDocument()
    expect(screen.getByText('Escribe una contraseña')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveFocus()
    expect(api.register).not.toHaveBeenCalled()
  })

  it('rechaza nombre con solo espacios, correo sin dominio y contraseña corta', async () => {
    const user = userEvent.setup()
    renderizar('register')
    await user.type(screen.getByLabelText('Nombre'), '   ')
    await user.type(screen.getByLabelText('Correo'), 'ana@correo')
    await user.type(screen.getByLabelText('Contraseña'), '1234567')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(screen.getByLabelText('Nombre')).toBeInvalid()
    expect(screen.getByText(/Escribe un correo válido/)).toBeInTheDocument()
    expect(screen.getByText('La contraseña debe tener al menos 8 caracteres')).toBeInTheDocument()
    expect(api.register).not.toHaveBeenCalled()
  })

  it('el mensaje se va al corregir el campo y con todo válido crea la cuenta', async () => {
    const user = userEvent.setup()
    vi.mocked(api.register).mockResolvedValue({ token: 'abc', user: usuario })
    renderizar('register')
    await user.type(screen.getByLabelText('Nombre'), ' Ana ')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta1')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(screen.getByText('Escribe tu correo')).toBeInTheDocument()
    expect(screen.getByLabelText('Correo')).toHaveFocus()

    await user.type(screen.getByLabelText('Correo'), 'ana@correo.com')
    expect(screen.queryByText(/Escribe/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
    expect(api.register).toHaveBeenCalledWith('Ana', 'ana@correo.com', 'secreta1')
    expect(saveToken).toHaveBeenCalledWith('abc')
  })

  it('muestra el error del backend, por ejemplo un correo repetido', async () => {
    const user = userEvent.setup()
    vi.mocked(api.register).mockRejectedValue(new Error('Ya existe una cuenta con ese correo'))
    renderizar('register')
    await user.type(screen.getByLabelText('Nombre'), 'Ana')
    await user.type(screen.getByLabelText('Correo'), 'ana@correo.com')
    await user.type(screen.getByLabelText('Contraseña'), 'secreta1')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText('Ya existe una cuenta con ese correo')).toBeInTheDocument()
  })

  it('el login no exige el mínimo de caracteres', async () => {
    const user = userEvent.setup()
    vi.mocked(api.login).mockResolvedValue({ token: 'abc', user: usuario })
    renderizar('login')
    await user.type(screen.getByLabelText('Correo'), 'ana@correo.com')
    await user.type(screen.getByLabelText('Contraseña'), '123')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(api.login).toHaveBeenCalledWith('ana@correo.com', '123')
  })
})
