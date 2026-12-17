# MonVia Frontend

Interfaz de MonVia, una billetera multi-moneda para viajeros. Consume la API del backend para mostrar saldos, movimientos y cotizaciones.

## Stack

- React 19 con TypeScript
- Vite
- Tailwind CSS 4
- React Router

## Requisitos

- Node 20 o superior
- El backend corriendo, o la API de producción

## Puesta en marcha

```bash
npm install
cp .env.example .env
```

Completar `.env`:

```text
VITE_API_URL=http://localhost:3000
VITE_GEMINI_API_KEY=tu_clave_de_gemini
```

`VITE_API_URL` es la URL del backend, sin `/` al final y sin `/api`: el cliente lo agrega. `VITE_GEMINI_API_KEY` es la clave del asistente; si falta, el chat solo responde en modo demo.

```bash
npm run dev
```

La app queda en `http://localhost:5173`.

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `VITE_API_URL` | URL del backend, sin `/` al final y sin `/api` |
| `VITE_GEMINI_API_KEY` | clave de Gemini para el asistente |
| `VITE_GEMINI_MODEL` | modelo de Gemini, `gemini-2.5-flash` por defecto |
| `VITE_GROQ_API_KEY` | opcional: respaldo gratis del chat (Groq) |
| `VITE_GROQ_MODEL` | opcional: `openai/gpt-oss-120b` por defecto |
| `VITE_OPENROUTER_API_KEY` | opcional: respaldo gratis del chat (OpenRouter) |
| `VITE_OPENROUTER_MODEL` | opcional: `z-ai/glm-5.3:free` por defecto |
| `VITE_DEEPSEEK_API_KEY` / `VITE_DEEPSEEK_MODEL` | opcional pago: solo se usa si están las dos |
| `VITE_ANTHROPIC_API_KEY` / `VITE_ANTHROPIC_MODEL` | opcional pago (Claude): solo se usa si están las dos |
| `VITE_DEMO` | `true` para el modo demo sin backend (`.env.demo`) |

El chat prueba los proveedores en orden Gemini → Groq → OpenRouter → DeepSeek → Claude y se saltea los que no tengan key. Las keys del front quedan visibles en el bundle: usar keys dedicadas y gratuitas, y rotarlas después de la demo.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | desarrollo con recarga automática |
| `npm run dev:demo` | corre con datos de prueba en el navegador, sin backend |
| `npm run build` | compila a `dist/` |
| `npm run lint` | revisa el código con ESLint |
| `npm run preview` | sirve la versión compilada |
| `npm test` | corre los tests con Vitest |

## Rutas

| Ruta | Descripción |
| --- | --- |
| `/` | presentación |
| `/login` | ingreso |
| `/registro` | alta de usuario |
| `/app` | billetera, requiere sesión |
| `/app/depositar` | ingreso de fondos |
| `/app/intercambiar` | intercambio entre monedas (botones Comprar y Vender) |
| `/app/transferir` | envío de saldo a otro usuario por correo |
| `/app/metas` | metas de ahorro por moneda |
| `/app/alertas` | alertas cuando una tasa llega a un valor |

## Sesión

El token que devuelve la API se guarda en `localStorage` y se envía en cada pedido protegido. Si la API responde 401, la sesión se cierra y se vuelve al login.

## Deploy

Producción: https://monvia-front.vercel.app

En Vercel, `VITE_API_URL` apunta a `https://monvia-back.onrender.com`. Esa variable se toma al construir: si cambia, hay que redesplegar.

El archivo `vercel.json` reescribe todas las rutas a `index.html`, para que entrar o recargar `/app` o `/login` no devuelva 404.

## Equipo

- Back 1: base de datos, wallet y deploy
- Back 2: autenticación y documentación
- Front 1: dashboard
- Front 2: login, registro y sesión
