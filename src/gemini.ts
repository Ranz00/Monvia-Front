// llamada directa a la API de Gemini desde el navegador.
// Por diseño, este módulo NO importa api.ts, tokens ni saldos:
// el asistente no conoce el dinero de la cuenta ni puede ejecutar transacciones.
import { DEMO } from './demo'

export type ChatMessage = {
  role: 'user' | 'model'
  text: string
}

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY?.trim() ?? ''
const GEMINI_MODEL =
  import.meta.env.VITE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash'

// instrucciones fijas para limitar el alcance del asistente
const SYSTEM_INSTRUCTION = `Eres el asistente virtual de MonVia, una billetera virtual multimoneda de práctica.
Información sobre MonVia que sí conoces:
- Monedas soportadas: USD (Dólar estadounidense), EUR (Euro), GBP (Libra esterlina) y BTC (Bitcoin).
- Funciones disponibles en el menú de la billetera:
  1. Inicio: muestra los saldos por moneda, el total aproximado en USD, la distribución y los últimos movimientos.
  2. Depositar (/app/depositar): permite cargar dinero simulado en la moneda elegida.
  3. Intercambiar (/app/intercambiar): permite cambiar parte de una moneda a otra usando cotizaciones reales de Frankfurter.
  4. Transferir (/app/transferir): permite enviar saldo de tu billetera a otro usuario de MonVia solo con su correo, en la misma moneda.
- Es una aplicación de práctica con fondos simulados (no hay dinero real ni tarjetas).

Reglas estrictas que SIEMPRE debes cumplir:
1. NO tienes acceso a la cuenta del usuario, ni a sus saldos, dinero, historial ni correo. Si te preguntan cuánto dinero tienen o por sus movimientos, responde que por privacidad y seguridad no puedes consultar los saldos ni datos de la cuenta, y sugiere revisarlos en la sección "Inicio".
2. NO puedes realizar, confirmar ni ejecutar depósitos, intercambios, transferencias ni ningún tipo de transacción. Si te piden hacer una operación, aclara que no puedes ejecutar transacciones y explícales cómo hacerla manualmente desde "Depositar", "Intercambiar" o "Transferir".
3. Responde siempre en español, de forma clara, breve y amable.`

// respuesta simulada cuando se corre en modo demo sin VITE_GEMINI_API_KEY
function respuestaDemo(pregunta: string): string {
  const texto = pregunta.toLowerCase()

  if (
    /(saldo|cuánto dinero|cuanto dinero|balance|tengo en|mi cuenta|movimiento)/.test(
      texto,
    )
  ) {
    return 'Por seguridad no tengo acceso a tus saldos, movimientos ni datos de cuenta. Puedes consultar tu dinero disponible directamente en la sección Inicio de tu billetera.'
  }

  if (
    /(deposita|depositar|cargar|intercambia|cambiar|compra|vende|transferi|transacción|transaccion|envía|enviar)/.test(
      texto,
    )
  ) {
    return 'No puedo realizar transacciones ni mover dinero por ti. Para operar manualmente, entra en "Depositar", "Intercambiar" o "Transferir" desde el menú superior de la billetera.'
  }

  if (/(moneda|divisa|btc|bitcoin|usd|eur|gbp)/.test(texto)) {
    return 'MonVia trabaja con USD, EUR, GBP y BTC, usando cotizaciones de Frankfurter para los intercambios. Todos los fondos son simulados.'
  }

  return 'Estoy en modo demo local (sin VITE_GEMINI_API_KEY configurada). Puedo orientarte sobre cómo usar MonVia, sus monedas (USD, EUR, GBP, BTC) y sus secciones, pero no tengo acceso a tus saldos ni puedo hacer transacciones.'
}

export function geminiConfigurado() {
  return Boolean(GEMINI_API_KEY)
}

export async function enviarMensajeGemini(
  historial: ChatMessage[],
): Promise<string> {
  const ultimo = historial.at(-1)?.text ?? ''

  if (!GEMINI_API_KEY) {
    if (DEMO) return respuestaDemo(ultimo)
    throw new Error(
      'Falta configurar VITE_GEMINI_API_KEY en el archivo .env del frontend.',
    )
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL,
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: historial.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 512,
      },
    }),
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const mensajeApi = data?.error?.message
    throw new Error(mensajeApi || `Gemini respondió con error ${res.status}`)
  }

  const respuesta = data?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text ?? '')
    .join('')
    .trim()

  if (!respuesta) {
    throw new Error('Gemini no devolvió texto en la respuesta.')
  }

  return respuesta
}
