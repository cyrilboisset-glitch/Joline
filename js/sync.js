// Synchronisation entre plusieurs téléphones (le vôtre et celui de votre compagne).
//
// Les données restent d'abord sur le téléphone. Chaque modification est aussi envoyée
// à une base Firebase Realtime Database (gratuite), et chaque téléphone reçoit en direct
// les modifications des autres.
//
// Principe : l'état est découpé en petites « feuilles » (une par donnée), chacune datée.
// En cas de modification sur les deux téléphones, la plus récente gagne, feuille par feuille.
// Les listes où l'on ajoute des éléments (journal, pesées, séances…) sont fusionnées :
// un ajout sur chaque téléphone donne les deux éléments.

const CFG_KEY = 'joline-sync';
const SEP = '~';

// ---------------------------------------------------------------------------
// Configuration partagée par la partie Santé et la partie Éducation
// ---------------------------------------------------------------------------
export function syncConfig(store = globalThis.localStorage) {
  try { return JSON.parse(store.getItem(CFG_KEY) || 'null'); } catch { return null; }
}
function saveConfig(c, store = globalThis.localStorage) {
  if (c) store.setItem(CFG_KEY, JSON.stringify(c)); else store.removeItem(CFG_KEY);
}
function randomId(n = 24) {
  const a = 'abcdefghijkmnpqrstuvwxyz23456789';
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => a[x % a.length]).join('');
}
export function normalizeUrl(u) {
  const s = String(u || '').trim().replace(/\/+$/, '').replace(/\.json$/, '');
  if (!/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(firebaseio\.com|firebasedatabase\.app)$/i.test(s)) throw new Error('url');
  return s;
}
export function shareCode(c = syncConfig()) {
  return c ? `JOLINE1:${btoa(JSON.stringify({ u: c.url, i: c.id }))}` : '';
}
export function parseCode(code) {
  const m = String(code || '').trim().match(/^JOLINE1:([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('code');
  const o = JSON.parse(atob(m[1]));
  return { url: normalizeUrl(o.u), id: String(o.i).replace(/[^a-z0-9]/g, '') };
}
// Crée un partage (premier téléphone) : ce téléphone envoie toutes ses données.
export function createShare(url) {
  const c = { url: normalizeUrl(url), id: randomId(), device: randomId(6), mode: 'create', at: Date.now() };
  saveConfig(c);
  clearMeta();
  return c;
}
// Rejoint un partage (deuxième téléphone) : il reçoit d'abord les données existantes.
export function joinShare(code) {
  const c = { ...parseCode(code), device: randomId(6), mode: 'join', at: Date.now() };
  saveConfig(c);
  clearMeta();
  return c;
}
export function leaveShare() {
  saveConfig(null);
  clearMeta();
}
function clearMeta() {
  for (const k of Object.keys(localStorage)) if (k.startsWith('joline-sync-meta-')) localStorage.removeItem(k);
}

// ---------------------------------------------------------------------------
// Découpage en feuilles
// ---------------------------------------------------------------------------
const enc = (s) => encodeURIComponent(String(s)).replace(/[.~!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
const dec = (s) => decodeURIComponent(s);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function hash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}
const match = (pattern, segs) => {
  const p = pattern.split('.');
  return p.length === segs.length && p.every((x, i) => x === '*' || x === segs[i]);
};

// Transforme l'état en { clé: JSON } ; `sets` : listes fusionnées élément par élément.
export function flatten(state, { sets = [], exclude = [] } = {}) {
  const out = {};
  const walk = (v, segs) => {
    const path = segs.join('.');
    if (exclude.some((e) => path === e || path.startsWith(`${e}.`))) return;
    if (Array.isArray(v) && sets.some((p) => match(p, segs))) {
      out[[...segs, '#_'].map(enc).join(SEP)] = '0'; // la liste existe, même vide
      for (const el of v) {
        const j = JSON.stringify(el);
        const id = isObj(el) && el.id != null ? `i${el.id}` : `h${hash(j)}`;
        out[[...segs, `#${id}`].map(enc).join(SEP)] = j;
      }
      return;
    }
    if (isObj(v) && segs.length < 6) {
      for (const [k, x] of Object.entries(v)) if (x !== undefined) walk(x, [...segs, k]);
      return;
    }
    if (segs.length) out[segs.map(enc).join(SEP)] = JSON.stringify(v ?? null);
  };
  walk(state, []);
  return out;
}

const sortKey = (x) => (isObj(x) ? String(x.date ?? x.start ?? x.t ?? '') : '');
export function unflatten(flat, order = {}) {
  const root = {};
  const sets = new Map();
  for (const [key, j] of Object.entries(flat)) {
    const segs = key.split(SEP).map(dec);
    let o = root;
    for (let i = 0; i < segs.length - 1; i++) {
      const s = segs[i];
      if (segs[i + 1].startsWith('#') && i === segs.length - 2) {
        if (!Array.isArray(o[s])) { o[s] = []; sets.set(o[s], []); }
        if (segs[i + 1] !== '#_') sets.get(o[s]).push([JSON.parse(j), order[key] || 0]);
        o = null;
        break;
      }
      if (!isObj(o[s])) o[s] = {};
      o = o[s];
    }
    if (o) o[segs[segs.length - 1]] = JSON.parse(j);
  }
  for (const [arr, items] of sets) {
    items.sort((a, b) => sortKey(a[0]).localeCompare(sortKey(b[0])) || a[1] - b[1]);
    arr.push(...items.map((x) => x[0]));
  }
  return root;
}

function copyPath(from, to, path) {
  const segs = path.split('.');
  let a = from, b = to;
  for (let i = 0; i < segs.length - 1; i++) {
    if (!isObj(a?.[segs[i]])) return;
    a = a[segs[i]];
    if (!isObj(b[segs[i]])) b[segs[i]] = {};
    b = b[segs[i]];
  }
  const last = segs[segs.length - 1];
  if (a && last in a) b[last] = a[last];
}

// ---------------------------------------------------------------------------
// Moteur de synchronisation d'une partie de l'appli ('sante' ou 'education')
// ---------------------------------------------------------------------------
// opts : { app, getState, applyState(newState), onStatus(status), sets, exclude,
//          transport (pour les tests) }
export function createSync(opts) {
  const { app, getState, applyState, sets = [], exclude = [] } = opts;
  const store = opts.storage || globalThis.localStorage;
  const metaKey = `joline-sync-meta-${app}`;
  const loadMeta = () => { try { return JSON.parse(store.getItem(metaKey) || '{}'); } catch { return {}; } };
  let meta = loadMeta();
  const saveMeta = () => { try { store.setItem(metaKey, JSON.stringify(meta)); } catch { /* plein */ } };
  let es = null, timer = null, ready = false, sending = false, again = false;
  const status = { state: 'off', last: null, error: '' };
  const setStatus = (s, extra = {}) => { Object.assign(status, { state: s }, extra); opts.onStatus?.(status); };
  const cfg = () => syncConfig(store);
  const base = () => { const c = cfg(); return `${c.url}/foyers/${c.id}/${app}/d`; };
  const transport = opts.transport || {
    patch: async (url, body) => {
      const r = await fetch(`${url}.json`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
    },
    get: async (url) => {
      const r = await fetch(`${url}.json`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    },
    listen: (url, handlers) => {
      const s = new EventSource(`${url}.json`);
      s.addEventListener('put', (e) => handlers.put(JSON.parse(e.data)));
      s.addEventListener('patch', (e) => handlers.patch(JSON.parse(e.data)));
      s.addEventListener('cancel', () => handlers.error('Accès refusé : vérifiez les règles de la base'));
      s.onerror = () => handlers.error('');
      s.onopen = () => handlers.open?.();
      return { close: () => s.close() };
    },
  };

  // Envoie les feuilles modifiées depuis le dernier envoi.
  async function push() {
    const c = cfg();
    if (!c || !ready) return;
    if (sending) { again = true; return; }
    const flat = flatten(getState(), { sets, exclude });
    const body = {};
    const now = Date.now();
    for (const [k, j] of Object.entries(flat)) {
      if (!meta[k] || meta[k].h !== j) body[k] = { j, t: Math.max(now, (meta[k]?.t || 0) + 1), by: c.device };
    }
    for (const [k, m] of Object.entries(meta)) {
      if (!(k in flat) && !m.del) body[k] = { d: 1, t: Math.max(now, m.t + 1), by: c.device };
    }
    const keys = Object.keys(body);
    if (!keys.length) { setStatus('ok', { last: status.last || Date.now(), error: '' }); return; }
    sending = true;
    try {
      // Envoi par paquets pour rester sous les limites de taille.
      for (let i = 0; i < keys.length; i += 400) {
        const part = Object.fromEntries(keys.slice(i, i + 400).map((k) => [k, body[k]]));
        await transport.patch(base(), part);
        for (const k of Object.keys(part)) meta[k] = part[k].d ? { t: part[k].t, del: true } : { t: part[k].t, h: part[k].j };
        saveMeta();
      }
      setStatus('ok', { last: Date.now(), error: '' });
    } catch (e) {
      setStatus('offline', { error: String(e.message || e) });
    } finally {
      sending = false;
      if (again) { again = false; schedule(); }
    }
  }
  function schedule(delay = 700) { clearTimeout(timer); timer = setTimeout(push, delay); }

  // Applique des feuilles reçues ; force = adopter tout (téléphone qui rejoint).
  function receive(leaves, force = false) {
    const flat = flatten(getState(), { sets, exclude });
    const order = {};
    let changed = false;
    for (const [k, leaf] of Object.entries(leaves || {})) {
      if (!leaf || typeof leaf !== 'object' || !leaf.t) continue;
      const m = meta[k];
      if (!force && m && leaf.t <= m.t) continue;
      if (leaf.d) {
        meta[k] = { t: leaf.t, del: true };
        if (k in flat) { delete flat[k]; changed = true; }
      } else {
        meta[k] = { t: leaf.t, h: leaf.j };
        order[k] = leaf.t;
        if (flat[k] !== leaf.j) { flat[k] = leaf.j; changed = true; }
      }
    }
    saveMeta();
    if (changed) {
      const old = getState();
      const next = unflatten(flat, order);
      for (const e of exclude) copyPath(old, next, e);
      applyState(next);
    }
    return changed;
  }

  function start() {
    stop();
    meta = loadMeta();
    const c = cfg();
    if (!c) { setStatus('off'); return; }
    ready = false;
    setStatus('connecting');
    let first = true;
    const onFull = (data) => {
      const joining = c.mode === 'join' && !Object.keys(meta).length;
      receive(data || {}, joining);
      if (first) {
        first = false;
        ready = true;
        if (c.mode !== 'linked') { saveConfig({ ...c, mode: 'linked' }, store); }
        push();
      }
      setStatus('ok', { last: Date.now(), error: '' });
    };
    es = transport.listen(base(), {
      put: ({ path, data }) => {
        if (path === '/') onFull(data);
        else {
          const segs = path.split('/').filter(Boolean);
          if (segs.length === 1) receive({ [segs[0]]: data });
          else transport.get(base()).then((all) => receive(all || {})).catch(() => {});
        }
      },
      patch: ({ path, data }) => {
        if (path === '/') receive(data);
        else transport.get(base()).then((all) => receive(all || {})).catch(() => {});
      },
      error: (msg) => setStatus(msg ? 'error' : 'offline', { error: msg }),
      open: () => { if (ready) setStatus('ok'); },
    });
  }
  function stop() { es?.close(); es = null; ready = false; }

  return { start, stop, push: () => schedule(), pushNow: push, receive, status, get ready() { return ready; } };
}

// ---------------------------------------------------------------------------
// Panneau de réglages commun (HTML + actions)
// ---------------------------------------------------------------------------
const escH = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function statusText(st) {
  if (!syncConfig()) return 'Non relié';
  if (st.state === 'ok') return `🟢 Relié · à jour${st.last ? ` (${new Date(st.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })})` : ''}`;
  if (st.state === 'connecting') return '🟡 Connexion…';
  if (st.state === 'error') return `🔴 ${escH(st.error)}`;
  return '🟠 Hors ligne : les modifications partiront au retour du réseau';
}
export function syncPanel(st) {
  const c = syncConfig();
  if (c) {
    return `<section class="card sync-card"><h2>📱 Partage entre vos téléphones</h2>
      <p class="sync-status">${statusText(st)}</p>
      <p class="small">Santé et éducation sont partagées en direct avec l'autre téléphone. Pour relier un autre téléphone, envoyez-lui ce code :</p>
      <textarea class="sync-code" readonly rows="3">${escH(shareCode(c))}</textarea>
      <button class="btn block" data-action="sync-share">📤 Envoyer le code (SMS, WhatsApp…)</button>
      <button class="btn ghost block" data-action="sync-leave">Arrêter le partage sur ce téléphone</button></section>`;
  }
  return `<section class="card sync-card"><h2>📱 Partage entre vos téléphones</h2>
    <p class="small">Reliez votre téléphone et celui de votre compagne : vaccins, pesées, séances, pipis, points… tout s'affiche sur les deux en même temps.</p>
    <details><summary>1. Sur le premier téléphone : créer le partage</summary>
      <p class="small">Il faut une base gratuite Firebase (une seule fois, 5 minutes) :</p>
      <p class="small">a. Sur <b>console.firebase.google.com</b>, avec un compte Google : « Créer un projet » (ex. joline), sans Google Analytics.<br>
      b. Menu <b>Créer › Realtime Database</b> › Créer une base de données › emplacement Europe › « Mode verrouillé ».<br>
      c. Onglet <b>Règles</b>, remplacez tout par le texte ci-dessous, puis <b>Publier</b>.<br>
      d. Onglet <b>Données</b> : copiez l'adresse en haut (https://…firebasedatabase.app) et collez-la ici.</p>
      <textarea class="sync-code" readonly rows="3">{"rules":{"foyers":{"$f":{".read":true,".write":true}}}}</textarea>
      <form class="form" data-form="sync-create"><label>Adresse de la base <input name="url" placeholder="https://joline-xxxx-default-rtdb.europe-west1.firebasedatabase.app" required inputmode="url"></label><button class="btn">Créer le partage</button></form>
    </details>
    <details><summary>2. Sur le deuxième téléphone : rejoindre</summary>
      <form class="form" data-form="sync-join"><label>Code reçu <textarea name="code" rows="3" placeholder="JOLINE1:…" required></textarea></label><button class="btn">Rejoindre</button></form>
      <p class="small muted">Les données du premier téléphone remplacent celles de ce téléphone.</p>
    </details></section>`;
}

async function shareText(text) {
  const cap = window.Capacitor;
  try {
    if (cap?.isNativePlatform?.()) {
      const Share = cap.Plugins?.Share || cap.registerPlugin('Share');
      await Share.share({ title: 'Code de partage Joline', text, dialogTitle: 'Envoyer le code' });
      return 'shared';
    }
    if (navigator.share) { await navigator.share({ title: 'Code de partage Joline', text }); return 'shared'; }
  } catch { /* annulé */ }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'none'; }
}

// Branche les boutons et formulaires du panneau. onChange() : relancer la synchro et réafficher.
export function bindSyncUI({ toast, onChange }) {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    if (el.dataset.action === 'sync-share') {
      shareText(shareCode()).then((r) => toast(r === 'copied' ? 'Code copié : collez-le dans un message' : r === 'shared' ? 'Code envoyé' : 'Copiez le code affiché'));
    }
    if (el.dataset.action === 'sync-leave' && confirm('Arrêter le partage sur ce téléphone ? Les données restent sur le téléphone.')) {
      leaveShare(); onChange(); toast('Partage arrêté sur ce téléphone');
    }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.dataset.form !== 'sync-create' && f.dataset.form !== 'sync-join') return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    try {
      if (f.dataset.form === 'sync-create') {
        createShare(d.url);
        toast('Partage créé ! Envoyez le code à l\'autre téléphone.', 4000);
      } else {
        if (!confirm('Les données de l\'autre téléphone vont remplacer celles de ce téléphone. Continuer ?')) return;
        joinShare(d.code);
        toast('Téléphone relié ! Réception des données…', 4000);
      }
      onChange();
    } catch (err) {
      toast(err.message === 'url' ? 'Adresse invalide : elle doit finir par firebasedatabase.app ou firebaseio.com' : 'Code invalide', 4500);
    }
  });
}

// ---------------------------------------------------------------------------
// Photos de l'album : stockées à part (une entrée par photo), téléchargées à la demande.
// ---------------------------------------------------------------------------
const photoUrl = (pid) => { const c = syncConfig(); return c ? `${c.url}/foyers/${c.id}/photos/${encodeURIComponent(pid)}.json` : null; };
export async function uploadPhoto(pid, dataUrl) {
  const u = photoUrl(pid);
  if (!u) return false;
  const r = await fetch(u, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dataUrl) });
  return r.ok;
}
export async function downloadPhoto(pid) {
  const u = photoUrl(pid);
  if (!u) return null;
  const r = await fetch(u);
  if (!r.ok) return null;
  const v = await r.json();
  return typeof v === 'string' && v.startsWith('data:image') ? v : null;
}
export async function removePhoto(pid) {
  const u = photoUrl(pid);
  if (u) await fetch(u, { method: 'DELETE' }).catch(() => {});
}
