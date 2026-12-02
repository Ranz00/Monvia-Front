import { useState } from 'react'
import Navbar from './components/Navbar'
import Dashboard from './pages/Dashboard'

export default function App() {
  const [activa, setActiva] = useState('Inicio')

  // puente: P4 reemplaza esto por el logout de useAuth y la pantalla de login
  function salir() {
    localStorage.removeItem('token')
    setActiva('Salió')
  }

  if (activa === 'Salió') {
    return (
      <div className="grid min-h-screen place-items-center bg-fondo text-texto">
        <p className="text-suave">Sesión cerrada. Acá va el login de P4.</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-fondo text-texto">
      <Navbar activa={activa} onCambiar={setActiva} onSalir={salir} />

      {activa === 'Inicio' ? (
        <Dashboard />
      ) : (
        <p className="p-6 text-suave">
          {activa}: todavía no está en esta entrega.
        </p>
      )}
    </div>
  )
}
