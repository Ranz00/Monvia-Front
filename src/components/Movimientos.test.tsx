import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import type { Transaction } from '../api'
import Movimientos from './Movimientos'

// fecha local fija (mediodía) para que el día no cambie según la zona horaria
function enDia(anio: number, mes: number, dia: number, hora = 12) {
  return new Date(anio, mes - 1, dia, hora).toISOString()
}

function deposito(id: number, created_at: string): Transaction {
  return {
    id: String(id),
    type: 'deposit',
    status: 'completed',
    created_at,
    entries: [{ currency: 'USD', amount: String(id), rate: null }],
  }
}

// 7 depósitos: 4 el 10/12 y 3 el 11/12
const movimientos = [
  ...[1, 2, 3, 4].map((n) => deposito(n, enDia(2026, 12, 10, 8 + n))),
  ...[5, 6, 7].map((n) => deposito(n, enDia(2026, 12, 11, 8 + n))),
]

function renderizar(lista = movimientos) {
  render(<Movimientos movimientos={lista} decimalesPorMoneda={{ USD: 2 }} />)
}

describe('Movimientos del dashboard', () => {
  afterEach(() => {
    cleanup()
  })

  it('muestra solo los primeros 5 y despliega el resto con "Ver más movimientos"', async () => {
    const user = userEvent.setup()
    renderizar()

    expect(screen.getAllByRole('listitem')).toHaveLength(5)

    await user.click(screen.getByRole('button', { name: 'Ver más movimientos (2)' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(7)

    await user.click(screen.getByRole('button', { name: 'Ver menos' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
  })

  it('no muestra "Ver más movimientos" si hay 5 o menos', () => {
    renderizar(movimientos.slice(0, 5))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(screen.queryByRole('button', { name: /Ver más/ })).not.toBeInTheDocument()
  })

  it('filtra por un solo día y permite quitar el filtro', async () => {
    const user = userEvent.setup()
    renderizar()

    fireEvent.change(screen.getByLabelText('Filtrar por día'), { target: { value: '2026-12-11' } })
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /Ver más/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Quitar filtro' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
  })

  it('avisa cuando no hay movimientos en el día elegido', () => {
    renderizar()
    fireEvent.change(screen.getByLabelText('Filtrar por día'), { target: { value: '2026-12-01' } })
    expect(screen.getByText('No hay movimientos el 01/12/2026.')).toBeInTheDocument()
  })
})
