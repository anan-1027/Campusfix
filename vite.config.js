import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Local uploads are stored by the backend; forward them in dev.
      '/uploads': 'http://localhost:8000',
    },
  },
  build: {
    // Keep vendor libraries in separate chunks so the app bundle stays small
    // and long-term caching works better once this is deployed.
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ['recharts'],
          router: ['react-router-dom'],
          icons: ['lucide-react'],
          qr: ['qrcode.react'],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
})
