import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the browser calls /api on the Vite server, which forwards it to Django.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8000' } },
});
