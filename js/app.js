import {
  CATS, TIPS, SOCIAL, TRAINING, TOXIC, EMERGENCY, SIGHTHOUND, FEEDING, WEIGHT_REF, ANTIPOISON,
} from './data.js';
import {
  today, addDays, diffDays, ageDays, ageLabel, frDate, frDateLong, relLabel, buildItems, projectAll,
} from './schedule.js';
import { isNative, shareFile, scheduleAll, notificationStatus, requestNotifications, updateWidget } from './native.js';
import { createSync, syncPanel, bindSyncUI, syncConfig, statusText } from './sync.js';
import { backupPanel, bindBackupUI, startAutoBackup } from './backup.js';

// ---------------------------------------------------------------------------
// État (stocké sur l'appareil, dans le navigateur)
// ---------------------------------------------------------------------------
const KEY = 'joline-state-v1';
const defaults = () => ({
  profile: {
    name: 'Joline', birth: '2026-09-27', arrival: '2026-12-06', breed: 'Whippet', sex: 'Femelle',
    color: '', chip: '', lof: '', photo: '',
    tiques: true, sud: false, pension: false, voyages: false,
    vermiMonths: 3, antiparasitDays: 30, rageYears: 1, piroMonths: 12,
    insurer: '', insuranceDate: '', food: '', antiparasitProduct: '',
  },
  contacts: {
    vet: { name: '', phone: '', address: '' },
    urgence: { name: '', phone: '' },
    eleveur: { name: '', phone: '' },
  },
  done: {}, history: {}, snooze: {}, custom: [],
  weights: [], heats: [], visits: [], journal: [],
  social: {}, training: {}, notified: {},
  settings: { welcomed: false, showDone: false, filter: 'all' },
});

function load() {
  const d = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    return {
      ...d, ...s,
      profile: { ...d.profile, ...s.profile },
      contacts: { ...d.contacts, ...s.contacts },
      settings: { ...d.settings, ...s.settings },
    };
  } catch {
    return d;
  }
}
let state = load();
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    scheduleNativeSoon();
    sync?.push();
  } catch {
    toast("Impossible d'enregistrer sur cet appareil (mémoire pleine ou navigation privée).");
  }
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = (t) => esc(t).split('\n').map((l) => `<p>${l}</p>`).join('');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const catOf = (c) => CATS[c] || { label: c, icon: '•' };
const tel = (p) => String(p || '').replace(/[^\d+]/g, '');

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

function lastWeight() {
  const w = [...state.weights].sort((a, b) => a.date.localeCompare(b.date));
  return w[w.length - 1] || null;
}

// ---------------------------------------------------------------------------
// Carte de rappel
// ---------------------------------------------------------------------------
function itemCard(it, now) {
  const c = catOf(it.cat);
  const late = !it.done && it.due < now;
  const isToday = !it.done && it.due === now;
  const status = it.done
    ? `<span class="badge ok">Fait le ${frDate(it.done.date)}</span>`
    : late ? `<span class="badge late">En retard · ${relLabel(it.due, now)}</span>`
      : isToday ? '<span class="badge today">Aujourd\'hui</span>'
        : `<span class="badge">${relLabel(it.due, now)}</span>`;
  const snoozed = !it.done && it.due !== it.planned ? ' <span class="muted small">(reporté)</span>' : '';
  return `<button class="item ${late ? 'is-late' : ''} ${it.done ? 'is-done' : ''}" data-action="open" data-key="${esc(it.key)}">
    <span class="item-icon" aria-hidden="true">${c.icon}</span>
    <span class="item-body">
      <span class="item-title">${esc(it.title)}</span>
      <span class="item-meta">${frDate(it.due)}${snoozed} · ${status}</span>
    </span>
  </button>`;
}

// ---------------------------------------------------------------------------
// Vues
// ---------------------------------------------------------------------------
const views = {};

views.accueil = () => {
  const now = today();
  const p = state.profile;
  const items = buildItems(state).filter((i) => !i.done && i.kind !== 'info' || (i.kind === 'info' && i.due >= addDays(now, -30)));
  const late = items.filter((i) => !i.done && i.due < now);
  const tod = items.filter((i) => !i.done && i.due === now);
  const week = items.filter((i) => !i.done && i.due > now && i.due <= addDays(now, 7));
  const month = items.filter((i) => !i.done && i.due > addDays(now, 7) && i.due <= addDays(now, 30));
  const age = ageDays(p.birth, now);
  const tip = TIPS.find((t) => age <= t.max) || TIPS[TIPS.length - 1];
  const w = lastWeight();
  const section = (title, list, empty) => `<section class="card"><h2>${title}</h2>${list.length ? `<div class="list">${list.map((i) => itemCard(i, now)).join('')}</div>` : `<p class="muted">${empty}</p>`}</section>`;
  const welcome = state.settings.welcomed ? '' : `<section class="card welcome">
      <h2>Bienvenue Joline ! 🐾</h2>
      <p>Les rappels sont calculés à partir de sa date de naissance (${frDate(p.birth)}) et de son arrivée (${frDate(p.arrival)}).</p>
      <p><strong>Pour commencer :</strong></p>
      <p>1. Dans <a href="#reglages">Réglages</a>, vérifiez la date d'arrivée et cochez le mode de vie (région, pension, voyages). Ajoutez aussi les contacts du vétérinaire.</p>
      <p>2. Dans <a href="#calendrier">Calendrier</a>, marquez « Fait le… » les vaccins et vermifuges déjà faits par l'éleveur (voir le carnet de santé) : tout se recale.</p>
      <p>3. Activez les notifications et exportez le calendrier vers votre agenda (Réglages).</p>
      <button class="btn" data-action="welcome-ok">J'ai compris</button>
    </section>`;
  return `
    <section class="hero card">
      <div class="avatar">${p.photo ? `<img src="${p.photo}" alt="Photo de ${esc(p.name)}">` : '🐕'}</div>
      <div>
        <h1>${esc(p.name)}</h1>
        <p class="muted">${esc(p.breed)} · ${ageLabel(p.birth, now)}</p>
        <p class="muted small">${w ? `${String(w.kg).replace('.', ',')} kg le ${frDate(w.date)}` : 'Pas encore de pesée'}</p>
      </div>
    </section>
    ${welcome}
    <div class="quick">
      <a class="btn ghost" href="#sante">⚖️ Peser</a>
      <a class="btn ghost" href="#education">📓 Journal</a>
      <a class="btn danger" href="#urgences">🚨 Urgence</a>
    </div>
    ${late.length ? section('⚠️ En retard', late, '') : ''}
    ${section("Aujourd'hui", tod, "Rien de prévu aujourd'hui.")}
    ${section('Cette semaine', week, 'Rien cette semaine.')}
    ${section('Dans le mois', month, 'Rien dans les 30 prochains jours.')}
    <section class="card tip"><h2>💡 ${esc(tip.title)}</h2>${paras(tip.text)}</section>
    <p class="disclaimer">Ces rappels sont indicatifs et doivent être validés par votre vétérinaire.</p>`;
};

