// Album photo : chapitres par phase d'éducation, stockage des photos sur le téléphone
// (IndexedDB, car localStorage est trop petit), partage avec l'autre téléphone,
// export en album web autonome et en pages images à partager.
import { ageWeeks, diffDays, addDays } from './plan.js';

// ---------------------------------------------------------------------------
// Phases (chapitres)
// ---------------------------------------------------------------------------
export const PHASES = [
  { id: 'arrivee', icon: '🏡', label: 'Bienvenue à la maison', sub: 'Les premiers jours', color: ['#f6d9c4', '#fbefe5'], ink: '#8a3f1e' },
  { id: 'socialisation', icon: '🌍', label: 'Découvrir le monde', sub: 'Socialisation, jusqu\'à 4 mois', color: ['#cfe8df', '#eef7f3'], ink: '#1f5c4f' },
  { id: 'bases', icon: '🎓', label: 'Premiers apprentissages', sub: 'Assis, couché, prénom, caisse', color: ['#d8e2f4', '#f0f4fb'], ink: '#2b4a7d' },
  { id: 'balades', icon: '🦮', label: 'Rappel et balades', sub: 'Laisse détendue, longe, retour', color: ['#e6efcf', '#f6f9ec'], ink: '#4c6419' },
  { id: 'ado', icon: '🌪️', label: 'L\'adolescence', sub: 'De 6 à 14 mois', color: ['#f2d5df', '#fbeff3'], ink: '#7d2b4a' },
  { id: 'dressage', icon: '🎪', label: 'Tours et dressage', sub: 'Patte, slalom, salut, obéissance', color: ['#f5e6bf', '#fcf6e6'], ink: '#7a5a10' },
  { id: 'sport', icon: '🏃', label: 'Sport et course', sub: 'Le whippet dans son élément', color: ['#d4e9f2', '#eff7fb'], ink: '#1d5a73' },
  { id: 'adulte', icon: '👑', label: 'Joline adulte', sub: 'La grande', color: ['#e3dcf1', '#f5f2fb'], ink: '#4a3a7a' },
  { id: 'souvenirs', icon: '💛', label: 'Petits bonheurs', sub: 'Siestes, câlins, bêtises', color: ['#f7e3c8', '#fdf5ea'], ink: '#7a4a10' },
];
export const phaseById = (id) => PHASES.find((p) => p.id === id) || PHASES[PHASES.length - 1];

// Phase proposée d'après la date de la photo (et l'exercice lié, s'il y en a un).
export function suggestPhase(state, date, exCat) {
  if (exCat === 'tours' || exCat === 'obeissance') return 'dressage';
  if (exCat === 'sport') return 'sport';
  if (exCat === 'rappel' || exCat === 'laisse') return 'balades';
  const st = state.arrival?.start;
  const arr = st ? new Date(st).toISOString().slice(0, 10) : state.arrival?.pickupDate;
  if (arr && diffDays(arr, date) >= 0 && diffDays(arr, date) < 7) return 'arrivee';
  const w = ageWeeks(state.profile.birth, date);
  if (w < 16) return 'socialisation';
  if (w < 21) return 'bases';
  if (w < 26) return 'balades';
  if (w < 60) return 'ado';
  return 'adulte';
}

// ---------------------------------------------------------------------------
// Stockage des photos (IndexedDB)
// ---------------------------------------------------------------------------
let dbp = null;
function db() {
  dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open('joline-album', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('photos');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('photos', mode);
    const req = fn(t.objectStore('photos'));
    t.oncomplete = () => res(req?.result);
    t.onerror = () => rej(t.error);
  });
}
const cache = new Map();
export async function putPhoto(id, dataUrl) { cache.set(id, dataUrl); await tx('readwrite', (s) => s.put(dataUrl, id)); }
export async function getPhoto(id) {
  if (cache.has(id)) return cache.get(id);
  const v = await tx('readonly', (s) => s.get(id));
  if (v) cache.set(id, v);
  return v || null;
}
export async function delPhoto(id) { cache.delete(id); await tx('readwrite', (s) => s.delete(id)); }

