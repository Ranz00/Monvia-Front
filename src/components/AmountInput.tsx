import { useState } from 'react'
import { formatAmount, parseAmountInput, validateAmount } from '../format'
import { ui } from './ui'

type Props = {
  // monto crudo, como lo espera la API: "2450.50"
  value: string
  onChange: (crudo: string) => void
  decimals: number
  placeholder?: string
}

// campo de monto para depósito, intercambio y transferencia:
// mientras se escribe muestra "2450,50" y al salir del campo "2.450,50"
export default function AmountInput({ value, onChange, decimals, placeholder }: Props) {
  const [enfocado, setEnfocado] = useState(false)

  // un monto incompleto o con decimales de más se deja como está: si se
  // formateara, se redondearía y el usuario vería un número distinto al suyo
  const formatear = !enfocado && !validateAmount(value, decimals)

  return (
    <input
      className={ui.input}
      inputMode="decimal"
      autoComplete="off"
      placeholder={placeholder}
      value={formatear ? formatAmount(value, decimals) : value.replace('.', ',')}
      onFocus={() => setEnfocado(true)}
      onBlur={() => setEnfocado(false)}
      onChange={(e) => {
        const crudo = parseAmountInput(e.target.value)
        // si no es un número (letras, dos comas), se ignora la tecla
        if (crudo !== null) onChange(crudo)
      }}
    />
  )
}