views.calendrier = () => {
  const now = today();
  const f = state.settings.filter;
  const all = buildItems(state);
  let items = all.filter((i) => (f === 'all' || i.cat === f) && (state.settings.showDone || !i.done));
  const groups = {};
  for (const it of items) {
    const k = it.due.slice(0, 7);
    (groups[k] ||= []).push(it);
  }
  const chips = [['all', 'Tout', '📅'], ...Object.entries(CATS).map(([k, v]) => [k, v.label, v.icon])]
    .map(([k, l, i]) => `<button class="chip ${f === k ? 'on' : ''}" data-action="filter" data-cat="${k}">${i} ${l}</button>`).join('');
  return `
    <h1 class="page-title">Calendrier</h1>
    <div class="chips">${chips}</div>
    <label class="toggle"><input type="checkbox" data-action="show-done" ${state.settings.showDone ? 'checked' : ''}> Afficher les rappels faits</label>
    ${Object.keys(groups).sort().map((k) => `<section class="card"><h2>${frDate(`${k}-01`, { month: 'long', year: 'numeric' })}</h2><div class="list">${groups[k].map((i) => itemCard(i, now)).join('')}</div></section>`).join('') || '<p class="muted">Aucun rappel.</p>'}
    <section class="card">
      <h2>Ajouter un rappel personnel</h2>
      <form data-form="custom" class="form">
        <label>Intitulé <input name="title" required placeholder="Ex. : contrôle cicatrice"></label>
        <label>Date <input type="date" name="date" required value="${now}"></label>
        <label>Catégorie <select name="cat">${Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v.icon} ${v.label}</option>`).join('')}</select></label>
        <label>Notes <textarea name="notes" rows="2"></textarea></label>
        <button class="btn">Ajouter</button>
      </form>
    </section>
    <p class="disclaimer">Ces rappels sont indicatifs et doivent être validés par votre vétérinaire.</p>`;
};

function weightChart() {
  const p = state.profile;
  const pts = [...state.weights].sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => ({ x: ageDays(p.birth, w.date) / 7, y: Number(w.kg) }));
  const maxX = Math.max(56, ...pts.map((q) => q.x + 4));
  const maxY = Math.max(15, ...pts.map((q) => q.y + 1));
  const W = 340, H = 200, L = 30, B = 24, T = 8, R = 8;
  const sx = (x) => L + ((x - 8) / (maxX - 8)) * (W - L - R);
  const sy = (y) => H - B - (y / maxY) * (H - B - T);
  const ref = WEIGHT_REF.filter((r) => r[0] <= maxX);
  const band = [...ref.map((r) => `${sx(r[0])},${sy(r[2])}`), ...ref.slice().reverse().map((r) => `${sx(r[0])},${sy(r[1])}`)].join(' ');
  const line = pts.filter((q) => q.x >= 8).map((q) => `${sx(q.x)},${sy(q.y)}`).join(' ');
  let grid = '';
  for (let y = 0; y <= maxY; y += 5) grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}" class="grid"/><text x="${L - 4}" y="${sy(y) + 4}" text-anchor="end" class="axis">${y}</text>`;
  for (let x = 8; x <= maxX; x += 8) grid += `<text x="${sx(x)}" y="${H - 6}" text-anchor="middle" class="axis">${x}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Courbe de poids">
    ${grid}
    <polygon points="${band}" class="band"/>
    ${line ? `<polyline points="${line}" class="line"/>` : ''}
    ${pts.filter((q) => q.x >= 8).map((q) => `<circle cx="${sx(q.x)}" cy="${sy(q.y)}" r="3.5" class="dot"/>`).join('')}
    <text x="${W - R}" y="${H - 6}" text-anchor="end" class="axis">sem.</text>
  </svg>
  <p class="muted small">Zone colorée : repères indicatifs pour une femelle whippet (très variables selon les lignées). Jugez d'abord la silhouette (NEC).</p>`;
}

function weightAlert() {
  const w = [...state.weights].sort((a, b) => a.date.localeCompare(b.date));
  if (!w.length) return '';
  const last = w[w.length - 1];
  const prev = w[w.length - 2];
  const p = state.profile;
  const msgs = [];
  if (prev && Number(last.kg) < Number(prev.kg) && ageDays(p.birth, last.date) < 365) {
    msgs.push("Perte de poids depuis la dernière pesée : chez un chiot, c'est anormal. Vérifiez l'appétit et les selles, et consultez si cela se confirme.");
  }
  const wk = ageDays(p.birth, last.date) / 7;
  let lo = null, hi = null;
  for (let i = 0; i < WEIGHT_REF.length - 1; i++) {
    const [a, la, ha] = WEIGHT_REF[i], [b, lb, hb] = WEIGHT_REF[i + 1];
    if (wk >= a && wk <= b) {
      const t = (wk - a) / (b - a);
      lo = la + t * (lb - la);
      hi = ha + t * (hb - ha);
    }
  }
  if (lo !== null && (Number(last.kg) < lo * 0.9 || Number(last.kg) > hi * 1.1)) {
    msgs.push("Le dernier poids s'écarte des repères indicatifs. Ce n'est pas forcément anormal (lignée, gabarit), mais parlez-en au vétérinaire à la prochaine visite.");
  }
  return msgs.map((m) => `<p class="alert">${m}</p>`).join('');
}

