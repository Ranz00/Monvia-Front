// llamada directa a las APIs de IA desde el navegador (el chatbot no tiene acceso al backend).
// Por diseño, este módulo NO importa api.ts, tokens ni saldos:
// el asistente no conoce el dinero de la cuenta ni puede ejecutar transacciones.
// Cadena: Gemini -> Groq -> OpenRouter (gratis) -> DeepSeek -> Claude (opcionales, si hay key).
import { DEMO } from './demo'

export type ChatMessage = {
  role: 'user' | 'model'
  text: string
}

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY?.trim() ?? ''
const GEMINI_MODEL =
  import.meta.env.VITE_GEMINI_MODEL?.trim() || 'gemini-2.5-flash'

// respaldos gratis: se usan solo si su key está cargada en el .env del front
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY?.trim() ?? ''
const GROQ_MODEL = import.meta.env.VITE_GROQ_MODEL?.trim() || 'openai/gpt-oss-120b'
const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY?.trim() ?? ''
const OPENROUTER_MODEL =
  import.meta.env.VITE_OPENROUTER_MODEL?.trim() || 'z-ai/glm-5.3:free'

// respaldos pagos de la planilla: sin key y modelo no se usan
const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY?.trim() ?? ''
const DEEPSEEK_MODEL = import.meta.env.VITE_DEEPSEEK_MODEL?.trim() || ''
const ANTHROPIC_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY?.trim() ?? ''
const ANTHROPIC_MODEL = import.meta.env.VITE_ANTHROPIC_MODEL?.trim() || ''

// si un proveedor tarda demasiado se pasa al siguiente
const TIMEOUT_MS = 20000

// instrucciones fijas para limitar el alcance del asistente
const SYSTEM_INSTRUCTION = `Eres el asistente virtual de MonVia, una billetera virtual multimoneda de práctica.
Información sobre MonVia que sí conoces:
- Monedas soportadas: USD (Dólar estadounidense), EUR (Euro), GBP (Libra esterlina) y BTC (Bitcoin).
- Funciones disponibles en el menú de la billetera:
  1. Inicio: muestra los saldos por moneda, el total aproximado en USD, la distribución y los últimos movimientos.
  2. Depositar (/app/depositar): permite cargar dinero simulado en la moneda elegida.
  3. Intercambiar (/app/intercambiar): permite cambiar parte de una moneda a otra con cotizaciones reales (CurrencyFreaks y Frankfurter). Los botones Comprar (USD a otra moneda) y Vender (otra moneda a USD) son atajos.
  4. Transferir (/app/transferir): permite enviar saldo de tu billetera a otro usuario de MonVia solo con su correo, en la misma moneda.
  5. Metas (/app/metas): permite crear metas de ahorro por moneda; el avance se calcula con el saldo actual de esa moneda.
  6. Alertas (/app/alertas): permite avisar cuando una tasa llega a un valor; se revisan al abrir esa sección.
- Es una aplicación de práctica con fondos simulados (no hay dinero real ni tarjetas).

Reglas estrictas que SIEMPRE debes cumplir:
1. NO tienes acceso a la cuenta del usuario, ni a sus saldos, dinero, historial ni correo. Si te preguntan cuánto dinero tienen o por sus movimientos, responde que por privacidad y seguridad no puedes consultar los saldos ni datos de la cuenta, y sugiere revisarlos en la sección "Inicio".
2. NO puedes realizar, confirmar ni ejecutar depósitos, intercambios, transferencias ni ningún tipo de transacción. Si te piden hacer una operación, aclara que no puedes ejecutar transacciones y explícales cómo hacerla manualmente desde "Depositar", "Intercambiar" o "Transferir".
3. Responde siempre en español, de forma clara, breve y amable.`

// respuesta simulada cuando se corre en modo demo sin keys configuradas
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
    return 'MonVia trabaja con USD, EUR, GBP y BTC, usando cotizaciones reales para los intercambios. Todos los fondos son simulados.'
  }

  return 'Estoy en modo demo local (sin keys de IA configuradas). Puedo orientarte sobre cómo usar MonVia, sus monedas (USD, EUR, GBP, BTC) y sus secciones, pero no tengo acceso a tus saldos ni puedo hacer transacciones.'
}

