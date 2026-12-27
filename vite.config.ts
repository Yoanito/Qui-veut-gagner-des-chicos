import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run standalone` produit un seul fichier HTML (code et styles intégrés)
// qui s'ouvre par double-clic sur n'importe quel PC, sans rien installer.
export default defineConfig(({ mode }) => {
  const standalone = mode === 'standalone';
  return {
    plugins: [react(), ...(standalone ? [viteSingleFile()] : [])],
    base: './',
    publicDir: standalone ? false : 'public',
    build: standalone ? { outDir: 'standalone-build', emptyOutDir: true } : {},
    // Port fixe : les données sont stockées dans le navigateur par adresse,
    // changer de port ferait « disparaître » les questions et joueurs enregistrés.
    server: { port: 5173, strictPort: true, open: true },
    preview: { port: 5173, strictPort: true, open: true },
  };
});
