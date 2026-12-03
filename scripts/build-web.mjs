// Copie les fichiers de l'appli web dans www/ pour l'empaquetage Android.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons']) {
  cpSync(f, `www/${f}`, { recursive: true });
}
console.log('www/ prêt');
