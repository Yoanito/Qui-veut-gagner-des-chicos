// Construit l'application en un seul fichier HTML autonome, dans le dossier
// « standalone/ », avec les fichiers JSON d'exemple à côté.
import { execSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

const out = 'standalone';
execSync('npx vite build --mode standalone', { stdio: 'inherit' });
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
copyFileSync('standalone-build/index.html', `${out}/qui-veut-gagner-des-chicos.html`);
rmSync('standalone-build', { recursive: true, force: true });
copyFileSync('scripts/LISEZ-MOI.txt', `${out}/LISEZ-MOI.txt`);
for (const f of readdirSync('exemples')) copyFileSync(`exemples/${f}`, `${out}/${f}`);
// Les images référencées par chemin (images/…) doivent être à côté du fichier HTML.
if (existsSync('public/images')) {
  cpSync('public/images', `${out}/images`, { recursive: true, filter: (src) => !src.endsWith('.gitkeep') });
}
console.log(`\n✔ Application autonome prête dans le dossier « ${out}/ »`);