views.sante = () => {
  const now = today();
  const ws = [...state.weights].sort((a, b) => b.date.localeCompare(a.date));
  const heats = [...state.heats].sort((a, b) => b.start.localeCompare(a.start));
  const visits = [...state.visits].sort((a, b) => b.date.localeCompare(a.date));
  const total = visits.reduce((s, v) => s + (Number(v.cost) || 0), 0);
  const refund = visits.reduce((s, v) => s + (Number(v.refund) || 0), 0);
  const eur = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
  return `
    <h1 class="page-title">Santé</h1>
    <section class="card">
      <h2>⚖️ Poids</h2>
      <form data-form="weight" class="form row">
        <label>Date <input type="date" name="date" value="${now}" required></label>
        <label>Poids (kg) <input type="number" name="kg" step="0.05" min="0.5" max="40" inputmode="decimal" required></label>
        <button class="btn">Ajouter</button>
      </form>
      ${weightAlert()}
      ${weightChart()}
      ${ws.length ? `<table class="table"><thead><tr><th>Date</th><th>Âge</th><th>Poids</th><th></th></tr></thead><tbody>${ws.map((w) => `<tr><td>${frDate(w.date)}</td><td>${ageLabel(state.profile.birth, w.date)}</td><td>${String(w.kg).replace('.', ',')} kg</td><td><button class="icon-btn" data-action="del-weight" data-id="${w.id}" aria-label="Supprimer">✕</button></td></tr>`).join('')}</tbody></table>` : ''}
    </section>
    <section class="card">
      <h2>🩺 Consultations, traitements et dépenses</h2>
      <form data-form="visit" class="form">
        <label>Date <input type="date" name="date" value="${now}" required></label>
        <label>Motif <input name="reason" required placeholder="Ex. : vaccin, diarrhée, plaie…"></label>
        <label>Diagnostic, traitement, ordonnance <textarea name="notes" rows="2"></textarea></label>
        <div class="row">
          <label>Coût (€) <input type="number" name="cost" step="0.01" min="0" inputmode="decimal"></label>
          <label>Remboursé (€) <input type="number" name="refund" step="0.01" min="0" inputmode="decimal"></label>
        </div>
        <label>Rappel de fin de traitement ou de contrôle (facultatif) <input type="date" name="followup"></label>
        <button class="btn">Enregistrer</button>
      </form>
      ${visits.length ? `<p class="muted small">Total : ${eur(total)} · remboursé : ${eur(refund)} · reste à charge : ${eur(total - refund)}</p>
        <div class="list">${visits.map((v) => `<div class="entry"><div><strong>${frDate(v.date)} · ${esc(v.reason)}</strong>${v.notes ? `<p class="small">${esc(v.notes)}</p>` : ''}${v.cost ? `<p class="small muted">${eur(Number(v.cost))}${v.refund ? ` · remboursé ${eur(Number(v.refund))}` : ''}</p>` : ''}</div><button class="icon-btn" data-action="del-visit" data-id="${v.id}" aria-label="Supprimer">✕</button></div>`).join('')}</div>` : ''}
    </section>
    <section class="card">
      <h2>🌸 Chaleurs</h2>
      <p class="muted small">Notez le premier jour des pertes. L'appli estime les suivantes (environ tous les 6 mois).</p>
      <form data-form="heat" class="form row">
        <label>Début <input type="date" name="start" value="${now}" required></label>
        <label>Notes <input name="notes" placeholder="Durée, comportement…"></label>
        <button class="btn">Ajouter</button>
      </form>
      ${heats.map((h) => `<div class="entry"><div><strong>${frDate(h.start)}</strong> ${h.notes ? `<span class="small">· ${esc(h.notes)}</span>` : ''}</div><button class="icon-btn" data-action="del-heat" data-id="${h.id}" aria-label="Supprimer">✕</button></div>`).join('')}
    </section>
    <section class="card">
      <h2>🖨️ Carnet de santé</h2>
      <p class="muted small">Résumé imprimable ou enregistrable en PDF, à présenter au vétérinaire : identité, vaccins, traitements, poids, consultations, particularités des lévriers.</p>
      <button class="btn" data-action="print">Imprimer / PDF</button>
    </section>`;
};

views.education = () => {
  const now = today();
  const p = state.profile;
  const total = SOCIAL.reduce((s, g) => s + g.items.length, 0);
  const ok = SOCIAL.reduce((s, g) => s + g.items.filter(([id]) => (state.social[id] || 0) >= 3).length, 0);
  const end = addDays(p.birth, 112);
  const left = diffDays(now, end);
  const journal = [...state.journal].sort((a, b) => b.date.localeCompare(a.date));
  return `
    <h1 class="page-title">Éducation</h1>
    <section class="card">
      <h2>🌍 Socialisation</h2>
      <p>${left > 0 ? `<strong>Plus que ${left} jours</strong> avant la fin de la période clé (vers ${frDate(end)}).` : 'La période clé est passée : continuez quand même, en douceur.'}</p>
      <p class="muted small">Objectif : 3 rencontres positives par situation (touchez + à chaque fois). Toujours à son rythme : si elle a peur, éloignez-vous et récompensez le calme.</p>
      <div class="progress"><span style="width:${Math.round((ok / total) * 100)}%"></span></div>
      <p class="small">${ok} / ${total} situations validées</p>
      ${SOCIAL.map((g) => `<h3>${g.group}</h3><div class="list">${g.items.map(([id, label]) => {
        const n = state.social[id] || 0;
        return `<div class="social ${n >= 3 ? 'ok' : ''}"><span>${n >= 3 ? '✅' : '⬜'} ${esc(label)}</span><span class="counter"><button class="icon-btn" data-action="soc-dec" data-id="${id}" aria-label="Moins">−</button><b>${n}</b><button class="icon-btn" data-action="soc-inc" data-id="${id}" aria-label="Plus">+</button></span></div>`;
      }).join('')}</div>`).join('')}
    </section>
    <section class="card">
      <h2>🎓 Apprentissages</h2>
      <div class="list">${TRAINING.map((t) => `<label class="check"><input type="checkbox" data-action="train" data-id="${t.id}" ${state.training[t.id] ? 'checked' : ''}> <span>${esc(t.label)} <span class="muted small">· ${t.age}</span></span></label>`).join('')}</div>
      <p class="muted small">Séances courtes (3 à 5 minutes), plusieurs fois par jour, toujours avec des récompenses. Un rappel fiable est vital chez un lévrier : lâchez-la uniquement en lieu clos tant qu'il n'est pas parfait.</p>
    </section>
    <section class="card">
      <h2>📓 Journal</h2>
      <form data-form="journal" class="form">
        <div class="row">
          <label>Date <input type="date" name="date" value="${now}" required></label>
          <label>Type <select name="type"><option>Propreté</option><option>Sommeil</option><option>Comportement</option><option>Progrès</option><option>Santé</option><option>Autre</option></select></label>
        </div>
        <label>Note <textarea name="text" rows="2" required></textarea></label>
        <button class="btn">Ajouter</button>
      </form>
      <div class="list">${journal.map((j) => `<div class="entry"><div><strong>${frDate(j.date)} · ${esc(j.type)}</strong><p class="small">${esc(j.text)}</p></div><button class="icon-btn" data-action="del-journal" data-id="${j.id}" aria-label="Supprimer">✕</button></div>`).join('')}</div>
    </section>`;
};

