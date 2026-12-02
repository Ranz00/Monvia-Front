import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// el plugin de tailwind va junto al de react
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
