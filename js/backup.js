// Sauvegarde automatique, en trois niveaux :
// 1. Fichier quotidien dans Documents/Joline du téléphone (reste après une désinstallation).
// 2. Copie quotidienne en ligne (base Firebase du partage), historique de 30 jours.
// 3. Sauvegarde Android (Google) de l'appli, gérée par le téléphone.
// Chaque sauvegarde contient la partie Santé et la partie Éducation.
import { syncConfig } from './sync.js';

const KEYS = { sante: 'joline-state-v1', education: 'joline-education-v1' };
const STATUS_KEY = 'joline-backup-status';
const KEEP_LOCAL = 10;
const KEEP_CLOUD = 30;

const cap = () => window.Capacitor;
const isNative = () => !!cap()?.isNativePlatform?.();
const plugin = (name) => { const c = cap(); return c ? (c.Plugins?.[name] || c.registerPlugin?.(name)) : null; };
const todayIso = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

export function backupStatus() {
  try { return JSON.parse(localStorage.getItem(STATUS_KEY) || '{}'); } catch { return {}; }
}
function setStatus(part, v) {
  const s = backupStatus();
  s[part] = { ...(s[part] || {}), ...v };
  localStorage.setItem(STATUS_KEY, JSON.stringify(s));
}

export function snapshot() {
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  return { format: 'joline-backup', version: 1, at: new Date().toISOString(), sante: read(KEYS.sante), education: read(KEYS.education) };
}
export const isBackup = (o) => o && o.format === 'joline-backup' && (o.sante || o.education);

// Remplace les données du téléphone par celles d'une sauvegarde.
export function restore(o) {
  if (!isBackup(o)) throw new Error('format');
  if (o.sante) localStorage.setItem(KEYS.sante, JSON.stringify(o.sante));
  if (o.education) localStorage.setItem(KEYS.education, JSON.stringify(o.education));
}

// --- 1. Fichier dans Documents/Joline -------------------------------------
async function writeLocal(json) {
  const fs = plugin('Filesystem');
  const name = `Joline/joline-sauvegarde-${todayIso()}.json`;
  const write = () => fs.writeFile({ path: name, data: json, directory: 'DOCUMENTS', encoding: 'utf8', recursive: true });
  try { await write(); } catch {
    // Android 10 et avant : autorisation d'écrire dans Documents.
    await fs.requestPermissions().catch(() => {});
    await write();
  }
  try {
    const { files } = await fs.readdir({ path: 'Joline', directory: 'DOCUMENTS' });
    const old = files.map((f) => (typeof f === 'string' ? f : f.name)).filter((n) => /^joline-sauvegarde-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().slice(0, -KEEP_LOCAL);
    for (const n of old) await fs.deleteFile({ path: `Joline/${n}`, directory: 'DOCUMENTS' }).catch(() => {});
  } catch { /* nettoyage facultatif */ }
  return `Documents/${name}`;
}

// --- 2. Copie en ligne ----------------------------------------------------
const cloudBase = () => { const c = syncConfig(); return c ? `${c.url}/foyers/${c.id}/backups` : null; };
async function writeCloud(json) {
  const base = cloudBase();
  if (!base) return false;
  const r = await fetch(`${base}/${todayIso()}.json`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ at: Date.now(), by: syncConfig().device, data: json }) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  try {
    const keys = Object.keys((await (await fetch(`${base}.json?shallow=true`)).json()) || {}).sort();
    for (const k of keys.slice(0, -KEEP_CLOUD)) await fetch(`${base}/${k}.json`, { method: 'DELETE' }).catch(() => {});
  } catch { /* nettoyage facultatif */ }
  return true;
}
export async function listCloud() {
  const base = cloudBase();
  if (!base) return [];
  const r = await fetch(`${base}.json?shallow=true`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return Object.keys((await r.json()) || {}).sort().reverse();
}
export async function fetchCloud(date) {
  const r = await fetch(`${cloudBase()}/${date}.json`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const v = await r.json();
  return JSON.parse(v.data);
}

// --- Déclenchement automatique ---------------------------------------------
let running = false;
export async function backupNow() {
  if (running) return backupStatus();
  running = true;
  const json = JSON.stringify(snapshot());
  try {
    if (isNative()) {
      try { const file = await writeLocal(json); setStatus('local', { at: Date.now(), file, error: '' }); } catch (e) { setStatus('local', { error: String(e.message || e) }); }
    }
    if (syncConfig()) {
      try { if (await writeCloud(json)) setStatus('cloud', { at: Date.now(), error: '' }); } catch (e) { setStatus('cloud', { error: String(e.message || e) }); }
    }
  } finally { running = false; }
  return backupStatus();
}
// Au plus toutes les 30 minutes : au démarrage et quand l'appli passe en arrière-plan.
export function autoBackup() {
  const s = backupStatus();
  const last = Math.min(isNative() ? (s.local?.at || 0) : Infinity, syncConfig() ? (s.cloud?.at || 0) : Infinity);
  if (last === Infinity || Date.now() - last < 30 * 60000) return;
  backupNow().catch(() => {});
}
export function startAutoBackup() {
  setTimeout(autoBackup, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) autoBackup(); });
  setInterval(autoBackup, 30 * 60000);
}