function contactsBlock() {
  const c = state.contacts;
  const row = (label, o) => o.phone ? `<a class="btn ${label.includes('Urgences') ? 'danger' : ''} block" href="tel:${tel(o.phone)}">📞 ${label}${o.name ? ` · ${esc(o.name)}` : ''} · ${esc(o.phone)}</a>` : '';
  const items = [row('Vétérinaire', c.vet), row('Urgences vétérinaires 24h/24', c.urgence), ...ANTIPOISON.map((a) => row(a.name, a))].join('');
  return `${items}${!c.vet.phone || !c.urgence.phone ? '<p class="muted small">Ajoutez le téléphone de votre vétérinaire et des urgences dans <a href="#reglages">Réglages</a>.</p>' : ''}`;
}

views.urgences = () => `
  <h1 class="page-title">🚨 Urgences</h1>
  <section class="card">${contactsBlock()}</section>
  <section class="card">
    <h2>Appelez immédiatement si…</h2>
    <div class="list">${EMERGENCY.map(([s, d]) => `<div class="entry col"><strong>${esc(s)}</strong><span class="small muted">${esc(d)}</span></div>`).join('')}</div>
  </section>
  <section class="card"><h2>En cas d'intoxication</h2><p>Ne la faites pas vomir sans avis. Gardez l'emballage du produit, notez l'heure et la quantité, puis appelez le vétérinaire ou un centre antipoison.</p></section>`;

