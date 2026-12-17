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

function elegir(campo: 'Desde' | 'Hasta', value: string) {
  fireEvent.change(screen.getByLabelText(campo), { target: { value } })
}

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

  it('muestra una transferencia con el monto una sola vez y sin signo', () => {
    renderizar([
      {
        id: '1',
        type: 'transfer',
        status: 'completed',
        created_at: enDia(2026, 12, 15),
        entries: [
          { currency: 'USD', amount: '-25.00', rate: null },
          { currency: 'USD', amount: '25.00', rate: null },
        ],
      },
    ])
    expect(screen.getByText('Transferencia')).toBeInTheDocument()
    expect(screen.getByText('25,00 USD')).toBeInTheDocument()
  })

  it('no muestra "Ver más movimientos" si hay 5 o menos', () => {
    renderizar(movimientos.slice(0, 5))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(screen.queryByRole('button', { name: /Ver más/ })).not.toBeInTheDocument()
  })

  it('filtra por período con los dos días incluidos y permite quitar el filtro', async () => {
    const user = userEvent.setup()
    // se suma uno el 9/12 y otro el 12/12, fuera del período
    renderizar([deposito(8, enDia(2026, 12, 9)), ...movimientos, deposito(9, enDia(2026, 12, 12))])

    elegir('Desde', '2026-12-10')
    elegir('Hasta', '2026-12-11')
    await user.click(screen.getByRole('button', { name: 'Ver más movimientos (2)' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(7)

    await user.click(screen.getByRole('button', { name: 'Quitar filtro' }))
    expect(screen.getByRole('button', { name: 'Ver más movimientos (4)' })).toBeInTheDocument()
    expect(screen.getByLabelText('Desde')).toHaveValue('')
    expect(screen.getByLabelText('Hasta')).toHaveValue('')
  })

  it('con la misma fecha en los dos campos filtra un solo día, de principio a fin', () => {
    renderizar([
      deposito(1, new Date(2026, 11, 10, 23, 59).toISOString()),
      deposito(2, new Date(2026, 11, 11, 0, 0).toISOString()),
      deposito(3, new Date(2026, 11, 11, 23, 59).toISOString()),
      deposito(4, new Date(2026, 11, 12, 0, 0).toISOString()),
    ])
    elegir('Desde', '2026-12-11')
    elegir('Hasta', '2026-12-11')
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('funciona con una sola de las dos fechas', () => {
    renderizar()
    elegir('Desde', '2026-12-11')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)

    elegir('Desde', '')
    elegir('Hasta', '2026-12-10')
    expect(screen.getAllByRole('listitem')).toHaveLength(4)
  })

  it('avisa si "Desde" es posterior a "Hasta"', () => {
    renderizar()
    elegir('Desde', '2026-12-11')
    elegir('Hasta', '2026-12-10')
    expect(screen.getByRole('alert')).toHaveTextContent('no puede ser posterior')
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('avisa cuando no hay movimientos en el período elegido', () => {
    renderizar()
    elegir('Hasta', '2026-12-01')
    expect(screen.getByText('No hay movimientos en ese período.')).toBeInTheDocument()
  })

  it('filtra por moneda y tipo, y quita los tres filtros juntos', async () => {
    const user = userEvent.setup()
    renderizar([
      ...movimientos,
      {
        id: '8',
        type: 'swap',
        status: 'completed',
        created_at: enDia(2026, 12, 12),
        entries: [
          { currency: 'USD', amount: '-10.00', rate: '0.93' },
          { currency: 'EUR', amount: '9.30', rate: '0.93' },
        ],
      },
    ])

    await user.selectOptions(screen.getByLabelText('Moneda'), 'EUR')
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getByText('Intercambio USD → EUR')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Tipo'), 'deposit')
    expect(screen.getByText('No hay movimientos en ese período.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Quitar filtro' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
  })
})