// --- Panneau de réglages ----------------------------------------------------
const when = (t) => (t ? new Date(t).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'jamais');
export function backupPanel() {
  const s = backupStatus();
  const lines = [];
  if (isNative()) lines.push(`📁 Sur le téléphone : <b>${when(s.local?.at)}</b>${s.local?.error ? ` <span class="neg">(${s.local.error})</span>` : ''}<br><small class="muted">Documents › Joline, les ${KEEP_LOCAL} derniers jours. Ce dossier reste même si l'appli est désinstallée.</small>`);
  lines.push(syncConfig()
    ? `☁️ En ligne : <b>${when(s.cloud?.at)}</b>${s.cloud?.error ? ` <span class="neg">(${s.cloud.error})</span>` : ''}<br><small class="muted">Une copie par jour, gardée ${KEEP_CLOUD} jours, photos comprises.</small>`
    : '☁️ En ligne : <b>désactivée</b><br><small class="muted">Activez le « Partage entre vos téléphones » : la sauvegarde en ligne fonctionne alors toute seule.</small>');
  lines.push('🤖 Sauvegarde Android (Google) : automatique si elle est activée dans les réglages du téléphone.');
  return `<section class="card backup-card"><h2>🛡️ Sauvegarde automatique</h2>
    ${lines.map((l) => `<p class="small">${l}</p>`).join('')}
    <button class="btn block" data-action="backup-now">💾 Sauvegarder maintenant</button>
    ${syncConfig() ? '<button class="btn ghost block" data-action="backup-cloud-list">☁️ Restaurer une sauvegarde en ligne</button>' : ''}
    <label class="btn ghost block">📂 Restaurer depuis un fichier<input type="file" accept="application/json,.json" data-action="backup-file" hidden></label>
    <div class="backup-list"></div></section>`;
}

export function bindBackupUI({ toast, onRestored }) {
  const confirmRestore = (label) => confirm(`Remplacer toutes les données (santé et éducation) par la sauvegarde ${label} ?\n\nSi le partage est activé, l'autre téléphone sera aussi mis à jour.`);
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    if (a === 'backup-now') {
      toast('Sauvegarde…');
      const s = await backupNow();
      const ok = (!isNative() || (s.local?.at && !s.local.error)) && (!syncConfig() || (s.cloud?.at && !s.cloud.error));
      toast(ok ? 'Sauvegarde faite ✅' : 'Sauvegarde incomplète : voir le détail', 3500);
      onRestored(false);
    }
    if (a === 'backup-cloud-list') {
      const box = el.parentElement.querySelector('.backup-list');
      box.innerHTML = '<p class="small muted">Chargement…</p>';
      try {
        const days = await listCloud();
        box.innerHTML = days.length ? days.map((d) => `<button class="row" data-action="backup-cloud-restore" data-date="${d}"><span class="row-title">${new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span></button>`).join('') : '<p class="small muted">Aucune sauvegarde en ligne pour l\'instant.</p>';
      } catch { box.innerHTML = '<p class="small neg">Impossible de joindre la sauvegarde en ligne.</p>'; }
    }
    if (a === 'backup-cloud-restore') {
      const d = el.dataset.date;
      if (!confirmRestore(`du ${d}`)) return;
      try { restore(await fetchCloud(d)); toast('Sauvegarde restaurée ✅', 3500); onRestored(true); } catch { toast('Restauration impossible'); }
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.action !== 'backup-file' || !el.files[0]) return;
    el.files[0].text().then((t) => {
      const o = JSON.parse(t);
      if (!isBackup(o)) throw new Error('format');
      if (!confirmRestore(`du ${new Date(o.at).toLocaleDateString('fr-FR')}`)) return;
      restore(o); toast('Sauvegarde restaurée ✅', 3500); onRestored(true);
    }).catch(() => toast('Ce fichier n\'est pas une sauvegarde complète Joline'));
    el.value = '';
  });
}