views.infos = () => `
  <h1 class="page-title">Infos</h1>
  <section class="card"><a class="btn danger block" href="#urgences">🚨 Urgences et signes d'alerte</a></section>
  <section class="card">
    <h2>🐕 Particularités des lévriers</h2>
    <p class="muted small">À montrer à tout vétérinaire qui ne connaît pas Joline (version imprimable dans le carnet de santé).</p>
    ${SIGHTHOUND.map(([t, d]) => `<details><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}
  </section>
  <section class="card">
    <h2>🥣 Alimentation</h2>
    ${FEEDING.map(([t, d]) => `<details><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}
  </section>
  <section class="card">
    <h2>☠️ Aliments et produits toxiques</h2>
    ${TOXIC.map(([t, d]) => `<details><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}
  </section>
  <section class="card">
    <h2>🏃 Activité pendant la croissance</h2>
    <p>Jusqu'à 12-14 mois (fermeture des cartilages de croissance) :</p>
    <p>• Balades en laisse : environ 5 minutes par mois d'âge, deux fois par jour, en plus du jeu libre à son rythme.</p>
    <p>• Évitez les sprints prolongés, les sauts, les escaliers répétés, le vélo et le cani-cross.</p>
    <p>• Lâchez-la uniquement en lieu clos (clôture d'au moins 1,50 m) : l'instinct de poursuite est très fort.</p>
    <p>• Pas d'effort dans l'heure qui précède et les 1 à 2 heures qui suivent un repas.</p>
  </section>
  <section class="card">
    <h2>✂️ Entretien</h2>
    <p>• Griffes : toutes les 2 à 3 semaines.</p>
    <p>• Dents : brossage 3 fois par semaine.</p>
    <p>• Oreilles : contrôle chaque mois.</p>
    <p>• Bain : rare (shampoing doux pour chien).</p>
    <p>• Tiques et épillets : inspection après chaque balade d'avril à octobre.</p>
    <p>• Froid : manteau en dessous d'environ 10 °C. Chaleur : ombre et eau en été, pas d'effort aux heures chaudes.</p>
  </section>
  <p class="disclaimer">Informations générales qui ne remplacent pas une consultation vétérinaire.</p>`;

views.reglages = () => {
  const p = state.profile;
  const c = state.contacts;
  const chk = (n, l, d) => `<label class="check"><input type="checkbox" name="${n}" ${p[n] ? 'checked' : ''}> <span>${l}${d ? `<br><span class="muted small">${d}</span>` : ''}</span></label>`;
  const notif = isNative ? (nativeNotif || 'prompt') : 'Notification' in window ? Notification.permission : 'unsupported';
  return `
    <h1 class="page-title">Réglages</h1>
    ${backupPanel()}
    ${syncPanel(sync.status)}
    <form data-form="profile" class="form">
      <section class="card">
        <h2>🐕 Profil</h2>
        <div class="avatar big">${p.photo ? `<img src="${p.photo}" alt="">` : '🐕'}</div>
        <label>Photo <input type="file" accept="image/*" data-action="photo"></label>
        <label>Nom <input name="name" value="${esc(p.name)}" required></label>
        <div class="row">
          <label>Naissance <input type="date" name="birth" value="${p.birth}" required></label>
          <label>Arrivée <input type="date" name="arrival" value="${p.arrival}" required></label>
        </div>
        <div class="row">
          <label>Race <input name="breed" value="${esc(p.breed)}"></label>
          <label>Robe <input name="color" value="${esc(p.color)}"></label>
        </div>
        <label>N° de puce (I-CAD) <input name="chip" value="${esc(p.chip)}" inputmode="numeric"></label>
        <label>N° LOF <input name="lof" value="${esc(p.lof)}"></label>
        <label>Croquettes actuelles <input name="food" value="${esc(p.food)}" placeholder="Marque et gamme"></label>
      </section>
      <section class="card">
        <h2>🗺️ Mode de vie et risques</h2>
        ${chk('tiques', 'Balades en forêt, en campagne ou dans les herbes hautes (tiques)', 'Ajoute le vaccin contre la piroplasmose.')}
        ${chk('sud', 'Sud de la France ou séjours en zone méditerranéenne', 'Ajoute le test et le vaccin leishmaniose.')}
        ${chk('pension', 'Pension, garderie, cours collectifs, expositions', 'Ajoute le vaccin toux du chenil.')}
        ${chk('voyages', "Voyages à l'étranger", 'Ajoute le passeport européen.')}
      </section>
      <section class="card">
        <h2>💊 Produits et protocoles</h2>
        <label>Antiparasitaire puces et tiques <input name="antiparasitProduct" value="${esc(p.antiparasitProduct)}" placeholder="Nom du produit"></label>
        <div class="row">
          <label>Intervalle antiparasitaire (jours) <input type="number" name="antiparasitDays" min="7" max="365" value="${p.antiparasitDays}"></label>
          <label>Vermifuge adulte : tous les (mois) <input type="number" name="vermiMonths" min="1" max="12" value="${p.vermiMonths}"></label>
        </div>
        <div class="row">
          <label>Validité du vaccin rage (ans) <select name="rageYears">${[1, 2, 3].map((n) => `<option ${Number(p.rageYears) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Rappel piroplasmose (mois) <select name="piroMonths">${[6, 12].map((n) => `<option ${Number(p.piroMonths) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        </div>
      </section>
      <section class="card">
        <h2>🛡️ Assurance</h2>
        <div class="row">
          <label>Assureur <input name="insurer" value="${esc(p.insurer)}"></label>
          <label>Date de souscription <input type="date" name="insuranceDate" value="${p.insuranceDate}"></label>
        </div>
      </section>
      <section class="card">
        <h2>📞 Contacts</h2>
        <div class="row"><label>Vétérinaire <input name="vet_name" value="${esc(c.vet.name)}"></label><label>Téléphone <input type="tel" name="vet_phone" value="${esc(c.vet.phone)}"></label></div>
        <label>Adresse du vétérinaire <input name="vet_address" value="${esc(c.vet.address)}"></label>
        <div class="row"><label>Urgences 24h/24 <input name="urgence_name" value="${esc(c.urgence.name)}"></label><label>Téléphone <input type="tel" name="urgence_phone" value="${esc(c.urgence.phone)}"></label></div>
        <div class="row"><label>Éleveur <input name="eleveur_name" value="${esc(c.eleveur.name)}"></label><label>Téléphone <input type="tel" name="eleveur_phone" value="${esc(c.eleveur.phone)}"></label></div>
      </section>
      <button class="btn block sticky-save">Enregistrer les réglages</button>
    </form>
    <section class="card">
      <h2>🔔 Rappels</h2>
      <p class="small"><strong>Le plus fiable : exportez le calendrier vers votre agenda</strong> (Google Agenda, Apple Calendrier). Chaque rappel y arrive avec une alerte à J-7, J-1 et le jour J à 9 h, même quand l'appli est fermée. Pensez à refaire l'export après avoir marqué des rappels comme faits ou changé des réglages.</p>
      <button class="btn block" data-action="ics">📅 Exporter vers l'agenda (.ics, 2 ans)</button>
      ${isNative
    ? '<p class="small"><strong>Notifications Android :</strong> programmées automatiquement à J-7, J-1 et le jour J à 9 h, même appli fermée (4 mois à l\'avance, reprogrammées à chaque modification). Si elles n\'arrivent pas, désactivez l\'optimisation de batterie pour Joline dans les réglages du téléphone.</p>'
    : '<p class="small">Notifications de l\'appli : affichées à J-7, J-1 et le jour J quand vous ouvrez l\'appli. Sur iPhone, installez d\'abord l\'appli sur l\'écran d\'accueil (Partager › Sur l\'écran d\'accueil).</p>'}
      <button class="btn ghost block" data-action="notif" ${notif === 'unsupported' || notif === 'granted' ? 'disabled' : ''}>${notif === 'granted' ? '✅ Notifications activées' : notif === 'denied' ? 'Notifications refusées (à changer dans les réglages du téléphone)' : notif === 'unsupported' ? 'Notifications non disponibles ici' : '🔔 Activer les notifications'}</button>
    </section>
    <section class="card">
      <h2>💾 Sauvegarde</h2>
      <p class="small muted">Les données restent sur ce téléphone, dans le navigateur. Faites une sauvegarde régulière, surtout avant de changer de téléphone ou de vider les données du navigateur.</p>
      <button class="btn ghost block" data-action="export-json">⬇️ Exporter une sauvegarde</button>
      <label class="btn ghost block file-btn">⬆️ Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-action="import-json" hidden></label>
      <button class="btn ghost block" data-action="reset">🗑️ Tout effacer</button>
    </section>
    <p class="disclaimer">Ces rappels sont indicatifs et doivent être validés par votre vétérinaire.</p>`;
};

// ---------------------------------------------------------------------------
// Détail d'un rappel (fenêtre)
// ---------------------------------------------------------------------------
function findItem(key) {
  return buildItems(state).find((i) => i.key === key);
}

function openItem(key) {
  const it = findItem(key);
  if (!it) return;
  const now = today();
  const c = catOf(it.cat);
  const w = lastWeight();
  const needsWeight = ['vermifuge', 'parasites'].includes(it.cat);
  const weightInfo = needsWeight ? (w
    ? `<p class="${diffDays(w.date, now) > 14 ? 'alert' : 'info'}">Dernière pesée : <strong>${String(w.kg).replace('.', ',')} kg</strong> le ${frDate(w.date)}.${diffDays(w.date, now) > 14 ? ' Pesez-la avant de donner le produit : la dose dépend du poids.' : ' Vérifiez que le produit correspond à cette tranche de poids.'}</p>`
    : '<p class="alert">Aucune pesée enregistrée : pesez-la avant de donner le produit, la dose dépend du poids.</p>') : '';
  const isVaccine = it.cat === 'vaccin';
  const hist = it.kind === 'series' && it.history.length
    ? `<h3>Historique</h3><div class="list">${[...it.history].map((h, i) => ({ ...h, i })).reverse().map((h) => `<div class="entry"><div><strong>${frDate(h.date)}</strong>${h.note ? `<p class="small">${esc(h.note)}</p>` : ''}</div><button class="icon-btn" data-action="del-hist" data-id="${it.id}" data-i="${h.i}" aria-label="Supprimer">✕</button></div>`).join('')}</div>` : '';
  const doneBlock = it.done
    ? `<p class="info">✅ Fait le ${frDateLong(it.done.date)}${it.done.note ? `<br>${esc(it.done.note)}` : ''}</p><button class="btn ghost block" data-action="undo" data-key="${esc(key)}">Annuler « fait »</button>`
    : it.kind === 'info' ? '' : `
      <form data-form="done" data-key="${esc(key)}" class="form">
        <label>Fait le <input type="date" name="date" value="${now}" max="${now}" required></label>
        <label>${isVaccine ? 'Vaccin utilisé, lot, réaction observée' : 'Produit, dose, remarque'} (facultatif)<textarea name="note" rows="2"></textarea></label>
        <button class="btn block">✅ Marquer comme fait</button>
      </form>
      <div class="snooze">
        <span class="small muted">Reporter :</span>
        <button class="chip" data-action="snooze" data-key="${esc(key)}" data-days="1">+1 j</button>
        <button class="chip" data-action="snooze" data-key="${esc(key)}" data-days="3">+3 j</button>
        <button class="chip" data-action="snooze" data-key="${esc(key)}" data-days="7">+1 sem.</button>
        <button class="chip" data-action="snooze" data-key="${esc(key)}" data-days="30">+1 mois</button>
        ${it.due !== it.planned ? `<button class="chip" data-action="unsnooze" data-key="${esc(key)}">Date d'origine</button>` : ''}
      </div>`;
  const delCustom = it.kind === 'custom' ? `<button class="btn ghost block" data-action="del-custom" data-key="${esc(key)}">Supprimer ce rappel</button>` : '';
  $('#modal-body').innerHTML = `
    <p class="muted small">${c.icon} ${c.label}${it.everyLabel ? ` · ${esc(it.everyLabel)}` : ''}</p>
    <h2>${esc(it.title)}</h2>
    <p><strong>${it.done ? 'Prévu le' : 'Prévu'} ${frDateLong(it.due)}</strong>${!it.done ? ` (${relLabel(it.due, now)})` : ''}${it.due !== it.planned ? `<br><span class="small muted">Date calculée : ${frDate(it.planned)}</span>` : ''}</p>
    <p class="small muted">Âge de ${esc(state.profile.name)} à cette date : ${ageLabel(state.profile.birth, it.due)}</p>
    ${weightInfo}
    <div class="details">${paras(it.details)}</div>
    ${doneBlock}
    ${hist}
    ${delCustom}
    ${isVaccine ? '<p class="disclaimer">Protocole indicatif (WSAVA) : suivez celui de votre vétérinaire.</p>' : ''}`;
  const dlg = $('#modal');
  if (!dlg.open) dlg.showModal();
}

// ---------------------------------------------------------------------------
// Export agenda (.ics)
// ---------------------------------------------------------------------------
function icsEscape(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}
function icsFold(line) {
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > 73) {
      out.push(cur);
      cur = ` ${ch}`;
    } else cur += ch;
  }
  out.push(cur);
  return out.join('\r\n');
}
function exportIcs() {
  const now = today();
  const until = addDays(now, 730);
  const events = projectAll(state, now, until);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const n = state.profile.name;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${n}//Suivi chiot//FR`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${icsEscape(n)} 🐾`];
  for (const e of events) {
    const d = e.date.replace(/-/g, '');
    const d2 = addDays(e.date, 1).replace(/-/g, '');
    const title = `${catOf(e.cat).icon} ${n} : ${e.title}`;
    lines.push('BEGIN:VEVENT', `UID:${e.uid.replace(/[^\w@.-]/g, '_')}@joline`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${d2}`, `SUMMARY:${icsEscape(title)}`,
      `DESCRIPTION:${icsEscape(`${e.details}\n\nRappel indicatif à valider avec votre vétérinaire.`)}`,
      'TRANSP:TRANSPARENT');
    for (const [trig, label] of [['-P6DT15H', 'Dans 7 jours'], ['-PT15H', 'Demain'], ['PT9H', "Aujourd'hui"]]) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:${trig}`, `DESCRIPTION:${icsEscape(`${label} : ${title}`)}`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  download(`${n}-rappels.ics`, lines.map(icsFold).join('\r\n'), 'text/calendar');
  toast(`${events.length} rappels exportés`);
}

function download(name, content, type) {
  if (isNative) {
    shareFile(name, content).catch(() => toast("Impossible d'enregistrer le fichier"));
    return;
  }
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------------------------------------------------------------------------
// Carnet imprimable
// ---------------------------------------------------------------------------
function printCarnet() {
  const p = state.profile;
  const c = state.contacts;
  const items = buildItems(state);
  const vacc = [];
  for (const it of items) {
    if (it.cat !== 'vaccin') continue;
    if (it.done) vacc.push([it.done.date, it.title, it.done.note]);
    for (const h of it.history || []) vacc.push([h.date, it.title, h.note]);
  }
  const treat = [];
  for (const it of items) {
    if (!['vermifuge', 'parasites'].includes(it.cat)) continue;
    for (const h of it.history || []) treat.push([h.date, it.title, h.note]);
  }
  const upcoming = items.filter((i) => !i.done && ['vaccin', 'vermifuge', 'parasites', 'sante'].includes(i.cat) && i.kind !== 'info').slice(0, 12);
  const tbl = (rows, head) => rows.length ? `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p>—</p>';
  $('#print').innerHTML = `
    <h1>Carnet de santé de ${esc(p.name)}</h1>
    <p>${esc(p.breed)} · ${esc(p.sex)}${p.color ? ` · ${esc(p.color)}` : ''} · née le ${frDate(p.birth)} (${ageLabel(p.birth, today())})</p>
    <p>Puce : ${esc(p.chip || '—')} · LOF : ${esc(p.lof || '—')} · Croquettes : ${esc(p.food || '—')}</p>
    <p>Vétérinaire : ${esc(c.vet.name || '—')} ${esc(c.vet.phone)} · Éleveur : ${esc(c.eleveur.name || '—')} ${esc(c.eleveur.phone)}</p>
    <h2>⚠️ Particularités des lévriers</h2>
    <ul>${SIGHTHOUND.map(([t, d]) => `<li><strong>${esc(t)} :</strong> ${esc(d)}</li>`).join('')}</ul>
    <h2>Vaccinations</h2>${tbl(vacc.sort((a, b) => a[0].localeCompare(b[0])).map((r) => [frDate(r[0]), r[1], r[2] || '']), ['Date', 'Vaccin', 'Notes'])}
    <h2>Vermifuges et antiparasitaires</h2>${tbl(treat.sort((a, b) => a[0].localeCompare(b[0])).map((r) => [frDate(r[0]), r[1], r[2] || '']), ['Date', 'Traitement', 'Notes'])}
    <h2>Poids</h2>${tbl([...state.weights].sort((a, b) => a.date.localeCompare(b.date)).map((w) => [frDate(w.date), ageLabel(p.birth, w.date), `${w.kg} kg`]), ['Date', 'Âge', 'Poids'])}
    <h2>Consultations</h2>${tbl([...state.visits].sort((a, b) => a.date.localeCompare(b.date)).map((v) => [frDate(v.date), v.reason, v.notes || '']), ['Date', 'Motif', 'Notes'])}
    <h2>Prochaines échéances</h2>${tbl(upcoming.map((i) => [frDate(i.due), i.title]), ['Date', 'Rappel'])}
    <p class="small">Document généré le ${frDate(today())}. Rappels indicatifs à valider par le vétérinaire.</p>`;
  if (isNative) {
    const css = 'body{font:14px/1.4 sans-serif;margin:24px;color:#000}table{width:100%;border-collapse:collapse;margin:6px 0 14px}th,td{border:1px solid #999;padding:4px 6px;text-align:left;vertical-align:top}h2{margin-top:18px}';
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carnet de santé de ${esc(p.name)}</title><style>${css}</style></head><body>${$('#print').innerHTML}</body></html>`;
    toast('Ouvrez le fichier dans Chrome, puis ⋮ › Partager › Imprimer pour un PDF');
    download(`Carnet-${p.name}.html`, html, 'text/html');
    return;
  }
  window.print();
}

// ---------------------------------------------------------------------------
// Notifications locales (à l'ouverture de l'appli)
// ---------------------------------------------------------------------------
async function checkNotifications() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = today();
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
  const name = state.profile.name;
  let changed = false;
  for (const it of buildItems(state)) {
    if (it.done || it.kind === 'info') continue;
    const d = diffDays(now, it.due);
    let stage = null;
    if (d === 7) stage = 'J-7';
    else if (d === 1) stage = 'J-1';
    else if (d === 0) stage = 'J';
    else if (d < 0 && d >= -60) stage = `retard-${now}`;
    if (!stage) continue;
    const k = `${it.key}|${it.due}|${stage}`;
    if (state.notified[k]) continue;
    const body = d === 0 ? "C'est aujourd'hui" : d > 0 ? `${relLabel(it.due, now)} (${frDate(it.due)})` : `En retard : prévu le ${frDate(it.due)}`;
    const title = `${catOf(it.cat).icon} ${name} : ${it.title}`;
    try {
      if (reg) await reg.showNotification(title, { body, tag: k, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { key: it.key } });
      else new Notification(title, { body, tag: k });
      state.notified[k] = now;
      changed = true;
    } catch { /* ignore */ }
  }
  // Nettoyage des anciennes entrées
  for (const [k, d] of Object.entries(state.notified)) if (diffDays(d, now) > 120) { delete state.notified[k]; changed = true; }
  if (changed) save();
}

// ---------------------------------------------------------------------------
// Routage et événements
// ---------------------------------------------------------------------------
const ROUTES = ['accueil', 'calendrier', 'sante', 'education', 'infos', 'reglages', 'urgences'];
function render() {
  const r = location.hash.slice(1).split('?')[0];
  const route = ROUTES.includes(r) ? r : 'accueil';
  $('#view').innerHTML = views[route]();
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${route === 'urgences' ? 'infos' : route}`));
  document.title = `${state.profile.name} 🐾`;
}
function rerender() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
  if ($('#modal').open && rerender.key) openItem(rerender.key);
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });

