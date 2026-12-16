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
```

Es la URL del backend, sin `/` al final y sin `/api`: el cliente lo agrega.

```bash
npm run dev
```

La app queda en `http://localhost:5173`.

## Scripts

| Comando            | Qué hace                                               |
| ------------------ | ------------------------------------------------------ |
| `npm run dev`      | desarrollo con recarga automática                      |
| `npm run dev:demo` | corre con datos de prueba en el navegador, sin backend |
| `npm run build`    | compila a `dist/`                                      |
| `npm run lint`     | revisa el código con ESLint                            |
| `npm run preview`  | sirve la versión compilada                             |

## Rutas

| Ruta                | Descripción                              |
| ------------------- | ---------------------------------------- |
| `/`                 | presentación                             |
| `/login`            | ingreso                                  |
| `/registro`         | alta de usuario                          |
| `/app`              | billetera, requiere sesión               |
| `/app/depositar`    | ingreso de fondos                        |
| `/app/intercambiar` | intercambio entre monedas                |
| `/app/transferir`   | envío de saldo a otro usuario por correo |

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
