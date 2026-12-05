// Fonctions propres à l'application Android (Capacitor).
// Dans le navigateur, `isNative` vaut false et rien ici n'est utilisé.
const cap = window.Capacitor;
export const isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
const cache = {};
// Accès à un module natif : enregistré à la demande via Capacitor.registerPlugin.
function plugin(name) {
  if (!cap) return null;
  if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
  if (typeof cap.registerPlugin !== 'function') return null;
  cache[name] = cache[name] || cap.registerPlugin(name);
  return cache[name];
}
const plugins = () => new Proxy({}, { get: (_, name) => plugin(name) });

// Enregistre un fichier puis ouvre la feuille de partage Android
// (Drive, e-mail, Agenda, Fichiers…).
export async function shareFile(name, content) {
  const { Filesystem, Share } = plugins();
  const res = await Filesystem.writeFile({ path: name, data: content, directory: 'CACHE', encoding: 'utf8' });
  await Share.share({ title: name, files: [res.uri], dialogTitle: 'Enregistrer ou partager' });
}

function hashId(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 2000000000 + 10000; // 1000-1999 : partie Éducation
}

function at9(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 9, 0, 0);
}

export async function notificationStatus() {
  const { LocalNotifications } = plugins();
  if (!LocalNotifications) return 'unsupported';
  const p = await LocalNotifications.checkPermissions();
  return p.display;
}

export async function requestNotifications() {
  const { LocalNotifications } = plugins();
  if (!LocalNotifications) return 'unsupported';
  const p = await LocalNotifications.requestPermissions();
  return p.display;
}

// Reprogramme toutes les notifications : J-7, J-1 et jour J à 9 h,
// plus un rappel pour ce qui est en retard. Appelé à chaque modification.
export async function scheduleAll(items, name, now, { addDays, frDate, relLabel, catOf }) {
  const { LocalNotifications } = plugins();
  if (!LocalNotifications) return;
  if ((await notificationStatus()) !== 'granted') return;
  const pending = (await LocalNotifications.getPending()).notifications.filter((n) => n.id < 1000 || n.id >= 2000);
  if (pending.length) await LocalNotifications.cancel({ notifications: pending.map((n) => ({ id: n.id })) });
  const nowTs = Date.now();
  const horizon = addDays(now, 120);
  const list = [];
  for (const it of items) {
    if (it.done || it.kind === 'info' || it.due > horizon) continue;
    const title = `${catOf(it.cat).icon} ${name} : ${it.title}`;
    if (it.due < now) {
      let when = at9(now);
      if (when.getTime() <= nowTs) when = at9(addDays(now, 1));
      list.push({ id: hashId(`${it.key}|late`), title, body: `En retard : prévu le ${frDate(it.due)}`, schedule: { at: when, allowWhileIdle: true } });
      continue;
    }
    for (const [days, label] of [[7, 'Dans 7 jours'], [1, 'Demain'], [0, "C'est aujourd'hui"]]) {
      const d = addDays(it.due, -days);
      const when = at9(d);
      if (when.getTime() <= nowTs) continue;
      list.push({ id: hashId(`${it.key}|${it.due}|${days}`), title, body: days ? `${label} (${frDate(it.due)})` : label, schedule: { at: when, allowWhileIdle: true } });
    }
  }
  // Android limite le nombre d'alarmes par application.
  list.sort((a, b) => a.schedule.at - b.schedule.at);
  if (list.length) await LocalNotifications.schedule({ notifications: list.slice(0, 300) });
}

// Envoie au widget d'écran d'accueil le résumé à afficher.
export async function updateWidget(payload) {
  const w = plugin('JolineWidget');
  if (!w) return;
  await w.update({ data: JSON.stringify(payload) });
}
