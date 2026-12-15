import { useEffect, type ReactNode } from 'react'
import { ui } from './ui'

// ventana que pide confirmar antes de hacer una operación (depósito, intercambio, transferencia)
type Props = {
  abierto: boolean
  // resumen de lo que se va a hacer, ej: "Depositar 100,00 USD"
  children: ReactNode
  onConfirmar: () => void
  onCancelar: () => void
}

export default function ConfirmDialog({ abierto, children, onConfirmar, onCancelar }: Props) {
  // Escape cierra la ventana sin hacer nada
  useEffect(() => {
    if (!abierto) return
    const alPresionar = (e: KeyboardEvent) => e.key === 'Escape' && onCancelar()
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [abierto, onCancelar])

  if (!abierto) return null

  return (
    // el fondo oscuro también cancela al hacer clic afuera
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onClick={onCancelar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-titulo"
        className={`${ui.card} w-full max-w-sm space-y-4 shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-titulo" className="font-semibold">
          ¿Seguro que deseas realizar esta operación?
        </h2>
        <div className="rounded-lg border border-borde bg-fondo p-3 text-sm">{children}</div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancelar} className={ui.secondaryButton}>
            Cancelar
          </button>
          <button type="button" onClick={onConfirmar} className={ui.primaryButton} autoFocus>
            Confirmar
          </button>
        </div>
      </div>
    </div>
  )
}
