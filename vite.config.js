import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: process.env.VITE_SITE_BASE === '/' || process.env.CF_PAGES ? '/' : '/ez4dev-source/',
  plugins: [react(), tailwindcss()],
})
