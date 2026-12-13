import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port fixe : les données sont stockées dans le navigateur par adresse,
// changer de port ferait « disparaître » les questions et joueurs enregistrés.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true, open: true },
  preview: { port: 5173, strictPort: true, open: true },
});
