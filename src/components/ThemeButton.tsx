import { useEffect, useState } from 'react'

// arranca en oscuro y recuerda lo que eligió el usuario
export default function ThemeButton() {
  const [dark, setDark] = useState(
    () => localStorage.getItem('tema') !== 'light',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('tema', dark ? 'dark' : 'light')
  }, [dark])

  return (
    <button
      onClick={() => setDark(!dark)}
      className="rounded-full border border-borde bg-tarjeta px-3 py-1.5 text-lg"
      title={dark ? 'Modo claro' : 'Modo oscuro'}
    >
      {dark ? '☀️' : '🌙'}
    </button>
  )
}