// ---------------------------------------------------------------------------
// Partage entre téléphones
// ---------------------------------------------------------------------------
let pendingRender = false;
const typing = () => ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName) && $('#view').contains(document.activeElement);
var sync = createSync({
  app: 'sante',
  getState: () => state,
  applyState: (s) => {
    localStorage.setItem(KEY, JSON.stringify(s));
    state = load();
    if (typing()) pendingRender = true; else rerender();
    scheduleNativeSoon();
  },
  onStatus: (st) => {
    document.querySelectorAll('.sync-status').forEach((x) => { x.innerHTML = statusText(st); });
    document.querySelectorAll('.sync-dot').forEach((x) => { x.dataset.state = syncConfig() ? st.state : 'off'; });
  },
  sets: ['weights', 'heats', 'visits', 'journal', 'custom', 'history.*'],
  exclude: ['notified', 'settings'],
});
document.addEventListener('focusout', () => setTimeout(() => { if (pendingRender && !typing()) { pendingRender = false; rerender(); } }, 50));
bindSyncUI({ toast, onChange: () => { sync.start(); rerender(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && syncConfig() && sync.status.state !== 'ok') sync.start(); });

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  const a = el.dataset.action;
  const key = el.dataset.key;
  const id = el.dataset.id;
  switch (a) {
    case 'open': rerender.key = key; openItem(key); break;
    case 'close': $('#modal').close(); break;
    case 'welcome-ok': state.settings.welcomed = true; save(); rerender(); break;
    case 'filter': state.settings.filter = el.dataset.cat; save(); rerender(); break;
    case 'undo': {
      const it = findItem(key);
      delete state.done[key];
      save(); toast('Rappel remis à faire');
      rerender.key = it ? it.key : key; rerender(); break;
    }
    case 'snooze': {
      const it = findItem(key);
      state.snooze[key] = addDays(it.due, Number(el.dataset.days));
      save(); toast(`Reporté au ${frDate(state.snooze[key])}`);
      $('#modal').close(); rerender(); break;
    }
    case 'unsnooze': delete state.snooze[key]; save(); rerender(); break;
    case 'del-hist': {
      const h = state.history[id];
      h.splice(Number(el.dataset.i), 1);
      save(); $('#modal').close(); rerender(); toast('Entrée supprimée'); break;
    }
    case 'del-custom': state.custom = state.custom.filter((c) => `c:${c.id}` !== key); delete state.done[key]; save(); $('#modal').close(); rerender(); break;
    case 'del-weight': state.weights = state.weights.filter((w) => w.id !== id); save(); rerender(); break;
    case 'del-visit': if (confirm('Supprimer cette consultation ?')) { state.visits = state.visits.filter((w) => w.id !== id); save(); rerender(); } break;
    case 'del-heat': state.heats = state.heats.filter((w) => w.id !== id); save(); rerender(); break;
    case 'del-journal': state.journal = state.journal.filter((w) => w.id !== id); save(); rerender(); break;
    case 'soc-inc': state.social[id] = (state.social[id] || 0) + 1; save(); rerender(); break;
    case 'soc-dec': state.social[id] = Math.max(0, (state.social[id] || 0) - 1); save(); rerender(); break;
    case 'print': printCarnet(); break;
    case 'ics': exportIcs(); break;
    case 'notif':
      if (isNative) {
        requestNotifications().then((r) => { nativeNotif = r; if (r === 'granted') { toast('Notifications activées'); scheduleNativeSoon(0); } rerender(); });
        break;
      }
      Notification.requestPermission().then((r) => { if (r === 'granted') { toast('Notifications activées'); checkNotifications(); } rerender(); });
      break;
    case 'export-json': download(`${state.profile.name}-sauvegarde-${today()}.json`, JSON.stringify(state, null, 2), 'application/json'); break;
    case 'reset':
      if (confirm('Effacer toutes les données de l\'appli ? Cette action est définitive (pensez à exporter une sauvegarde).')) {
        state = defaults(); save(); location.hash = '#accueil'; render();
      }
      break;
    default: break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  const a = el.dataset.action;
  if (a === 'show-done') { state.settings.showDone = el.checked; save(); rerender(); }
  if (a === 'train') { state.training[el.dataset.id] = el.checked; save(); }
  if (a === 'photo' && el.files[0]) resizePhoto(el.files[0]);
  if (a === 'import-json' && el.files[0]) {
    el.files[0].text().then((t) => {
      const s = JSON.parse(t);
      if (!s.profile || !s.profile.birth) throw new Error('format');
      if (!confirm('Remplacer les données actuelles par cette sauvegarde ?')) return;
      localStorage.setItem(KEY, JSON.stringify(s));
      state = load(); render(); toast('Sauvegarde restaurée');
    }).catch(() => toast('Fichier de sauvegarde invalide'));
  }
});

