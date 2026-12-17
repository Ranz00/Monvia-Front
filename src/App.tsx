import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { getToken } from './api'
import { DEMO } from './demo'
import Navbar from './components/Navbar'
import Ticker from './components/Ticker'
import Chatbot from './components/Chatbot'
import Home from './pages/Home'
import Auth from './pages/Auth'
import Dashboard from './pages/Dashboard'
import Deposit from './pages/Deposit'
import Exchange from './pages/Exchange'
import Transfer from './pages/Transfer'
import Metas from './pages/Metas'
import Alertas from './pages/Alertas'

// las páginas de la billetera: si no hay sesión, se va al login
function PrivateLayout() {
  // en modo demo /app queda abierta sin login
  if (!DEMO && !getToken()) return <Navigate to="/login" replace />

  return (
    <div className="min-h-screen bg-fondo text-texto">
      {DEMO && (
        <p className="bg-acento/15 px-4 py-1.5 text-center text-xs text-acento">
          Modo demo: datos de prueba guardados en este navegador, sin backend.
        </p>
      )}
      <Navbar />
      <Ticker />
      <Outlet />
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Auth key="login" mode="login" />} />
        <Route path="/registro" element={<Auth key="register" mode="register" />} />

        <Route path="/app" element={<PrivateLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="depositar" element={<Deposit />} />
          <Route path="intercambiar" element={<Exchange />} />
          <Route path="transferir" element={<Transfer />} />
          <Route path="metas" element={<Metas />} />
          <Route path="alertas" element={<Alertas />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Chatbot />
    </BrowserRouter>
  )
}