// ---------------------------------------------------------------------------
// Import : redimensionnement et date de prise de vue (EXIF)
// ---------------------------------------------------------------------------
function exifDate(buf) {
  try {
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xffd8) return null;
    let o = 2;
    while (o < v.byteLength - 4) {
      const marker = v.getUint16(o);
      const len = v.getUint16(o + 2);
      if (marker === 0xffe1 && v.getUint32(o + 4) === 0x45786966) {
        const t = o + 10;
        const le = v.getUint16(t) === 0x4949;
        const u16 = (p) => v.getUint16(t + p, le);
        const u32 = (p) => v.getUint32(t + p, le);
        const readIfd = (p) => { const n = u16(p); const out = {}; for (let i = 0; i < n; i++) { const e = p + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), count: u32(e + 4), off: u32(e + 8) }; } return out; };
        const ascii = (e) => { let s = ''; for (let i = 0; i < e.count - 1; i++) s += String.fromCharCode(v.getUint8(t + e.off + i)); return s; };
        const ifd0 = readIfd(u32(4));
        const sub = ifd0[0x8769] ? readIfd(ifd0[0x8769].off) : {};
        const e = sub[0x9003] || sub[0x9004] || ifd0[0x0132];
        if (!e) return null;
        const m = ascii(e).match(/^(\d{4}):(\d{2}):(\d{2})/);
        return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
      }
      if ((marker & 0xff00) !== 0xff00) break;
      o += 2 + len;
    }
  } catch { /* pas d'EXIF lisible */ }
  return null;
}
const localIso = (t) => { const d = new Date(t); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

export async function readPhoto(file, max = 1600) {
  const buf = await file.arrayBuffer();
  const date = exifDate(buf) || localIso(file.lastModified || Date.now());
  const url = URL.createObjectURL(new Blob([buf], { type: file.type || 'image/jpeg' }));
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { date, data: c.toDataURL('image/jpeg', 0.82), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}

// ---------------------------------------------------------------------------
// Organisation en chapitres
// ---------------------------------------------------------------------------
export function chapters(state) {
  const list = [...(state.album || [])].sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
  const out = [];
  for (const ph of PHASES) {
    const photos = list.filter((p) => (p.phase || 'souvenirs') === ph.id);
    if (!photos.length) continue;
    out.push({ phase: ph, photos, from: photos[0].date, to: photos[photos.length - 1].date });
  }
  return out.sort((a, b) => (a.phase.id === 'souvenirs') - (b.phase.id === 'souvenirs') || a.from.localeCompare(b.from));
}

export function ageAt(state, date) {
  const d = diffDays(state.profile.birth, date);
  if (d < 0) return '';
  if (d < 112) return `${Math.floor(d / 7)} semaines`;
  if (d < 730) return `${Math.floor(d / 30.44)} mois`;
  return `${Math.floor(d / 365.25)} ans`;
}
export const frShort = (s) => new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const frMonth = (s) => new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
export function rangeText(state, ch) {
  const a = ageAt(state, ch.from), b = ageAt(state, ch.to);
  const ages = a === b ? a : `${a} → ${b}`;
  const months = frMonth(ch.from) === frMonth(ch.to) ? frMonth(ch.from) : `${frMonth(ch.from)} – ${frMonth(ch.to)}`;
  return [ages, months].filter(Boolean).join(' · ');
}

// Les acquis (exercices maîtrisés) survenus pendant un chapitre.
export function milestones(state, ch, byId) {
  const out = [];
  for (const [id, p] of Object.entries(state.progress || {})) {
    const lvl3 = p.logs?.filter((l) => l.level === 2 && l.r === 3).pop();
    if (p.level >= 3 && lvl3 && lvl3.date >= ch.from && lvl3.date <= addDays(ch.to, 6)) out.push({ date: lvl3.date, title: byId(id)?.title || id });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8);
}

// ---------------------------------------------------------------------------
// Export 1 : album web autonome (un fichier .html avec les photos intégrées)
// ---------------------------------------------------------------------------
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function exportHtml(state, byId) {
  const name = state.profile.name;
  const chs = chapters(state);
  const cover = (state.album || []).find((p) => p.cover) || chs[0]?.photos[0];
  const img = async (p) => (await getPhoto(p.id)) || '';
  let body = '';
  for (const ch of chs) {
    const ms = milestones(state, ch, byId);
    let cards = '';
    for (const [i, p] of ch.photos.entries()) {
      cards += `<figure class="pol" style="--r:${((i * 37) % 7) - 3}deg"><img src="${await img(p)}" alt=""><figcaption>${esc(p.caption || '')}<small>${frShort(p.date)} · ${ageAt(state, p.date)}${p.ex && byId(p.ex) ? ` · 🎓 ${esc(byId(p.ex).title)}` : ''}</small></figcaption></figure>`;
    }
    body += `<section class="ch" style="--a:${ch.phase.color[0]};--b:${ch.phase.color[1]};--ink:${ch.phase.ink}">
      <header><span class="ic">${ch.phase.icon}</span><h2>${esc(ch.phase.label)}</h2><p>${esc(rangeText(state, ch))}</p></header>
      ${ms.length ? `<p class="ms">${ms.map((m) => `<span>🎓 ${esc(m.title)}</span>`).join('')}</p>` : ''}
      <div class="grid">${cards}</div></section>`;
  }
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>L'album de ${esc(name)}</title><style>
:root{--paper:#fbf7f1;--text:#2d2520}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--text);font:16px/1.5 Georgia,'Times New Roman',serif}
.cover{min-height:92vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px 16px;background:radial-gradient(circle at 50% 30%,#fff,#f3e6d8)}
.cover img{width:min(78vw,420px);aspect-ratio:1;object-fit:cover;border-radius:50%;border:10px solid #fff;box-shadow:0 20px 50px #0003}
.cover h1{font-size:clamp(2.2rem,8vw,4rem);margin:24px 0 4px;letter-spacing:.02em}.cover p{margin:0;color:#7a6a5c;font-style:italic}
.ch{padding:48px 16px 56px;background:linear-gradient(180deg,var(--a),var(--b))}
.ch header{text-align:center;max-width:720px;margin:0 auto 24px}.ic{font-size:3rem}.ch h2{font-size:clamp(1.7rem,6vw,2.6rem);margin:4px 0;color:var(--ink)}.ch header p{margin:0;color:var(--ink);opacity:.8;font-style:italic}
.ms{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:720px;margin:0 auto 24px}.ms span{background:#fff9;border-radius:99px;padding:4px 12px;font:600 .82rem system-ui,sans-serif;color:var(--ink)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:28px;max-width:1000px;margin:0 auto;padding:0 14px}
.pol{margin:0;background:#fff;padding:12px 12px 16px;box-shadow:0 10px 28px #0002;transform:rotate(var(--r))}
.pol img{width:100%;aspect-ratio:4/5;object-fit:cover;display:block}.pol figcaption{margin-top:10px;font-style:italic;font-size:1.05rem;text-align:center}
.pol small{display:block;font:500 .75rem system-ui,sans-serif;color:#8a7a6c;margin-top:4px;font-style:normal}
footer{text-align:center;padding:32px 16px;color:#8a7a6c;font-style:italic}
@media (prefers-color-scheme:dark){:root{--paper:#1b1715;--text:#f1e9e2}.cover{background:radial-gradient(circle at 50% 30%,#3a302a,#1b1715)}.ch{background:linear-gradient(180deg,color-mix(in srgb,var(--a) 22%,#1b1715),#1b1715)}.ch h2,.ch header p,.ms span{color:#f1e9e2}.ms span{background:#fff1}.pol{background:#f7f2ec;color:#2d2520}}
</style></head><body>
<div class="cover">${cover ? `<img src="${await img(cover)}" alt="">` : ''}<h1>${esc(name)}</h1><p>Whippet · née le ${frShort(state.profile.birth)}</p><p>Son album d'éducation, de ${chs[0] ? frMonth(chs[0].from) : ''} à aujourd'hui</p></div>
${body}<footer>🐾 Fait avec amour · ${(state.album || []).length} photos</footer></body></html>`;
}

// ---------------------------------------------------------------------------
// Export 2 : pages images (1080 × 1350), une couverture puis 4 photos par page
// ---------------------------------------------------------------------------
const W = 1080, H = 1350;
function loadImg(src) { return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function coverDraw(ctx, img, x, y, w, h) {
  const k = Math.max(w / img.width, h / img.height);
  const sw = w / k, sh = h / k;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
function wrap(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}
function polaroid(ctx, img, p, state, x, y, w, rot) {
  const h = w * 1.22;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);
  ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#fff';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = 'transparent';
  const pad = w * 0.05;
  if (img) coverDraw(ctx, img, -w / 2 + pad, -h / 2 + pad, w - 2 * pad, w - 2 * pad);
  ctx.fillStyle = '#2d2520';
  ctx.textAlign = 'center';
  ctx.font = `italic ${Math.round(w * 0.07)}px Georgia, serif`;
  const capY = -h / 2 + w - pad + w * 0.1;
  wrap(ctx, p.caption || ageAt(state, p.date), w - 2 * pad).forEach((l, i) => ctx.fillText(l, 0, capY + i * w * 0.08));
  ctx.fillStyle = '#8a7a6c';
  ctx.font = `${Math.round(w * 0.045)}px system-ui, sans-serif`;
  ctx.fillText(`${frShort(p.date)} · ${ageAt(state, p.date)}`, 0, h / 2 - pad * 0.9);
  ctx.restore();
}
function background(ctx, a, b) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function footer(ctx, state, ink) {
  ctx.fillStyle = ink; ctx.globalAlpha = 0.7; ctx.textAlign = 'center';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText(`🐾 ${state.profile.name} · whippet`, W / 2, H - 40);
  ctx.globalAlpha = 1;
}

export async function exportPages(state) {
  const pages = [];
  const chs = chapters(state);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  // Couverture
  {
    const c = mk(), ctx = c.getContext('2d');
    background(ctx, '#f6e7d8', '#fbf7f1');
    const cv = (state.album || []).find((p) => p.cover) || chs[0]?.photos[0];
    const img = cv ? await loadImg(await getPhoto(cv.id)) : null;
    if (img) {
      ctx.save(); ctx.beginPath(); ctx.arc(W / 2, 520, 330, 0, Math.PI * 2); ctx.closePath();
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 40; ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
      coverDraw(ctx, img, W / 2 - 330, 190, 660, 660); ctx.restore();
      ctx.lineWidth = 18; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, 520, 330, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#2d2520'; ctx.textAlign = 'center';
    ctx.font = 'bold 120px Georgia, serif'; ctx.fillText(state.profile.name, W / 2, 1010);
    ctx.font = 'italic 40px Georgia, serif'; ctx.fillStyle = '#7a6a5c';
    ctx.fillText('Son album d\'éducation', W / 2, 1075);
    ctx.font = '32px system-ui, sans-serif';
    ctx.fillText(`Whippet · née le ${frShort(state.profile.birth)}`, W / 2, 1130);
    pages.push({ name: `${state.profile.name}-album-00-couverture.jpg`, data: c.toDataURL('image/jpeg', 0.9) });
  }
  let n = 1;
  for (const ch of chs) {
    for (let i = 0; i < ch.photos.length; i += 4) {
      const group = ch.photos.slice(i, i + 4);
      const c = mk(), ctx = c.getContext('2d');
      background(ctx, ch.phase.color[0], ch.phase.color[1]);
      ctx.textAlign = 'center';
      ctx.font = '90px system-ui, sans-serif'; ctx.fillText(ch.phase.icon, W / 2, 125);
      ctx.fillStyle = ch.phase.ink; ctx.font = 'bold 66px Georgia, serif'; ctx.fillText(ch.phase.label, W / 2, 210);
      ctx.font = 'italic 32px Georgia, serif'; ctx.globalAlpha = 0.8; ctx.fillText(rangeText(state, ch), W / 2, 258); ctx.globalAlpha = 1;
      const imgs = await Promise.all(group.map(async (p) => loadImg(await getPhoto(p.id))));
      const top = 300;
      if (group.length === 1) polaroid(ctx, imgs[0], group[0], state, W / 2 - 330, top + 20, 660, -0.02);
      else if (group.length === 2) group.forEach((p, k) => polaroid(ctx, imgs[k], p, state, 60 + k * 500, top + 120 + k * 60, 460, k ? 0.035 : -0.035));
      else group.forEach((p, k) => polaroid(ctx, imgs[k], p, state, 90 + (k % 2) * 470, top + Math.floor(k / 2) * 500, 430, [-0.04, 0.03, 0.025, -0.03][k]));
      footer(ctx, state, ch.phase.ink);
      pages.push({ name: `${state.profile.name}-album-${String(n++).padStart(2, '0')}-${ch.phase.id}.jpg`, data: c.toDataURL('image/jpeg', 0.88) });
    }
  }
  return pages;
}
