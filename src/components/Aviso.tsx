import type { ReactNode } from 'react'

// aviso de éxito o error que se muestra debajo del formulario
type Props = {
  tipo: 'exito' | 'error'
  children: ReactNode
}

export default function Aviso({ tipo, children }: Props) {
  const exito = tipo === 'exito'
  return (
    <div
      // "alert" lo anuncia enseguida a lectores de pantalla; "status" espera su turno
      role={exito ? 'status' : 'alert'}
      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
        exito
          ? 'border-positivo/40 bg-positivo/10 text-positivo'
          : 'border-negativo/40 bg-negativo/10 text-negativo'
      }`}
    >
      <span aria-hidden="true">{exito ? '✅' : '⚠️'}</span>
      <div>
        <p className="font-semibold">{exito ? 'Operación exitosa' : 'No se pudo completar'}</p>
        <p>{children}</p>
      </div>
    </div>
  )
}
