import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// `base` = nombre del repositorio para GitHub Pages
export default defineConfig({
  base: '/ceo-del-dia-direccion/',
  plugins: [react(), tailwindcss()],
  build: { chunkSizeWarningLimit: 900 },
})
