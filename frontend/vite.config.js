import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Dev: the frontend talks to the API through a proxy, so the same code works on localhost and from phones on the LAN.
const api = { target: 'http://localhost:5000', changeOrigin: true }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: true, proxy: { '/api': api, '/uploads': api } },
})
