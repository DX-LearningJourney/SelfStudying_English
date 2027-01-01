import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const backendHttpTarget = process.env.BACKEND_URL || 'http://localhost:3000';
const backendWsTarget = backendHttpTarget.replace(/^http/, 'ws');

export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: backendHttpTarget,
        changeOrigin: true,
      },
      '/socket.io': {
        target: backendWsTarget,
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
