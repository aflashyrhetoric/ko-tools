import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://<user>.github.io/ko-tools/ (GitHub Pages project site)
  base: '/ko-tools/',
  plugins: [react()],
})
