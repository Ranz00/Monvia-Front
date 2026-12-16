import { useState, type ComponentProps } from 'react'
import { ui } from './ui'

// campo de contraseña con un botón de ojo para mostrar u ocultar lo escrito.
// recibe las mismas props que un <input>, menos el tipo, que lo maneja el botón
export default function PasswordInput(props: Omit<ComponentProps<'input'>, 'type' | 'className'>) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        // "ms-reveal" es el ojo propio de Edge: se oculta para que no aparezcan dos
        className={`${ui.input} pr-11 aria-invalid:border-negativo [&::-ms-reveal]:hidden`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute top-1 right-0 bottom-0 grid w-11 place-items-center rounded-lg text-suave hover:text-texto"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
          {/* la raya aparece cuando la contraseña está a la vista: apretar la oculta */}
          {visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  )
}
