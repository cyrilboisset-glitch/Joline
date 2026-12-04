import { CATS, EXERCISES, PRINCIPLES, VIDEOS } from './exercises.js';
import {
  today, addDays, diffDays, ageWeeks, weekday, planFor, replan, swap, logSession, doneToday, prog, isAvailable,
  isMastered, streak, bestStreak, activeDays, byId, BADGES, LEVELS, WINS_TO_LEVEL, SLOTS,
  MOODS, STRESS_SIGNS, NEEDS, MODES, modeFor, checkin, setCheckin, toggleNeed, wellbeingScore, fearPeriod,
  maxSessions, sessionsOn, hardOn, DAILY_TRAINING_CAP, trainingPointsOn, earned, balance, rankOf, redeem,
  DEFAULT_REWARDS, dailyBonuses,
} from './plan.js';
import { isNative, shareFile, scheduleDaily, notificationStatus, requestNotifications, updateWidget } from './native.js';

// ---------------------------------------------------------------------------
// État
// ---------------------------------------------------------------------------
const KEY = 'joline-education-v1';
const defaults = () => ({
  profile: { name: 'Joline', birth: '2026-09-27' },
  settings: { size: 5, reminder: '18:00', sound: true, welcomed: false, restDay: 0 },
  progress: {}, plans: {}, swapped: {}, checkins: {}, needs: {}, ledger: [], rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
});
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s) return d;
    return { ...d, ...s, profile: { ...d.profile, ...s.profile }, settings: { ...d.settings, ...s.settings } };
  } catch { return d; }
}
let state = load();
function save() {
  const limit = addDays(today(), -60);
  for (const k of Object.keys(state.plans)) if (k < limit) delete state.plans[k];
  for (const k of Object.keys(state.swapped)) if (k < limit) delete state.swapped[k];
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("Impossible d'enregistrer sur cet appareil."); }
  nativeSoon();
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const frDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', o);
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function toast(msg, ms = 2800) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), ms);
}
function ageText(birth, on) {
  const d = diffDays(birth, on);
  if (d < 0) return 'pas encore née';
  if (d < 112) { const w = Math.floor(d / 7), r = d % 7; return `${w} semaines${r ? ` et ${r} j` : ''}`; }
  if (d < 730) return `${Math.floor(d / 30.44)} mois`;
  return `${Math.floor(d / 365.25)} ans`;
}
const levelDots = (p) => Array.from({ length: LEVELS }, (_, i) => `<span class="dot ${i < p.level ? 'on' : ''}"></span>`).join('');

let audio;
function beep(freq = 2200, dur = 0.035, vol = 0.5) {
  if (!state.settings.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* son indisponible */ }
}

// ---------------------------------------------------------------------------
// Composants
// ---------------------------------------------------------------------------
function exCard(id, date) {
  const ex = byId(id);
  const p = prog(state, id);
  const done = doneToday(state, id, date);
  const c = CATS[ex.cat];
  const status = isMastered(state, id) ? '🎓 Acquis · entretien' : p.logs.length ? `Niveau ${p.level + 1} · ${p.wins}/${WINS_TO_LEVEL}` : '✨ Nouveau';
  return `<div class="ex ${done ? 'done' : ''}">
    <button class="ex-main" data-action="open" data-id="${id}">
      <span class="ex-icon">${done ? '✅' : c.icon}</span>
      <span class="ex-body">
        <span class="ex-cat">${c.label} · ${ex.minutes} min</span>
        <span class="ex-title">${esc(ex.title)}</span>
        <span class="ex-meta">${status} <span class="dots">${levelDots(p)}</span></span>
      </span>
    </button>
    ${done ? '' : `<button class="icon-btn" data-action="swap" data-id="${id}" title="Changer d'exercice" aria-label="Changer d'exercice">🔄</button>`}
  </div>`;
}

function moodPicker(date, compact) {
  const c = checkin(state, date);
  return `<div class="moods ${compact ? 'compact' : ''}">${Object.entries(MOODS).map(([k, m]) =>
    `<button class="mood ${c?.mood === k ? 'on' : ''}" data-action="mood" data-mood="${k}"><span>${m.icon}</span><small>${m.label}</small></button>`).join('')}</div>`;
}

function needsChips(date) {
  const d = state.needs[date] || {};
  return `<div class="needs">${NEEDS.map(([k, i, l]) => `<button class="need ${d[k] ? 'on' : ''}" data-action="need" data-need="${k}" title="${esc(l)}"><span>${i}</span><small>${esc(l.split(' (')[0])}</small></button>`).join('')}</div>`;
}

function pointsChip() {
  const r = rankOf(earned(state));
  return `<a class="pts-chip" href="#points">${r.icon} ${balance(state)} pts</a>`;
}

// ---------------------------------------------------------------------------
// Vues
// ---------------------------------------------------------------------------
const views = {};