async function llamarGemini(historial: ChatMessage[]) {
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
    signal: AbortSignal.timeout(TIMEOUT_MS),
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

  return respuesta as string
}

// proveedores con formato OpenAI (Groq, OpenRouter y DeepSeek)
async function llamarCompatible(
  nombre: string,
  url: string,
  key: string,
  model: string,
  historial: ChatMessage[],
) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION },
        ...historial.map((m) => ({
          role: m.role === 'model' ? 'assistant' : 'user',
          content: m.text,
        })),
      ],
      temperature: 0.4,
      max_tokens: 512,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const mensajeApi = data?.error?.message
    throw new Error(mensajeApi || `${nombre} respondió con error ${res.status}`)
  }

  const respuesta = data?.choices?.[0]?.message?.content?.trim()
  if (!respuesta) {
    throw new Error(`${nombre} no devolvió texto en la respuesta.`)
  }

  return respuesta as string
}

async function llamarClaude(historial: ChatMessage[]) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      // la API de Anthropic pide este header para llamadas directas desde el navegador
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 512,
      system: SYSTEM_INSTRUCTION,
      messages: historial.map((m) => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.text,
      })),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    const mensajeApi = data?.error?.message
    throw new Error(mensajeApi || `Claude respondió con error ${res.status}`)
  }

  const respuesta = (data?.content ?? [])
    .map((p: { text?: string }) => p.text ?? '')
    .join('')
    .trim()

  if (!respuesta) {
    throw new Error('Claude no devolvió texto en la respuesta.')
  }

  return respuesta as string
}

export function geminiConfigurado() {
  return Boolean(
    GEMINI_API_KEY ||
      GROQ_API_KEY ||
      OPENROUTER_API_KEY ||
      (DEEPSEEK_API_KEY && DEEPSEEK_MODEL) ||
      (ANTHROPIC_API_KEY && ANTHROPIC_MODEL),
  )
}

export async function enviarMensajeGemini(
  historial: ChatMessage[],
): Promise<string> {
  const ultimo = historial.at(-1)?.text ?? ''

  // cada proveedor se prueba en orden; si falla (cuota, red, timeout) pasa al siguiente
  const proveedores: { nombre: string; enviar: () => Promise<string> }[] = []
  if (GEMINI_API_KEY) {
    proveedores.push({ nombre: 'Gemini', enviar: () => llamarGemini(historial) })
  }
  if (GROQ_API_KEY) {
    proveedores.push({
      nombre: 'Groq',
      enviar: () =>
        llamarCompatible(
          'Groq',
          'https://api.groq.com/openai/v1/chat/completions',
          GROQ_API_KEY,
          GROQ_MODEL,
          historial,
        ),
    })
  }
  if (OPENROUTER_API_KEY) {
    proveedores.push({
      nombre: 'OpenRouter',
      enviar: () =>
        llamarCompatible(
          'OpenRouter',
          'https://openrouter.ai/api/v1/chat/completions',
          OPENROUTER_API_KEY,
          OPENROUTER_MODEL,
          historial,
        ),
    })
  }
  if (DEEPSEEK_API_KEY && DEEPSEEK_MODEL) {
    proveedores.push({
      nombre: 'DeepSeek',
      enviar: () =>
        llamarCompatible(
          'DeepSeek',
          'https://api.deepseek.com/chat/completions',
          DEEPSEEK_API_KEY,
          DEEPSEEK_MODEL,
          historial,
        ),
    })
  }
  if (ANTHROPIC_API_KEY && ANTHROPIC_MODEL) {
    proveedores.push({ nombre: 'Claude', enviar: () => llamarClaude(historial) })
  }

  if (!proveedores.length) {
    if (DEMO) return respuestaDemo(ultimo)
    throw new Error(
      'Falta configurar una key del asistente en el archivo .env del frontend (VITE_GEMINI_API_KEY, VITE_GROQ_API_KEY o VITE_OPENROUTER_API_KEY).',
    )
  }

  let ultimoError: unknown
  for (const proveedor of proveedores) {
    try {
      return await proveedor.enviar()
    } catch (err) {
      ultimoError = err
    }
  }

  throw new Error(
    ultimoError instanceof Error
      ? ultimoError.message
      : 'No se pudo obtener respuesta del asistente.',
  )
}