function resizePhoto(file) {
  const img = new Image();
  img.onload = () => {
    const s = 320;
    const cv = document.createElement('canvas');
    cv.width = s; cv.height = s;
    const m = Math.min(img.width, img.height);
    cv.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s);
    state.profile.photo = cv.toDataURL('image/jpeg', 0.8);
    save(); rerender(); URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
}

document.addEventListener('submit', (e) => {
  const f = e.target;
  const kind = f.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  switch (kind) {
    case 'done': {
      const key = f.dataset.key;
      const it = findItem(key);
      if (!it) break;
      const entry = { date: d.date, note: d.note.trim() };
      if (it.kind === 'series') {
        (state.history[it.id] ||= []).push(entry);
        state.history[it.id].sort((a, b) => a.date.localeCompare(b.date));
      } else state.done[key] = entry;
      delete state.snooze[key];
      save(); $('#modal').close(); rerender();
      const next = it.kind === 'series' ? buildItems(state).find((i) => i.id === it.id) : null;
      toast(next ? `Fait ✅ Prochaine fois : ${frDate(next.due)}` : 'Fait ✅');
      break;
    }
    case 'custom':
      state.custom.push({ id: uid(), title: d.title.trim(), date: d.date, cat: d.cat, notes: d.notes.trim() });
      save(); rerender(); toast('Rappel ajouté'); break;
    case 'weight':
      state.weights.push({ id: uid(), date: d.date, kg: Number(String(d.kg).replace(',', '.')) });
      save(); rerender(); toast('Poids enregistré'); break;
    case 'visit':
      state.visits.push({ id: uid(), date: d.date, reason: d.reason.trim(), notes: d.notes.trim(), cost: d.cost, refund: d.refund });
      if (d.followup) state.custom.push({ id: uid(), title: `Suivi : ${d.reason.trim()}`, date: d.followup, cat: 'sante', notes: d.notes.trim() });
      save(); rerender(); toast('Consultation enregistrée'); break;
    case 'heat':
      state.heats.push({ id: uid(), start: d.start, notes: d.notes.trim() });
      save(); rerender(); toast('Chaleurs enregistrées'); break;
    case 'journal':
      state.journal.push({ id: uid(), date: d.date, type: d.type, text: d.text.trim() });
      save(); rerender(); toast('Ajouté au journal'); break;
    case 'profile': {
      const p = state.profile;
      for (const k of ['name', 'birth', 'arrival', 'breed', 'color', 'chip', 'lof', 'food', 'antiparasitProduct', 'insurer', 'insuranceDate']) p[k] = (d[k] ?? '').trim();
      for (const k of ['tiques', 'sud', 'pension', 'voyages']) p[k] = d[k] === 'on';
      for (const k of ['antiparasitDays', 'vermiMonths', 'rageYears', 'piroMonths']) p[k] = Number(d[k]) || p[k];
      for (const g of ['vet', 'urgence', 'eleveur']) for (const k of ['name', 'phone', 'address']) if (d[`${g}_${k}`] !== undefined) state.contacts[g][k] = d[`${g}_${k}`].trim();
      save(); rerender(); toast('Réglages enregistrés'); break;
    }
    default: break;
  }
});

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
// Résumé pour le widget Android : âge, poids, 3 prochains rappels.
function widgetPayload(items) {
  const now = today();
  const todo = items.filter((i) => !i.done && i.kind !== 'info');
  const late = todo.filter((i) => i.due < now);
  const next = [...late, ...todo.filter((i) => i.due >= now)].slice(0, 3);
  const w = lastWeight();
  return {
    name: state.profile.name,
    birth: state.profile.birth,
    breed: state.profile.breed,
    photo: state.profile.photo || '',
    weight: w ? `${String(w.kg).replace('.', ',')} kg` : '',
    lateCount: late.length,
    items: next.map((i) => ({ title: i.title, due: i.due, icon: catOf(i.cat).icon })),
  };
}

// Notifications Android (Capacitor)
let nativeNotif = null;
function scheduleNativeSoon(delay = 1500) {
  if (!isNative) return;
  clearTimeout(scheduleNativeSoon.t);
  scheduleNativeSoon.t = setTimeout(() => {
    const items = buildItems(state);
    scheduleAll(items, state.profile.name, today(), { addDays, frDate, relLabel, catOf }).catch(() => {});
    updateWidget(widgetPayload(items)).catch(() => {});
  }, delay);
}

render();
if (isNative) {
  notificationStatus().then(async (st) => {
    nativeNotif = st;
    if (st === 'prompt' || st === 'prompt-with-rationale') nativeNotif = await requestNotifications();
    scheduleNativeSoon(0);
    if (location.hash === '#reglages') rerender();
  }).catch(() => {});
} else if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(() => checkNotifications()).catch(() => {});
} else checkNotifications();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  rerender();
  if (isNative) scheduleNativeSoon(0); else checkNotifications();
});
sync.start();
bindBackupUI({ toast, onRestored: (full) => { if (full) location.reload(); else rerender(); } });
startAutoBackup();
