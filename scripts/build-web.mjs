// Copie les fichiers de l'appli web dans www/ pour l'empaquetage Android,
// et ajoute le JavaScript de Capacitor qui donne accès aux fonctions natives
// (notifications, partage de fichiers, widget).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons']) {
  cpSync(f, `www/${f}`, { recursive: true });
}
cpSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/js/capacitor.js');
const html = readFileSync('www/index.html', 'utf8');
const tag = '<script type="module" src="js/app.js"></script>';
if (!html.includes(tag)) throw new Error('balise app.js introuvable dans index.html');
writeFileSync('www/index.html', html.replace(tag, `<script src="js/capacitor.js"></script>\n  ${tag}`));
console.log('www/ prêt');
