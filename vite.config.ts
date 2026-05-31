import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/gaming-content-os/', // 👈 Usa aquí el nombre que le darás a tu repositorio
});
