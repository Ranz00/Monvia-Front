import type { ReactNode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api'
import Deposit from './Deposit'
import Exchange from './Exchange'
import Transfer from './Transfer'

// la API se simula: estos tests no llaman al backend
vi.mock('../api', () => ({
  api: {
    me: vi.fn(),
    rate: vi.fn(),
    deposit: vi.fn(),
    swap: vi.fn(),
    transfer: vi.fn(),
  },
}))

const saldos = [
  { currency: 'USD', name: 'Dólar', decimals: 2, amount: '1000' },
  { currency: 'EUR', name: 'Euro', decimals: 2, amount: '0' },
]

function renderizar(pagina: ReactNode) {
  render(<MemoryRouter>{pagina}</MemoryRouter>)
}

describe('Confirmación y avisos en las operaciones', () => {
  beforeEach(() => {
    vi.mocked(api.me).mockResolvedValue({ user: { id: '1', name: 'Ana', email: 'a@a.com' }, balances: saldos })
    vi.mocked(api.rate).mockResolvedValue({ date: '2026-12-13', base: 'USD', quote: 'EUR', rate: 0.9 })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('Depositar pide confirmación y no deposita hasta confirmar', async () => {
    const user = userEvent.setup()
    vi.mocked(api.deposit).mockResolvedValue({ currency: 'USD', amount: '100' })
    renderizar(<Deposit />)

    await user.type(await screen.findByPlaceholderText('100,00'), '100')
    await user.click(screen.getByRole('button', { name: 'Depositar' }))

    expect(screen.getByRole('dialog')).toHaveTextContent('¿Seguro que deseas realizar esta operación?')
    expect(api.deposit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(api.deposit).toHaveBeenCalledWith('USD', '100')
    expect(await screen.findByRole('status')).toHaveTextContent('Depositaste 100,00 USD.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Cancelar cierra la confirmación sin depositar', async () => {
    const user = userEvent.setup()
    renderizar(<Deposit />)

    await user.type(await screen.findByPlaceholderText('100,00'), '50')
    await user.click(screen.getByRole('button', { name: 'Depositar' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.deposit).not.toHaveBeenCalled()
  })

  it('muestra un aviso de error si la API falla', async () => {
    const user = userEvent.setup()
    vi.mocked(api.deposit).mockRejectedValue(new Error('No se pudo conectar con el servidor'))
    renderizar(<Deposit />)

    await user.type(await screen.findByPlaceholderText('100,00'), '100')
    await user.click(screen.getByRole('button', { name: 'Depositar' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor')
  })

  it('un monto inválido avisa el error sin pedir confirmación', async () => {
    const user = userEvent.setup()
    renderizar(<Deposit />)

    await screen.findByPlaceholderText('100,00')
    await user.click(screen.getByRole('button', { name: 'Depositar' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Escribe un monto válido')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('Intercambiar pide confirmación antes de hacer el swap', async () => {
    const user = userEvent.setup()
    vi.mocked(api.swap).mockResolvedValue({ from: 'USD', to: 'EUR', amount: '500', converted: '450', rate: 0.9 })
    renderizar(<Exchange />)

    await user.type(await screen.findByPlaceholderText('500,00'), '500')
    await user.click(screen.getByRole('button', { name: 'Intercambiar' }))

    expect(screen.getByRole('dialog')).toHaveTextContent('Cambiar 500,00 USD a EUR.')
    expect(api.swap).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(api.swap).toHaveBeenCalledWith('USD', 'EUR', '500')
    expect(await screen.findByRole('status')).toHaveTextContent('Cambiaste 500,00 USD por 450,00 EUR.')
  })

  async function completarTransferencia(correo: string, monto: string) {
    const user = userEvent.setup()
    renderizar(<Transfer />)
    await screen.findByText(/Disponible: 1.000,00 USD/)
    if (correo) await user.type(screen.getByLabelText('Correo del destinatario'), correo)
    if (monto) await user.type(screen.getByPlaceholderText('100,00'), monto)
    await user.click(screen.getByRole('button', { name: 'Transferir' }))
    return user
  }

  it('Transferir pide confirmación con monto y destinatario antes de enviar', async () => {
    vi.mocked(api.transfer).mockResolvedValue({ transactionId: '9', currency: 'USD', amount: '250.50', to: 'beto@mail.com' })
    const user = await completarTransferencia('Beto@Mail.com', '250,50')

    expect(screen.getByRole('dialog')).toHaveTextContent('Transferir 250,50 USD a beto@mail.com.')
    expect(api.transfer).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(api.transfer).toHaveBeenCalledWith('beto@mail.com', 'USD', '250.50')
    expect(await screen.findByRole('status')).toHaveTextContent('Transferiste 250,50 USD a beto@mail.com.')
  })

  it.each([
    ['sin correo', '', '10', 'Escribe un correo válido'],
    ['con un correo mal escrito', 'beto@mail', '10', 'Escribe un correo válido'],
    ['al propio correo', 'A@a.com', '10', 'No puedes transferirte a ti mismo'],
    ['sin monto', 'beto@mail.com', '', 'Escribe un monto válido'],
    ['con más de lo disponible', 'beto@mail.com', '1000,01', 'Saldo insuficiente'],
  ])('no deja transferir %s', async (_caso, correo, monto, mensaje) => {
    await completarTransferencia(correo, monto)

    expect(screen.getByRole('alert')).toHaveTextContent(mensaje)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(api.transfer).not.toHaveBeenCalled()
  })

  it('Transferir avisa si el destinatario no existe y conserva lo escrito', async () => {
    vi.mocked(api.transfer).mockRejectedValue(new Error('No existe una cuenta con ese correo'))
    const user = await completarTransferencia('nadie@mail.com', '10')
    await user.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No existe una cuenta con ese correo')
    expect(screen.getByLabelText('Correo del destinatario')).toHaveValue('nadie@mail.com')
  })
})
