import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { parseAmountInput } from '../format'
import AmountInput from './AmountInput'

// muestra al lado el monto crudo, que es lo que se manda a la API
function Prueba({ decimals = 2 }: { decimals?: number }) {
  const [monto, setMonto] = useState('')
  return (
    <>
      <AmountInput value={monto} onChange={setMonto} decimals={decimals} />
      <output>{monto}</output>
    </>
  )
}

describe('parseAmountInput', () => {
  it.each([
    ['2450,50', '2450.50'],
    ['2.450,50', '2450.50'],
    ['1.000', '1000'],
    ['1.234.567,8', '1234567.8'],
    // con punto decimal no se multiplica el monto por 100
    ['100.50', '100.50'],
    ['0.0015', '0.0015'],
    ['0.001', '0.001'],
    ['1,', '1.'],
    [' 25 ', '25'],
    ['', ''],
  ])('"%s" -> "%s"', (texto, crudo) => {
    expect(parseAmountInput(texto)).toBe(crudo)
  })

  it.each(['abc', '-5', '1,5,5', '1.5,5', '1.2.3', '1e5'])('rechaza "%s"', (texto) => {
    expect(parseAmountInput(texto)).toBeNull()
  })
})

describe('AmountInput', () => {
  afterEach(() => {
    cleanup()
  })

  it('formatea al salir del campo y vuelve al número simple al entrar', async () => {
    const user = userEvent.setup()
    render(<Prueba />)
    const campo = screen.getByRole('textbox')

    await user.type(campo, '2450,55')
    expect(campo).toHaveValue('2450,55')
    await user.tab()
    expect(campo).toHaveValue('2.450,55')
    expect(screen.getByRole('status')).toHaveTextContent('2450.55')

    await user.click(campo)
    expect(campo).toHaveValue('2450,55')
  })

  it('acepta el punto como decimal e ignora las letras', async () => {
    const user = userEvent.setup()
    render(<Prueba />)
    await user.type(screen.getByRole('textbox'), '10a0.50')
    await user.tab()
    expect(screen.getByRole('textbox')).toHaveValue('100,50')
    expect(screen.getByRole('status')).toHaveTextContent('100.50')
  })

  it('acepta un monto pegado con separador de miles', async () => {
    const user = userEvent.setup()
    render(<Prueba />)
    await user.click(screen.getByRole('textbox'))
    await user.paste('12.450,50')
    expect(screen.getByRole('status')).toHaveTextContent('12450.50')
  })

  it('usa los 8 decimales de BTC', async () => {
    const user = userEvent.setup()
    render(<Prueba decimals={8} />)
    await user.type(screen.getByRole('textbox'), '0,0015')
    await user.tab()
    expect(screen.getByRole('textbox')).toHaveValue('0,00150000')
  })

  it('no redondea si hay decimales de más', async () => {
    const user = userEvent.setup()
    render(<Prueba />)
    await user.type(screen.getByRole('textbox'), '10,129')
    await user.tab()
    expect(screen.getByRole('textbox')).toHaveValue('10,129')
  })
})
