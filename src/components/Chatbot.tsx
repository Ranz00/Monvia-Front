import { useEffect, useRef, useState, type FormEvent } from 'react'
import { DEMO } from '../demo'
import { enviarMensajeGemini, geminiConfigurado, type ChatMessage } from '../gemini'
import { ui } from './ui'

const MENSAJE_BIENVENIDA: ChatMessage = {
  role: 'model',
  text: '¡Hola! Soy el asistente de MonVia. Puedo ayudarte con dudas sobre depósitos, intercambios y monedas (USD, EUR, GBP y BTC). Por seguridad, no conozco tu saldo ni realizo transacciones.',
}

const SUGERENCIAS = [
  '¿Cómo deposito dinero?',
  '¿Cómo funciona el intercambio?',
  '¿Qué monedas acepta MonVia?',
]

// botón flotante y ventana de chat visible en todas las pantallas
export default function Chatbot() {
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState<ChatMessage[]>([MENSAJE_BIENVENIDA])
  const [entrada, setEntrada] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')

  const finListaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (abierto) {
      inputRef.current?.focus()
      finListaRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [abierto, mensajes, cargando])

  useEffect(() => {
    if (!abierto) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAbierto(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [abierto])

  async function enviarTexto(textoBruto: string) {
    const texto = textoBruto.trim()
    if (!texto || cargando) return

    setError('')
    setEntrada('')

    const nuevoHistorial: ChatMessage[] = [...mensajes, { role: 'user', text: texto }]
    setMensajes(nuevoHistorial)
    setCargando(true)

    try {
      // Gemini espera que la conversación enviada empiece con un turno del usuario
      const conversacionParaApi = nuevoHistorial.slice(1)
      const respuesta = await enviarMensajeGemini(conversacionParaApi)
      setMensajes((prev) => [...prev, { role: 'model', text: respuesta }])
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setCargando(false)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    void enviarTexto(entrada)
  }

  function reiniciarChat() {
    setMensajes([MENSAJE_BIENVENIDA])
    setError('')
    setEntrada('')
  }

  const modoTexto = geminiConfigurado()
    ? 'Gemini · Solo consultas'
    : DEMO
      ? 'Modo demo · Sin API key'
      : 'Requiere VITE_GEMINI_API_KEY'

  return (
    <>
      {abierto && (
        <section
          aria-label="Asistente virtual MonVia"
          className="fixed right-4 bottom-20 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-borde bg-tarjeta text-texto shadow-2xl shadow-black/35 sm:right-6 sm:bottom-22"
        >
          {/* encabezado con el degradado característico de MonVia */}
          <header
            className="flex items-center justify-between gap-2 px-4 py-3 text-[#06251a]"
            style={{ background: 'linear-gradient(120deg, #4ade80, #22d3ee 55%, #60a5fa)' }}
          >
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold tracking-wide">Asistente MonVia</h2>
              <p className="truncate text-xs opacity-80">{modoTexto}</p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={reiniciarChat}
                title="Reiniciar conversación"
                className="rounded-lg px-2 py-1 text-xs font-semibold hover:bg-[#06251a]/10"
              >
                Limpiar
              </button>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                aria-label="Cerrar chat"
                title="Cerrar"
                className="grid h-7 w-7 place-items-center rounded-lg text-base font-bold hover:bg-[#06251a]/10"
              >
                ×
              </button>
            </div>
          </header>

          {/* lista de mensajes */}
          <div className="flex h-80 flex-col gap-2.5 overflow-y-auto p-4">
            {mensajes.map((m, i) => {
              const esUsuario = m.role === 'user'
              return (
                <div
                  key={i}
                  className={`flex ${esUsuario ? 'justify-end' : 'justify-start'}`}
                >
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                      esUsuario
                        ? 'rounded-br-sm bg-acento font-medium text-fondo'
                        : 'rounded-bl-sm border border-borde bg-fondo text-texto'
                    }`}
                  >
                    {m.text}
                  </p>
                </div>
              )
            })}

            {mensajes.length === 1 && !cargando && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {SUGERENCIAS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void enviarTexto(s)}
                    className="rounded-full border border-borde bg-fondo px-3 py-1 text-xs text-suave transition-colors hover:border-acento hover:text-texto"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {cargando && (
              <div className="flex justify-start">
                <p className="rounded-2xl rounded-bl-sm border border-borde bg-fondo px-3.5 py-2 text-sm text-suave">
                  Pensando…
                </p>
              </div>
            )}

            {error && <p className={ui.error}>{error}</p>}

            <div ref={finListaRef} />
          </div>

          {/* barra para escribir */}
          <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-borde p-3">
            <input
              ref={inputRef}
              type="text"
              value={entrada}
              onChange={(e) => setEntrada(e.target.value)}
              placeholder="Escribe tu consulta…"
              disabled={cargando}
              className="min-w-0 flex-1 rounded-lg border border-borde bg-fondo px-3 py-2 text-sm text-texto outline-none focus:border-acento disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={cargando || !entrada.trim()}
              className={ui.primaryButton}
            >
              Enviar
            </button>
          </form>
        </section>
      )}

      {/* botón flotante */}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={abierto ? 'Cerrar asistente MonVia' : 'Abrir asistente MonVia'}
        aria-expanded={abierto}
        title={abierto ? 'Cerrar asistente' : 'Asistente MonVia'}
        className="fixed right-4 bottom-4 z-50 flex h-13 w-13 items-center justify-center rounded-full text-[#06251a] shadow-lg shadow-black/35 transition-transform hover:scale-105 active:scale-95 sm:right-6 sm:bottom-6"
        style={{ background: 'linear-gradient(120deg, #4ade80, #22d3ee 55%, #60a5fa)' }}
      >
        {abierto ? (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        ) : (
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <path d="M12 7v4" />
            <path d="M10 9h4" />
          </svg>
        )}
      </button>
    </>
  )
}
