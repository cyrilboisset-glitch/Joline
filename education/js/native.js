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

const MESSAGES = [
  'Quelques minutes d\'éducation aujourd\'hui ? 🐾',
  'Le programme du jour vous attend 🎓',
  'Petite séance, grands progrès ! 🦴',
  'Un peu de rappel et beaucoup de friandises aujourd\'hui 📣',
  'C\'est l\'heure de jouer à apprendre 🧩',
];

// Programme les rappels des 14 prochains jours à l'heure choisie.
export async function scheduleDaily({ time, name, skipToday, todayHint, today, addDays }) {
  const n = plugin('LocalNotifications');
  if (!n || (await notificationStatus()) !== 'granted') return;
  const pending = await n.getPending();
  if (pending.notifications.length) await n.cancel({ notifications: pending.notifications.map((x) => ({ id: x.id })) });
  const [hh, mm] = (time || '18:00').split(':').map(Number);
  const list = [];
  for (let i = 0; i < 14; i++) {
    if (i === 0 && skipToday) continue;
    const [y, m, d] = addDays(today, i).split('-').map(Number);
    const at = new Date(y, m - 1, d, hh, mm, 0);
    if (at.getTime() <= Date.now()) continue;
    const body = i === 0 && todayHint ? `Au programme : ${todayHint}… 🐾` : MESSAGES[(d + i) % MESSAGES.length];
    list.push({ id: 1000 + i, title: `🎓 Éducation de ${name}`, body, schedule: { at, allowWhileIdle: true } });
  }
  if (list.length) await n.schedule({ notifications: list });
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
  const pending = await n.getPending();
  if (pending.notifications.length) await n.cancel({ notifications: pending.notifications.map((x) => ({ id: x.id })) });
  const now = Date.now();
  const list = items.filter((x) => x.at.getTime() > now).sort((a, b) => a.at - b.at).slice(0, 60)
    .map((x, i) => ({ id: 1000 + i, title: x.title, body: x.body, schedule: { at: x.at, allowWhileIdle: true } }));
  if (list.length) await n.schedule({ notifications: list });
}
