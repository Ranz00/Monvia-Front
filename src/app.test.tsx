import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import ThemeButton from './components/ThemeButton'
import { formatAmount, validateAmount } from './format'

describe('Pruebas base de MonVia', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  afterEach(() => {
    cleanup()
  })

  // Test 1
  it('1. validateAmount acepta montos positivos válidos', () => {
    expect(validateAmount('100.50', 2)).toBe('')
    expect(validateAmount('0.00150000', 8)).toBe('')
  })

  // Test 2
  it('2. validateAmount rechaza el monto 0', () => {
    expect(validateAmount('0', 2)).toBe('El monto debe ser mayor a 0')
    expect(validateAmount('0.00', 2)).toBe('El monto debe ser mayor a 0')
  })

  // Test 3
  it('3. validateAmount rechaza comas o exceso de decimales', () => {
    expect(validateAmount('10,5', 2)).toContain('Escribe un monto válido')
    expect(validateAmount('10.123', 2)).toContain('hasta 2 decimales')
  })

  // Test 4
  it('4. formatAmount formatea montos con separadores y decimales', () => {
    expect(formatAmount(2450.5, 2)).toBe('2.450,50')
    expect(formatAmount('0.0015', 8)).toBe('0,00150000')
  })

  // Test 5
  it('5. ThemeButton alterna entre modo oscuro y claro', async () => {
    const user = userEvent.setup()
    render(<ThemeButton />)

    const boton = screen.getByRole('button', { name: '☀️' })
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('tema')).toBe('dark')

    await user.click(boton)

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('tema')).toBe('light')
    expect(screen.getByRole('button', { name: '🌙' })).toBeInTheDocument()
  })
})