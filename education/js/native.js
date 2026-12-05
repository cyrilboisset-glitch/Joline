// Fonctions propres à l'application Android (Capacitor).
const cap = window.Capacitor;
export const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
const cache = {};
function plugin(name) {
  if (!cap) return null;
  if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
  if (typeof cap.registerPlugin !== 'function') return null;
  cache[name] = cache[name] || cap.registerPlugin(name);
  return cache[name];
}

export async function shareFile(name, content) {
  const res = await plugin('Filesystem').writeFile({ path: name, data: content, directory: 'CACHE', encoding: 'utf8' });
  await plugin('Share').share({ title: name, files: [res.uri], dialogTitle: 'Enregistrer ou partager' });
}

export async function notificationStatus() {
  const n = plugin('LocalNotifications');
  return n ? (await n.checkPermissions()).display : 'unsupported';
}
export async function requestNotifications() {
  const n = plugin('LocalNotifications');
  return n ? (await n.requestPermissions()).display : 'unsupported';
}

// Envoie au widget d'écran d'accueil le résumé du jour.
export async function updateWidget(payload) {
  const w = plugin('EducationWidget');
  if (!w) return;
  await w.update({ data: JSON.stringify(payload) });
}

// Programme une liste de notifications [{ at: Date, title, body }] (remplace les précédentes).
export async function scheduleList(items) {
  const n = plugin('LocalNotifications');
  if (!n || (await notificationStatus()) !== 'granted') return;
  // Plage 1000-1999 réservée à la partie Éducation (la partie Santé a les siennes).
  const pending = (await n.getPending()).notifications.filter((x) => x.id >= 1000 && x.id < 2000);
  if (pending.length) await n.cancel({ notifications: pending.map((x) => ({ id: x.id })) });
  const now = Date.now();
  const list = items.filter((x) => x.at.getTime() > now).sort((a, b) => a.at - b.at).slice(0, 60)
    .map((x, i) => ({ id: 1000 + i, title: x.title, body: x.body, schedule: { at: x.at, allowWhileIdle: true } }));
  if (list.length) await n.schedule({ notifications: list });
}

// Partage plusieurs fichiers binaires (images) : [{ name, data: 'data:image/jpeg;base64,…' }].
export async function shareImages(files, title) {
  const fs = plugin('Filesystem');
  const uris = [];
  for (const f of files) {
    const res = await fs.writeFile({ path: f.name, data: f.data.split(',')[1], directory: 'CACHE' });
    uris.push(res.uri);
  }
  await plugin('Share').share({ title, files: uris, dialogTitle: 'Partager l\'album' });
}
