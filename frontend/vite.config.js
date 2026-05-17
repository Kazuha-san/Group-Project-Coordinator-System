import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  envDir: path.resolve(__dirname, '..'),
  server: {
    port: 5173,
    fs: {
      // Allow serving files from project root (one level above frontend)
      allow: [path.resolve(__dirname, '..')],
    },
  },
})