views.jour = () => {
  const now = today();
  const week = ageWeeks(state.profile.birth, now);
  const plan = planFor(state, now);
  const mode = modeFor(state, now);
  save();
  const done = plan.filter((id) => doneToday(state, id, now)).length;
  const pct = plan.length ? done / plan.length : 0;
  const st = streak(state, now);
  const total = plan.reduce((n, id) => n + byId(id).minutes, 0);
  const c = checkin(state, now);
  const pr = PRINCIPLES[diffDays('2026-01-01', now) % PRINCIPLES.length];
  const C = 2 * Math.PI * 34;
  const fear = fearPeriod(week);
  const sess = sessionsOn(state, now);
  const hard = hardOn(state, now);
  const max = maxSessions(week);
  const welcome = state.settings.welcomed ? '' : `<section class="card welcome">
    <h2>Bienvenue ! 🎓</h2>
    <p>Chaque jour, ${esc(state.profile.name)} reçoit un programme d'éducation et de dressage adapté à son âge, à ses progrès <b>et à son humeur</b>.</p>
    <p>1. Commencez par le <b>bilan du jour</b> : si elle est fatiguée ou stressée, le programme s'allège automatiquement.</p>
    <p>2. Après chaque exercice, notez la séance : <b>3 réussites</b> sur 3 jours font passer au niveau suivant.</p>
    <p>3. Gagnez des <b>points</b> (travail, repos, bien-être) et échangez-les contre des récompenses pour elle.</p>
    <p class="small muted">Matériel : petites friandises, pochette, harnais, longe de 10 m, tapis, sifflet, jouets à mâcher.</p>
    <button class="btn" data-action="welcome">C'est parti !</button></section>`;
  return `
    <section class="hero card">
      <svg class="ring" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="34" class="ring-bg"/>
        <circle cx="40" cy="40" r="34" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/>
        <text x="40" y="46" text-anchor="middle">${done}/${plan.length}</text>
      </svg>
      <div class="grow">
        <p class="muted small cap">${frDate(now)}</p>
        <h1>${pct === 1 ? 'Bravo ! 🎉' : esc(state.profile.name)}</h1>
        <p class="muted small">${ageText(state.profile.birth, now)} · ≈ ${total} min · 🔥 ${plural(st, 'jour', 'jours')}</p>
        <p class="hero-chips">${pointsChip()}${c ? `<span class="mode-chip">${MOODS[c.mood].icon} ${MODES[mode].label}</span>` : ''}</p>
      </div>
    </section>
    ${welcome}
    ${c ? '' : `<section class="card checkin"><h2>💚 Comment va ${esc(state.profile.name)} aujourd'hui ?</h2>${moodPicker(now, true)}<p class="small muted">Le programme s'adapte à son état. Plus de détails dans l'onglet Bien-être.</p></section>`}
    ${MODES[mode].text ? `<section class="card mode-card mode-${mode}"><h2>${MODES[mode].label}</h2><p>${MODES[mode].text}</p>${mode === 'off' ? '<button class="btn ghost" data-action="skip-rest">Faire le programme normal quand même</button>' : ''}</section>` : ''}
    ${fear ? `<section class="card warn"><p>🌱 ${fear}</p></section>` : ''}
    ${hard >= 3 ? '<section class="card warn"><p>😮‍💨 <b>Trois séances difficiles aujourd\'hui.</b> Arrêtez l\'éducation pour la journée : jeu libre, flair, câlins. Demain, on reprend plus facile.</p></section>' : ''}
    ${sess >= max ? `<section class="card warn"><p>🛑 <b>${sess} séances aujourd'hui</b> : c'est assez pour son âge. Le cerveau a besoin de repos pour retenir.</p></section>` : ''}
    <div class="list">${plan.map((id) => exCard(id, now)).join('')}</div>
    ${pct === 1 ? `<section class="card done-card"><p>Programme terminé ! Le reste de la journée : siestes, balades, câlins. 🐾</p>${sess < max && hard < 3 && ['normal', 'excite'].includes(mode) ? '<button class="btn ghost" data-action="extra">➕ Un exercice de plus</button>' : ''}</section>` : ''}
    <section class="card"><h2>🦴 Ses besoins du jour</h2>${needsChips(now)}</section>
    <section class="card tip"><h2>💡 ${esc(pr[0])}</h2><p>${esc(pr[1])}</p></section>`;
};

views.programme = () => {
  const now = today();
  const week = ageWeeks(state.profile.birth, now);
  const mastered = EXERCISES.filter((e) => isMastered(state, e.id)).length;
  return `
    <h1 class="page-title">Programme</h1>
    <section class="card">
      <p><b>${mastered}</b> exercice${mastered > 1 ? 's' : ''} acquis sur ${EXERCISES.length}</p>
      <div class="progress"><span style="width:${(mastered / EXERCISES.length) * 100}%"></span></div>
      <p class="small muted">Éducation, dressage, sport et bien-être. Les exercices se débloquent avec l'âge et les prérequis.</p>
    </section>
    ${Object.entries(CATS).map(([cat, c]) => {
      const list = EXERCISES.filter((e) => e.cat === cat);
      const acq = list.filter((e) => isMastered(state, e.id)).length;
      return `<details class="card cat" ${cat === 'bases' ? 'open' : ''}><summary><span>${c.icon} ${c.label}</span><small class="muted">${acq}/${list.length}</small></summary><div class="list">${list.map((e) => {
        const p = prog(state, e.id);
        const avail = isAvailable(state, e, week);
        const lock = !avail ? (week < e.minWeek ? `🔒 dès ${e.minWeek} semaines (${frDate(addDays(state.profile.birth, e.minWeek * 7), { day: 'numeric', month: 'short', year: 'numeric' })})` : `🔒 après : ${(e.needs || []).filter((n) => !prog(state, n).logs.length).map((n) => byId(n).title).join(', ')}`) : '';
        return `<button class="row ${avail ? '' : 'locked'}" data-action="open" data-id="${e.id}">
          <span class="row-title">${esc(e.title)}</span>
          <span class="row-meta">${lock || (isMastered(state, e.id) ? '🎓 Acquis' : p.logs.length ? `Niveau ${p.level + 1}` : 'Pas commencé')} <span class="dots">${levelDots(p)}</span></span>
        </button>`;
      }).join('')}</div></details>`;
    }).join('')}`;
};

views.bienetre = () => {
  const now = today();
  const week = ageWeeks(state.profile.birth, now);
  const c = checkin(state, now) || {};
  const mode = modeFor(state, now);
  const bars = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(now, i - 13);
    const ck = checkin(state, d);
    const s = wellbeingScore(ck);
    const h = s === null ? 4 : 8 + s * 14;
    return `<div class="wb-bar" title="${d}"><span class="${s === null ? 'none' : s >= 4 ? 'good' : s >= 2.5 ? 'mid' : 'low'}" style="height:${h}px"></span><small>${ck ? MOODS[ck.mood].icon : '·'}</small></div>`;
  }).join('');
  const fear = fearPeriod(week);
  return `
    <h1 class="page-title">Bien-être</h1>
    <section class="card">
      <h2>Humeur du jour</h2>
      ${moodPicker(now)}
      <h3>Signes de stress observés</h3>
      <div class="signs">${STRESS_SIGNS.map(([k, l]) => `<label class="sign ${(c.stress || []).includes(k) ? 'on' : ''}"><input type="checkbox" data-action="stress" data-sign="${k}" ${(c.stress || []).includes(k) ? 'checked' : ''}> ${esc(l)}</label>`).join('')}</div>
      <p class="small muted">Avec 3 signes ou plus, le programme passe en mode doux.</p>
      <p class="mode-line">Programme d'aujourd'hui : <b>${MODES[mode].label}</b></p>
    </section>
    <section class="card"><h2>🦴 Besoins du jour</h2>${needsChips(now)}
      <p class="small muted">Un chiot équilibré a besoin chaque jour de flairer, de mâcher, de beaucoup dormir, de jouer et de contacts positifs. L'éducation vient après.</p></section>
    <section class="card"><h2>📊 14 derniers jours</h2><div class="wb-chart">${bars}</div></section>
    ${fear ? `<section class="card warn"><p>🌱 ${fear}</p></section>` : ''}
    <section class="card"><h2>🐾 Lire son langage corporel</h2>
      <details><summary>😌 Détendue</summary><p>Corps souple, bouche entrouverte et relâchée, oreilles naturelles, queue basse et mobile. Elle mange et joue facilement : elle est prête à apprendre.</p></details>
      <details><summary>😬 Signaux d'apaisement (léger stress)</summary><p>Bâillements, léchage de truffe, détourner la tête, se gratter, renifler le sol soudainement, s'ébrouer. Diminuez la difficulté ou faites une pause.</p></details>
      <details><summary>😟 Stress marqué</summary><p>Oreilles plaquées, queue entre les pattes, corps bas, tremblements, halètement, refus de nourriture, fuite. Arrêtez l'exercice et éloignez-la de ce qui l'inquiète.</p></details>
      <details><summary>⚠️ Avant une morsure</summary><p>Elle se fige, fixe, montre le blanc de l'œil, retrousse les babines, grogne. Ne punissez jamais un grognement : c'est un avertissement précieux. Donnez-lui de l'espace.</p></details>
      <details><summary>🤪 Surexcitation</summary><p>Mordille, saute, ne peut plus se concentrer, « zoomies ». C'est souvent un signe de fatigue : une sieste dans sa caisse avec un objet à mâcher.</p></details>
    </section>
    <section class="card"><h2>🌙 Jour de repos</h2><p>Chaque <b>${DAYS[Number(state.settings.restDay)]}</b>, le programme se limite à une balade de décompression et à du flair. Vous pouvez changer ce jour dans Plus › Réglages.</p></section>
    <section class="card"><h2>🧠 Nos garde-fous</h2>
      <p>• ${maxSessions(week)} séances maximum par jour à son âge.</p>
      <p>• Après 3 séances difficiles, on arrête pour la journée.</p>
      <p>• Les points d'entraînement sont plafonnés à ${DAILY_TRAINING_CAP} par jour : le repos et le bien-être rapportent aussi.</p>
      <p>• Pas de nouveauté les jours de stress ou de fatigue.</p>
      <p>• Respect de la croissance : pas de sauts ni de sprints prolongés avant 12-14 mois.</p>
    </section>`;
};

views.points = () => {
  const now = today();
  const tot = earned(state);
  const r = rankOf(tot);
  const bal = balance(state);
  const tp = trainingPointsOn(state, now);
  const toNext = r.next ? ((tot - r.min) / (r.next[0] - r.min)) * 100 : 100;
  const hist = [...state.ledger].reverse().slice(0, 25);
  return `
    <h1 class="page-title">Points & récompenses</h1>
    <section class="card rank-card">
      <div class="rank-icon">${r.icon}</div>
      <div class="grow"><p class="small muted">Rang de ${esc(state.profile.name)}</p><h2>${r.label}</h2>
        <div class="progress"><span style="width:${toNext}%"></span></div>
        <p class="small muted">${r.next ? `${r.next[0] - tot} pts avant « ${r.next[2]} » ${r.next[1]}` : 'Rang maximum atteint !'}</p></div>
    </section>
    <div class="stats">
      <div class="stat card"><b>🪙 ${bal}</b><span>à dépenser</span></div>
      <div class="stat card"><b>${tot}</b><span>gagnés au total</span></div>
    </div>
    <section class="card"><h2>Aujourd'hui</h2><p class="small">Points d'entraînement : <b>${tp}/${DAILY_TRAINING_CAP}</b></p><div class="progress"><span style="width:${(tp / DAILY_TRAINING_CAP) * 100}%"></span></div>
      <p class="small muted">Au-delà du plafond, les séances ne rapportent plus de points d'entraînement. Ce n'est pas une punition : c'est le signe qu'elle a assez travaillé.</p></section>
    <section class="card"><h2>🎁 Boutique de récompenses</h2>
      <div class="list">${state.rewards.map((w) => `<div class="reward"><span class="reward-icon">${w.icon}</span><span class="grow">${esc(w.label)}<br><small class="muted">${w.cost} pts</small></span>
        <button class="btn ${bal >= w.cost ? '' : 'ghost'}" data-action="redeem" data-id="${w.id}" ${bal >= w.cost ? '' : 'disabled'}>Échanger</button>
        <button class="icon-btn" data-action="del-reward" data-id="${w.id}" aria-label="Supprimer">✕</button></div>`).join('')}</div>
      <form class="form row-form" data-form="reward">
        <input name="icon" placeholder="🎾" maxlength="4" class="emoji-in">
        <input name="label" placeholder="Nouvelle récompense" required>
        <input name="cost" type="number" min="10" step="10" placeholder="pts" required class="cost-in">
        <button class="btn">＋</button>
      </form>
    </section>
    <section class="card"><h2>Comment gagner des points</h2>
      <p>🤩 Séance réussie : +10 · 🙂 en progrès : +6 · 😕 difficile : +4 (l'effort compte)</p>
      <p>⭐ Niveau franchi : +25 · 🎓 Exercice acquis : +50</p>
      <p>✅ Programme terminé : +20 · 🌙 Jour de repos respecté : +15</p>
      <p>💚 Bilan bien-être : +5 · 🦴 Chaque besoin comblé : +3</p>
      <p>🔥 Séries de 7, 30 et 100 jours : +50, +200 et +500</p>
    </section>
    <section class="card"><h2>Historique</h2>${hist.length ? `<div class="list">${hist.map((l) => `<div class="log"><span>${frDate(l.date, { day: 'numeric', month: 'short' })}</span><span class="grow">${esc(l.reason)}</span><b class="${l.pts < 0 ? 'neg' : 'pos'}">${l.pts > 0 ? '+' : ''}${l.pts}</b></div>`).join('')}</div>` : '<p class="muted">Pas encore de points.</p>'}</section>`;
};

views.progres = () => {
  const now = today();
  const days = activeDays(state);
  const sessions = Object.values(state.progress).reduce((n, p) => n + p.logs.length, 0);
  const startOffset = (new Date(`${now}T12:00:00`).getDay() + 6) % 7;
  const start = addDays(now, -(7 * 11 + startOffset));
  const counts = {};
  for (const p of Object.values(state.progress)) for (const l of p.logs) counts[l.date] = (counts[l.date] || 0) + 1;
  let cells = '';
  for (let i = 0; i < 84; i++) {
    const d = addDays(start, i);
    const n = counts[d] || 0;
    cells += `<span class="cell ${d > now ? 'future' : n === 0 ? 'l0' : n < 3 ? 'l1' : n < 5 ? 'l2' : 'l3'}" title="${d} : ${n}"></span>`;
  }
  const perCat = Object.entries(CATS).map(([k, c]) => {
    const exs = EXERCISES.filter((e) => e.cat === k);
    const lv = exs.reduce((n, e) => n + prog(state, e.id).level, 0);
    return `<div class="bar-row"><span>${c.icon} ${c.label}</span><div class="progress"><span style="width:${(lv / (exs.length * LEVELS)) * 100}%"></span></div></div>`;
  }).join('');
  const R = ['', '😕', '🙂', '🤩'];
  const recent = EXERCISES.flatMap((e) => prog(state, e.id).logs.map((l) => ({ ...l, e }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  return `
    <h1 class="page-title">Progrès</h1>
    <div class="stats">
      <div class="stat card"><b>🔥 ${streak(state, now)}</b><span>${streak(state, now) > 1 ? 'jours' : 'jour'} de suite</span></div>
      <div class="stat card"><b>🏅 ${bestStreak(state)}</b><span>record</span></div>
      <div class="stat card"><b>${days.size}</b><span>${days.size > 1 ? 'jours actifs' : 'jour actif'}</span></div>
      <div class="stat card"><b>${sessions}</b><span>${sessions > 1 ? 'séances' : 'séance'}</span></div>
    </div>
    <section class="card"><h2>12 dernières semaines</h2><div class="heat">${cells}</div>
      <p class="small muted legend">Moins <span class="cell l0"></span><span class="cell l1"></span><span class="cell l2"></span><span class="cell l3"></span> Plus</p></section>
    <section class="card"><h2>Badges</h2><div class="badges">${BADGES.map((b) => { const ok = b.test(state); return `<div class="badge-item ${ok ? 'ok' : ''}"><span>${ok ? b.icon : '🔒'}</span><small>${b.label}</small></div>`; }).join('')}</div></section>
    <section class="card"><h2>Par domaine</h2>${perCat}</section>
    <section class="card"><h2>Dernières séances</h2>${recent.length ? `<div class="list">${recent.map((l) => `<div class="log"><span>${frDate(l.date, { day: 'numeric', month: 'short' })}</span><span class="grow">${esc(l.e.title)}</span><span>${R[l.r]}</span></div>`).join('')}</div>` : '<p class="muted">Aucune séance pour l\'instant.</p>'}</section>`;
};

views.plus = () => {
  const s = state.settings;
  const p = state.profile;
  return `
    <h1 class="page-title">Plus</h1>
    <section class="card"><h2>🎯 Les règles d'or</h2>${PRINCIPLES.map(([t, d]) => `<details><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}</section>
    <section class="card"><h2>🍗 Récompenses et marqueur</h2>
      <p>• <b>Maison</b> : croquettes. <b>Dehors</b> : poulet cuit, fromage, en morceaux de la taille d'un petit pois. <b>Jackpot</b> : plusieurs friandises une par une.</p>
      <p>• Les friandises ne doivent pas dépasser 10 % de la ration : retirez-les de la gamelle.</p>
      <p>• <b>Marqueur « Oui ! » ou clicker</b> : chargez-le en disant « Oui ! » puis en donnant une friandise, 10 fois. Il marque ensuite l'instant exact du bon geste.</p>
      <p>• Le jeu, la course et le reniflage sont aussi des récompenses (principe de Premack).</p></section>
    <section class="card"><h2>🐕 Spécial whippet</h2>
      <p>• Sensible : voix douce, jamais de punition physique ni de collier étrangleur, électrique ou à pointes.</p>
      <p>• Instinct de poursuite : rappel, « Laisse » et stop sont prioritaires. La liberté se donne en lieu clos tant que le rappel n'est pas fiable.</p>
      <p>• Croissance : pas de sauts, ni de virages serrés, ni de sprints prolongés avant 12-14 mois. Le sport (coursing, agility) vient ensuite, avec l'accord du vétérinaire.</p>
      <p>• Frileuse : séances dehors courtes en hiver, manteau.</p></section>
    <section class="card"><h2>🚩 Demander de l'aide</h2><p>Consultez un éducateur en méthodes positives ou un vétérinaire comportementaliste en cas de :</p>
      <p>• peur qui s'aggrave ;</p>
      <p>• protection de la gamelle ou des objets ;</p>
      <p>• détresse quand elle est seule ;</p>
      <p>• stress plusieurs jours de suite ;</p>
      <p>• morsures qui ne diminuent pas après 5 mois.</p></section>
    <h2 class="sub-title">Réglages</h2>
    <form class="form card" data-form="settings">
      <label>Nom <input name="name" value="${esc(p.name)}" required></label>
      <label>Date de naissance <input type="date" name="birth" value="${p.birth}" required></label>
      <label>Exercices par jour <select name="size"><option value="3" ${Number(s.size) === 3 ? 'selected' : ''}>3 (≈ 10 min)</option><option value="5" ${Number(s.size) !== 3 ? 'selected' : ''}>5 (≈ 15-20 min)</option></select></label>
      <label>Jour de repos <select name="restDay">${DAYS.map((d, i) => `<option value="${i}" ${Number(s.restDay) === i ? 'selected' : ''}>${d}</option>`).join('')}<option value="-1" ${Number(s.restDay) === -1 ? 'selected' : ''}>aucun (déconseillé)</option></select></label>
      <label>Heure du rappel quotidien <input type="time" name="reminder" value="${s.reminder}"></label>
      <label class="check"><input type="checkbox" name="sound" ${s.sound ? 'checked' : ''}> <span>Son du clicker et du minuteur</span></label>
      <button class="btn">Enregistrer</button>
    </form>
    <section class="card"><h2>🔔 Rappel et widget</h2>
      ${isNative ? `<p class="small">Une notification chaque jour à ${s.reminder}, sauf si le programme est terminé.</p><button class="btn ghost block" data-action="notif">${notifState === 'granted' ? '✅ Notifications activées' : '🔔 Activer les notifications'}</button>
      <p class="small muted">Widget : faites un appui long sur l'écran d'accueil, puis Widgets › Joline Éducation.</p>`
    : '<p class="small muted">Les rappels quotidiens et le widget sont disponibles dans l\'application Android.</p>'}</section>
    <section class="card"><h2>💾 Sauvegarde</h2>
      <button class="btn ghost block" data-action="export">⬇️ Exporter une sauvegarde</button>
      <label class="btn ghost block">⬆️ Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-action="import" hidden></label>
      <button class="btn ghost block" data-action="replan">🔄 Recalculer le programme du jour</button>
      <button class="btn ghost block" data-action="reset">🗑️ Tout effacer</button></section>`;
};

// ---------------------------------------------------------------------------
// Fiche d'exercice
// ---------------------------------------------------------------------------
function videoLinks(ex) {
  const [fr, en] = VIDEOS[ex.id] || [`${ex.title} chiot éducation positive`, `${ex.title} puppy training`];
  const url = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  const target = isNative ? '' : ' target="_blank" rel="noopener"';
  return `<h3>Voir en vidéo</h3>
    <div class="videos">
      <a class="btn video" href="${url(fr)}"${target}>▶️ Vidéos en français</a>
      <a class="btn video ghost" href="${url(en)}"${target}>▶️ En anglais</a>
    </div>
    <p class="small muted">Recherches YouTube : choisissez des vidéos d'éducation positive (sans punition, sans collier étrangleur).</p>`;
}

let timer = null;
function stopTimer() { clearInterval(timer); timer = null; }

function openEx(id) {
  stopTimer();
  const ex = byId(id);
  const p = prog(state, id);
  const now = today();
  const c = CATS[ex.cat];
  const week = ageWeeks(state.profile.birth, now);
  const avail = isAvailable(state, ex, week);
  const lvl = Math.min(p.level, LEVELS - 1);
  const mode = modeFor(state, now);
  const caution = ['doux', 'leger', 'repos'].includes(mode) && ex.cat !== 'bienetre'
    ? `<p class="alert">💚 Aujourd'hui elle est ${MOODS[checkin(state, now)?.mood]?.label.toLowerCase() || 'fragile'} : séance très courte, niveau facile, arrêtez au moindre signe de stress.</p>` : '';
  $('#modal-body').innerHTML = `
    <p class="muted small">${c.icon} ${c.label} · ${ex.minutes} min · dès ${ex.minWeek} semaines</p>
    <h2>${esc(ex.title)}</h2>
    <p class="why">${esc(ex.why)}</p>
    ${caution}
    <div class="levels">${ex.levels.map((l, i) => `<div class="lvl ${i < p.level ? 'ok' : i === lvl && p.level < LEVELS ? 'cur' : ''}"><b>${i < p.level ? '✅' : `N${i + 1}`}</b> ${esc(l)}</div>`).join('')}</div>
    ${isMastered(state, id) ? '<p class="info">🎓 Acquis ! Pratiquez-le de temps en temps et dans des lieux nouveaux.</p>' : `<p class="small muted">Objectif : <b>niveau ${lvl + 1}</b> · ${p.wins}/${WINS_TO_LEVEL} séances réussies</p>`}
    <h3>Étapes</h3>
    <ol class="steps">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${videoLinks(ex)}
    ${ex.tips?.length ? `<h3>Astuces</h3>${ex.tips.map((t) => `<p class="tipline">💡 ${esc(t)}</p>`).join('')}` : ''}
    ${ex.avoid?.length ? `<h3>À éviter</h3>${ex.avoid.map((t) => `<p class="tipline">🚫 ${esc(t)}</p>`).join('')}` : ''}
    ${avail ? `
    <div class="tools">
      <button class="btn ghost" data-action="timer" data-min="${ex.minutes}"><span id="timer-label">⏱️ Minuteur ${ex.minutes} min</span></button>
      <button class="btn clicker" data-action="click">Clic !</button>
    </div>
    <h3>Comment ça s'est passé ?</h3>
    <div class="rate">
      <button class="rate-btn" data-action="rate" data-id="${id}" data-r="1">😕<small>Difficile</small></button>
      <button class="rate-btn" data-action="rate" data-id="${id}" data-r="2">🙂<small>En progrès</small></button>
      <button class="rate-btn" data-action="rate" data-id="${id}" data-r="3">🤩<small>Réussi</small></button>
    </div>
    <p class="small muted">« Réussi » : 8 essais sur 10 au niveau actuel. Terminez toujours sur une réussite, même facile.</p>`
    : `<p class="alert">🔒 Pas encore débloqué : ${week < ex.minWeek ? `à partir de ${ex.minWeek} semaines` : `commencez d'abord : ${(ex.needs || []).map((n) => byId(n).title).join(', ')}`}.</p>`}`;
  const d = $('#modal');
  if (!d.open) d.showModal();
}

// ---------------------------------------------------------------------------
// Navigation et événements
// ---------------------------------------------------------------------------
const ROUTES = ['jour', 'programme', 'bienetre', 'points', 'progres', 'plus'];
function render() {
  const r = location.hash.slice(1);
  const route = ROUTES.includes(r) ? r : 'jour';
  $('#view').innerHTML = views[route]();
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${route}`));
}
function rerender() { const y = scrollY; render(); scrollTo(0, y); }
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
$('#modal').addEventListener('close', stopTimer);

function afterCheckin(now, gained) {
  replan(state, now);
  save(); rerender();
  const m = modeFor(state, now);
  toast(`${gained ? `+${gained} pts · ` : ''}${MODES[m].label}`);
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  const id = el.dataset.id;
  const now = today();
  switch (el.dataset.action) {
    case 'open': openEx(id); break;
    case 'close': $('#modal').close(); break;
    case 'welcome': state.settings.welcomed = true; save(); rerender(); break;
    case 'mood': afterCheckin(now, setCheckin(state, now, { mood: el.dataset.mood })); break;
    case 'skip-rest': state.checkins[now] = { ...(state.checkins[now] || { mood: 'bien' }), skipRest: true }; replan(state, now); save(); rerender(); break;
    case 'need': {
      const g = toggleNeed(state, now, el.dataset.need);
      save(); rerender(); if (g) toast(`+${g} pts · besoin comblé 🦴`);
      break;
    }
    case 'swap': {
      const next = swap(state, now, id);
      save(); rerender();
      toast(next ? `Remplacé par : ${byId(next).title}` : 'Pas d\'autre exercice adapté aujourd\'hui');
      break;
    }
    case 'extra': {
      const plan = planFor(state, now);
      const pool = EXERCISES.filter((x) => !plan.includes(x.id) && isAvailable(state, x, ageWeeks(state.profile.birth, now)) && !isMastered(state, x.id));
      const slot = SLOTS[plan.length % SLOTS.length];
      const pick = pool.find((x) => slot.cats.includes(x.cat)) || pool[0];
      if (pick) { plan.push(pick.id); save(); rerender(); openEx(pick.id); } else toast('Tous les exercices disponibles sont faits !');
      break;
    }
    case 'click': beep(); el.classList.add('pulse'); setTimeout(() => el.classList.remove('pulse'), 120); break;
    case 'timer': {
      if (timer) { stopTimer(); $('#timer-label').textContent = '⏱️ Minuteur arrêté'; break; }
      let left = Number(el.dataset.min) * 60;
      const lab = $('#timer-label');
      const tick = () => {
        lab.textContent = `⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} (toucher pour arrêter)`;
        if (left-- <= 0) {
          stopTimer(); lab.textContent = '⏱️ Terminé ! Finissez sur une réussite';
          beep(880, 0.25, 0.4); setTimeout(() => beep(1100, 0.3, 0.4), 300);
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
        }
      };
      tick(); timer = setInterval(tick, 1000);
      break;
    }
    case 'rate': {
      const r = Number(el.dataset.r);
      const res = logSession(state, id, now, r);
      const plan = planFor(state, now);
      if (!plan.includes(id)) plan.push(id);
      const bonus = dailyBonuses(state, now);
      save(); $('#modal').close(); rerender();
      const pts = res.points + bonus;
      const ptxt = pts ? ` · +${pts} pts` : '';
      if (res.mastered) toast(`🎓 « ${byId(id).title} » est acquis !${ptxt}`, 4000);
      else if (res.levelUp) toast(`⭐ Niveau ${prog(state, id).level + 1} débloqué !${ptxt}`, 3500);
      else if (res.struggling) toast('Deux séances difficiles : revenez à une étape plus facile et terminez sur une réussite.', 5000);
      else if (res.capped && !pts) toast('Plafond de points du jour atteint : elle a bien travaillé, place au repos 💚', 4000);
      else toast(`${r === 3 ? 'Super séance ! 🤩' : r === 2 ? 'Ça progresse 👍' : 'Pas grave : on facilite la prochaine fois.'}${ptxt}`);
      if (plan.every((x) => doneToday(state, x, now))) setTimeout(() => toast(`🎉 Programme terminé ! ${plural(streak(state, now), 'jour', 'jours')} de suite 🔥`, 3500), 3000);
      break;
    }
    case 'redeem': {
      const w = state.rewards.find((x) => x.id === id);
      if (w && confirm(`Échanger ${w.cost} points contre « ${w.label} » ?`) && redeem(state, now, w)) { save(); rerender(); toast(`🎁 Récompense débloquée : ${w.label} !`, 3500); }
      break;
    }
    case 'del-reward':
      if (confirm('Supprimer cette récompense de la boutique ?')) { state.rewards = state.rewards.filter((x) => x.id !== id); save(); rerender(); }
      break;
    case 'notif': requestNotifications().then((r) => { notifState = r; nativeSoon(0); rerender(); }); break;
    case 'export': download(`${state.profile.name}-education-${today()}.json`, JSON.stringify(state, null, 2)); break;
    case 'replan': delete state.plans[now]; delete state.swapped[now]; save(); location.hash = '#jour'; render(); toast('Programme recalculé'); break;
    case 'reset':
      if (confirm('Effacer toute la progression et les points ? (Pensez à exporter une sauvegarde.)')) { state = defaults(); save(); location.hash = '#jour'; render(); }
      break;
    default: break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  const now = today();
  if (el.dataset.action === 'stress') {
    const c = state.checkins[now] || { mood: 'bien' };
    const set = new Set(c.stress || []);
    if (el.checked) set.add(el.dataset.sign); else set.delete(el.dataset.sign);
    afterCheckin(now, setCheckin(state, now, { mood: c.mood, stress: [...set] }));
  }
  if (el.dataset.action === 'import' && el.files[0]) {
    el.files[0].text().then((t) => {
      const s = JSON.parse(t);
      if (!s.progress || !s.profile) throw new Error('format');
      if (!confirm('Remplacer la progression actuelle par cette sauvegarde ?')) return;
      localStorage.setItem(KEY, JSON.stringify(s)); state = load(); render(); toast('Sauvegarde restaurée');
    }).catch(() => toast('Fichier de sauvegarde invalide'));
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'reward') {
    state.rewards.push({ id: Date.now().toString(36), icon: d.icon.trim() || '🎁', label: d.label.trim(), cost: Math.max(10, Number(d.cost) || 100) });
    save(); rerender(); toast('Récompense ajoutée');
  }
  if (f.dataset.form === 'settings') {
    const changed = d.birth !== state.profile.birth || Number(d.size) !== Number(state.settings.size) || Number(d.restDay) !== Number(state.settings.restDay);
    state.profile.name = d.name.trim() || 'Joline';
    state.profile.birth = d.birth;
    state.settings.size = Number(d.size);
    state.settings.restDay = Number(d.restDay);
    state.settings.reminder = d.reminder || '18:00';
    state.settings.sound = d.sound === 'on';
    if (changed) replan(state, today());
    save(); rerender(); toast('Réglages enregistrés');
  }
});

function download(name, content) {
  if (isNative) { shareFile(name, content).catch(() => toast("Impossible d'enregistrer le fichier")); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------------------------------------------------------------------------
// Android : rappel quotidien et widget
// ---------------------------------------------------------------------------
let notifState = null;
function widgetPayload(now) {
  const plan = planFor(state, now);
  const done = plan.filter((x) => doneToday(state, x, now)).length;
  const next = plan.find((x) => !doneToday(state, x, now));
  const c = checkin(state, now);
  const r = rankOf(earned(state));
  return {
    date: now, name: state.profile.name, age: ageText(state.profile.birth, now),
    done, total: plan.length, streak: streak(state, now), points: balance(state),
    rankIcon: r.icon, rank: r.label, mood: c ? MOODS[c.mood].icon : '',
    mode: MODES[modeFor(state, now)].label,
    next: next ? `${CATS[byId(next).cat].icon} ${byId(next).title}` : '',
  };
}
function nativeSoon(delay = 1200) {
  if (!isNative) return;
  clearTimeout(nativeSoon.t);
  nativeSoon.t = setTimeout(() => {
    const now = today();
    const plan = planFor(state, now);
    const first = plan.find((x) => !doneToday(state, x, now));
    scheduleDaily({
      time: state.settings.reminder, name: state.profile.name, skipToday: !first,
      todayHint: first ? byId(first).title : '', today: now, addDays,
    }).catch(() => {});
    updateWidget(widgetPayload(now)).catch(() => {});
  }, delay);
}

render();
if (isNative) {
  notificationStatus().then(async (st) => {
    notifState = st;
    if (st === 'prompt' || st === 'prompt-with-rationale') notifState = await requestNotifications();
    nativeSoon(0);
  }).catch(() => {});
} else if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rerender(); nativeSoon(0); } });
