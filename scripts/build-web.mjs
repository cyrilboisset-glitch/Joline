// Copie les fichiers de l'appli web dans www/ pour l'empaquetage Android,
// et ajoute le JavaScript de Capacitor qui donne accès aux fonctions natives
// (notifications, partage de fichiers, widgets).
// Une seule appli : la partie Santé (racine) et la partie Éducation (education/).
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons']) {
  cpSync(f, `www/${f}`, { recursive: true });
}
mkdirSync('www/education');
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons']) {
  cpSync(`education/${f}`, `www/education/${f}`, { recursive: true });
}
cpSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/js/capacitor.js');
const inject = (file, src) => {
  const html = readFileSync(file, 'utf8');
  const tag = '<script type="module" src="js/app.js"></script>';
  if (!html.includes(tag)) throw new Error(`balise app.js introuvable dans ${file}`);
  writeFileSync(file, html.replace(tag, `<script src="${src}"></script>\n  ${tag}`));
};
inject('www/index.html', 'js/capacitor.js');
inject('www/education/index.html', '../js/capacitor.js');
console.log('www/ prêt');
