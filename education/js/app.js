import { CATS, EXERCISES, PRINCIPLES, VIDEOS } from './exercises.js';
import {
  today, addDays, diffDays, ageWeeks, weekday, planFor, replan, swap, logSession, doneToday, prog, isAvailable,
  isMastered, streak, bestStreak, activeDays, byId, BADGES, LEVELS, WINS_TO_LEVEL, SLOTS,
  MOODS, STRESS_SIGNS, NEEDS, MODES, modeFor, checkin, setCheckin, toggleNeed, wellbeingScore, fearPeriod,
  maxSessions, sessionsOn, hardOn, DAILY_TRAINING_CAP, trainingPointsOn, earned, balance, rankOf, redeem,
  DEFAULT_REWARDS, dailyBonuses,
} from './plan.js';
import { backupPanel, bindBackupUI, startAutoBackup } from '../../js/backup.js';
import { createSync, syncPanel, bindSyncUI, syncConfig, statusText, uploadPhoto, downloadPhoto, removePhoto } from '../../js/sync.js';
import { PHASES, phaseById, suggestPhase, putPhoto, getPhoto, delPhoto, readPhoto, chapters, ageAt, frShort, rangeText, milestones, exportHtml, exportPages } from './album.js';
import { shareImages } from './native.js';
import { isNative, shareFile, scheduleList, notificationStatus, requestNotifications, updateWidget } from './native.js';
import { DEFAULT_WORK, WEEKDAYS, dayInfo, sessionTimes, aloneWarning, importCalendar, fmtH, fmtDur, toMin, maxAlone } from './work.js';
import {
  DEFAULT_ARRIVAL, PREP, BRING, DOCS, ASK, arrivalState, guideDay, timeline, pottyAdvice, todayStats, LOG_TYPES, minOfDay, startDate,
} from './arrival.js';

// ---------------------------------------------------------------------------
// État
// ---------------------------------------------------------------------------
const KEY = 'joline-education-v1';
const defaults = () => ({
  profile: { name: 'Joline', birth: '2026-09-27' },
  settings: { size: 5, reminder: '18:00', sound: true, welcomed: false, restDay: 0, work: { ...DEFAULT_WORK } },
  progress: {}, plans: {}, swapped: {}, checkins: {}, needs: {}, ledger: [], album: [], rewards: DEFAULT_REWARDS.map((r) => ({ ...r })),
  workData: {}, arrival: { ...DEFAULT_ARRIVAL, logs: [], checks: {} },
});
function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!s) return d;
    return {
      ...d, ...s, profile: { ...d.profile, ...s.profile },
      settings: { ...d.settings, ...s.settings, work: { ...DEFAULT_WORK, ...(s.settings?.work || {}) } },
      arrival: { ...d.arrival, ...(s.arrival || {}) },
    };
  } catch { return d; }
}
let state = load();
function save() {
  const limit = addDays(today(), -60);
  for (const k of Object.keys(state.plans)) if (k < limit) delete state.plans[k];
  for (const k of Object.keys(state.swapped)) if (k < limit) delete state.swapped[k];
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("Impossible d'enregistrer sur cet appareil."); }
  nativeSoon();
  sync?.push();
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
function exCard(id, date, time) {
  const ex = byId(id);
  const p = prog(state, id);
  const done = doneToday(state, id, date);
  const c = CATS[ex.cat];
  const status = isMastered(state, id) ? '🎓 Acquis · entretien' : p.logs.length ? `Niveau ${p.level + 1} · ${p.wins}/${WINS_TO_LEVEL}` : '✨ Nouveau';
  return `<div class="ex ${done ? 'done' : ''}">
    <button class="ex-main" data-action="open" data-id="${id}">
      <span class="ex-icon">${done ? '✅' : c.icon}</span>
      <span class="ex-body">
        <span class="ex-cat">${time != null ? `<b class="ex-time">🕑 ${fmtH(time)}</b> · ` : ''}${c.label} · ${ex.minutes} min</span>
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
const KIND_ICON = { matin: '🌅', aprem: '🌇', repos: '🏡', conge: '🏖️', ferie: '🎉' };
function freeText(info) {
  const f = info.free.map(([a, b]) => `${fmtH(a)}–${fmtH(b)}`).join(' et ');
  return `Libre ${f}${info.away ? ` · absent ${fmtDur(info.away[1] - info.away[0])}${info.carer ? ` · 🤝 avec ${esc(info.carer)}` : ''}` : ''}${info.note ? ` · 📝 ${esc(info.note)}` : ''}`;
}
function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
function countdown(ms) {
  const m = Math.round(ms / 60000);
  if (m <= 0) return 'maintenant';
  return `dans ${fmtDur(m)}`;
}

function arrivalCard(now) {
  const a = arrivalState(state);
  const gd = guideDay(state, now);
  if (!a.start) {
    const until = diffDays(now, a.pickupDate);
    if (until < -1 || until > 14) return '';
    return `<a class="card arrival-card" href="#arrivee"><span class="big">🏡</span><span class="grow"><b>${until > 0 ? `Arrivée ${until === 1 ? 'demain' : `dans ${until} jours`}` : until === 0 ? "C'est le grand jour !" : 'Elle est arrivée ?'}</b><br><small>Préparer la maison, les papiers, le trajet, puis « Débuter » à l'arrivée.</small></span><span>›</span></a>`;
  }
  if (gd === null) return '';
  const tl = timeline(state, now);
  const nm = nowMin();
  const next = tl.items.find((x) => x.min >= nm - 5);
  const pa = pottyAdvice(state);
  const pot = pa.asleep ? '😴 Elle dort' : pa.due ? `🌿 Pipi ${countdown(pa.due - Date.now())}` : '🌿 Notez ses pipis';
  return `<a class="card arrival-card" href="#arrivee"><span class="big">🧭</span><span class="grow"><b>Guide de l'arrivée · ${tl.theme.title}</b><br><small>${pot}${next ? ` · ${fmtH(next.min)} ${esc(next.title)}` : ''}</small></span><span>›</span></a>`;
}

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
  const info = dayInfo(state, now);
  const linked = state.settings.work.linked;
  const todo = plan.filter((id) => !doneToday(state, id, now));
  const times = linked ? sessionTimes(info, plan.length) : [];
  const timeOf = {};
  plan.forEach((id, i) => { if (times[i] != null) timeOf[id] = times[i]; });
  const alone = aloneWarning(state, info);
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
    ${arrivalCard(now)}
    ${welcome}
    ${linked ? `<a class="card plan-card" href="#planning"><span class="plan-kind">${KIND_ICON[info.kind]}</span><span class="grow"><b>${info.label}</b><br><small class="muted">${freeText(info)}</small></span><span class="muted">›</span></a>` : ''}
    ${alone ? `<section class="card warn"><p>🏠 ${alone}</p></section>` : ''}
    ${c ? '' : `<section class="card checkin"><h2>💚 Comment va ${esc(state.profile.name)} aujourd'hui ?</h2>${moodPicker(now, true)}<p class="small muted">Le programme s'adapte à son état. Plus de détails dans l'onglet Bien-être.</p></section>`}
    ${MODES[mode].text ? `<section class="card mode-card mode-${mode}"><h2>${MODES[mode].label}</h2><p>${MODES[mode].text}</p>${mode === 'off' ? '<button class="btn ghost" data-action="skip-rest">Faire le programme normal quand même</button>' : ''}</section>` : ''}
    ${fear ? `<section class="card warn"><p>🌱 ${fear}</p></section>` : ''}
    ${hard >= 3 ? '<section class="card warn"><p>😮‍💨 <b>Trois séances difficiles aujourd\'hui.</b> Arrêtez l\'éducation pour la journée : jeu libre, flair, câlins. Demain, on reprend plus facile.</p></section>' : ''}
    ${sess >= max ? `<section class="card warn"><p>🛑 <b>${sess} séances aujourd'hui</b> : c'est assez pour son âge. Le cerveau a besoin de repos pour retenir.</p></section>` : ''}
    <div class="list">${plan.map((id) => exCard(id, now, timeOf[id])).join('')}</div>
    ${linked && todo.length && times.length ? '<p class="small muted center">🕑 Heures conseillées selon votre planning : des séances courtes, réparties sur vos moments libres.</p>' : ''}
    ${pct === 1 ? `<section class="card done-card"><p>Programme terminé ! Le reste de la journée : siestes, balades, câlins. 🐾</p>${sess < max && hard < 3 && ['normal', 'excite'].includes(mode) ? '<button class="btn ghost" data-action="extra">➕ Un exercice de plus</button>' : ''}</section>` : ''}
    <section class="card"><h2>🦴 Ses besoins du jour</h2>${needsChips(now)}</section>
    <section class="card tip"><h2>💡 ${esc(pr[0])}</h2><p>${esc(pr[1])}</p></section>`;
};

let guideSel = null;
views.arrivee = () => {
  const a = arrivalState(state);
  const now = today();
  if (!a.start) {
    const until = diffDays(now, a.pickupDate);
    const ck = (list, group) => list.map(([k, l]) => `<label class="check-row ${a.checks[`${group}:${k}`] ? 'on' : ''}"><input type="checkbox" data-action="arr-check" data-key="${group}:${k}" ${a.checks[`${group}:${k}`] ? 'checked' : ''}> <span>${esc(l)}</span></label>`).join('');
    const done = (list, group) => list.filter(([k]) => a.checks[`${group}:${k}`]).length;
    const info = dayInfo(state, a.pickupDate);
    return `
    <h1 class="page-title">Arrivée de ${esc(state.profile.name)} 🏡</h1>
    <section class="card hero-arr">
      <p class="cap"><b>${frDate(a.pickupDate)}</b> · ${until > 1 ? `dans ${until} jours` : until === 1 ? 'demain' : until === 0 ? "aujourd'hui" : 'date passée'}</p>
      <p>🕙 ${esc(a.pickupTime.replace(':', ' h '))} chez l'éleveur · 🚗 départ ${esc(a.leaveTime.replace(':', ' h '))}</p>
      <p class="small muted">${ageText(state.profile.birth, a.pickupDate)} à son arrivée · ${info.label.toLowerCase()} ce jour-là</p>
      <button class="btn block go" data-action="arr-start">🏠 On est arrivés ! Débuter le guide</button>
      <p class="small muted">Touchez ce bouton en arrivant à la maison : le guide suit ensuite l'heure réelle, étape par étape.</p>
    </section>
    <details class="card" ${until > 0 ? 'open' : ''}><summary>🧰 Préparer la maison <small class="muted">${done(PREP, 'prep')}/${PREP.length}</small></summary>${ck(PREP, 'prep')}</details>
    <details class="card" ${until <= 1 ? 'open' : ''}><summary>🎒 À emporter dimanche <small class="muted">${done(BRING, 'bring')}/${BRING.length}</small></summary>${ck(BRING, 'bring')}</details>
    <section class="card"><h2>🕙 ${esc(a.pickupTime.replace(':', ' h '))} · Chez l'éleveur</h2>
      <h3>Documents à recevoir</h3>${ck(DOCS, 'docs')}
      <h3>Questions à poser</h3>${ASK.map((q) => `<p class="tipline">❓ ${esc(q)}</p>`).join('')}
      <p class="tipline">🧸 Frottez le tissu sur sa mère et sa fratrie, et emportez-le.</p>
      <p class="tipline">🌿 Juste avant de partir : un pipi chez l'éleveur.</p></section>
    <section class="card"><h2>🚗 ${esc(a.leaveTime.replace(':', ' h '))} · Le trajet</h2>
      <p>• Dans sa caisse attachée, ou sur les genoux d'un passager, sur un plaid. Jamais libre dans la voiture.</p>
      <p>• Conduite douce, voiture tempérée, voix calme. Si elle pleure, ne la sortez pas de la caisse en roulant.</p>
      <p>• Pas de pause sur les aires d'autoroute : ses vaccins ne sont pas complets. Si une pause est nécessaire, sur une serviette, à l'écart.</p>
      <p>• Elle peut baver ou vomir : c'est le stress, pas grave.</p></section>
    <form class="form card" data-form="arrival">
      <h2>Réglages de l'arrivée</h2>
      <label>Date <input type="date" name="pickupDate" value="${a.pickupDate}" required></label>
      <label>Rendez-vous chez l'éleveur <input type="time" name="pickupTime" value="${a.pickupTime}" required></label>
      <label>Départ de chez l'éleveur <input type="time" name="leaveTime" value="${a.leaveTime}" required></label>
      <button class="btn">Enregistrer</button>
    </form>`;
  }
  const sd = startDate(state);
  const maxDay = Math.min(6, Math.max(0, diffDays(sd, now)));
  const day = guideSel != null ? guideSel : maxDay;
  const date = addDays(sd, day);
  const tl = timeline(state, date);
  const isToday = date === now;
  const nm = nowMin();
  const curIdx = isToday ? tl.items.reduce((k, x, i) => (x.min <= nm ? i : k), -1) : -1;
  const next = isToday ? tl.items[curIdx + 1] : null;
  const cur = curIdx >= 0 ? tl.items[curIdx] : null;
  const pa = pottyAdvice(state);
  const st = todayStats(state, now);
  let potty = '';
  if (isToday) {
    if (pa.asleep) potty = `<p class="potty sleep">😴 ${pa.msg}</p>`;
    else if (!pa.due) potty = `<p class="potty">🌿 ${pa.msg}</p>`;
    else {
      const ms = pa.due - Date.now();
      potty = `<p class="potty ${ms <= 0 ? 'now' : ms < 15 * 60000 ? 'soon' : ''}">🌿 Prochaine sortie pipi : <b>${ms <= 0 ? 'MAINTENANT' : `${fmtH(minOfDay(pa.due))} (${countdown(ms)})`}</b>${pa.reasons.length ? ` <small>après ${pa.reasons.join(', ')}</small>` : ''}</p>`;
      if (pa.awakeMin != null && pa.awakeMin > 75) potty += `<p class="potty soon">😴 Éveillée depuis ${fmtDur(pa.awakeMin)} : proposez une sieste au calme avec un objet à mâcher.</p>`;
    }
  }
  return `
    <h1 class="page-title">Guide de l'arrivée</h1>
    <div class="day-tabs">${Array.from({ length: 7 }, (_, i) => `<button class="${i === day ? 'on' : ''} ${i > maxDay ? 'future' : ''}" data-action="guide-day" data-day="${i}">J${i + 1}</button>`).join('')}</div>
    ${isToday ? `<section class="card now-card">
      <p class="clock">${fmtH(nm)}</p>
      ${cur ? `<p class="small muted">En ce moment</p><h2>${cur.icon} ${esc(cur.title)}</h2><p>${esc(cur.text)}</p>` : '<h2>Bonne journée !</h2>'}
      ${next ? `<p class="next">Ensuite à <b>${fmtH(next.min)}</b> (${countdown((next.min - nm) * 60000)}) : ${next.icon} ${esc(next.title)}</p>` : ''}
      ${potty}
      <div class="log-btns">${Object.entries(LOG_TYPES).map(([k, [i, l]]) => `<button data-action="arr-log" data-type="${k}"><span>${i}</span><small>${l}</small></button>`).join('')}</div>
      <p class="small muted center">Aujourd'hui : ${st.dehors} dehors · ${st.accidents} accident${st.accidents > 1 ? 's' : ''} · ${st.repas} repas</p>
    </section>` : ''}
    <section class="card"><h2>${tl.theme.title}</h2>${tl.theme.goals.map((g) => `<p>✔️ ${esc(g)}</p>`).join('')}<p class="small muted">💡 ${esc(tl.theme.tip)}</p></section>
    <section class="card plan-mini"><p>${KIND_ICON[tl.info.kind]} <b>${tl.info.label}</b> · ${freeText(tl.info)}</p></section>
    ${tl.warn ? `<section class="card warn"><p>🏠 ${tl.warn}</p><p class="small">Si vous avez pu poser des congés, importez le Calendrier (Plus › Mon planning) : la journée passera en « congé ».</p></section>` : ''}
    <section class="card"><h2>Heure par heure</h2><div class="timeline">${tl.items.map((x, i) => `<div class="tl ${isToday && i < curIdx ? 'past' : ''} ${i === curIdx ? 'cur' : ''} ${x.night ? 'night' : ''}"><span class="tl-h">${fmtH(x.min)}</span><div><b>${x.icon} ${esc(x.title)}</b><p class="small">${esc(x.text)}</p></div></div>`).join('')}</div></section>
    ${isToday && st.logs.length ? `<section class="card"><h2>Journal du jour</h2>${[...st.logs].reverse().map((l) => `<div class="log"><span>${fmtH(minOfDay(l.t))}</span><span class="grow">${LOG_TYPES[l.type][0]} ${LOG_TYPES[l.type][1]}</span></div>`).join('')}<button class="btn ghost block" data-action="arr-undo">↩️ Annuler le dernier</button></section>` : ''}
    <section class="card"><h2>🌙 Les nuits</h2>
      <p>• Les 3 premières nuits sont souvent difficiles : elle dort près de vous, c'est normal et ce n'est pas une mauvaise habitude.</p>
      <p>• Pleurs : vérifiez d'abord le besoin (pipi). Ensuite, présence calme, sans la sortir de la caisse pour jouer.</p>
      <p>• Le panier pourra s'éloigner progressivement de votre lit après 1 à 2 semaines.</p></section>
    <details class="card"><summary>⚙️ Corriger le début du guide</summary>
      <p class="small">Début enregistré : ${new Date(a.start).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}</p>
      <button class="btn ghost block" data-action="arr-reset">Revenir avant l'arrivée</button></details>`;
};

views.planning = () => {
  const w = state.settings.work;
  const wd = state.workData || {};
  const now = today();
  const nLeaves = Object.keys(wd.leaves || {}).filter((d) => d >= now).length;
  const week = ageWeeks(state.profile.birth, now);
  const days = Array.from({ length: 14 }, (_, i) => addDays(now, i)).map((d) => {
    const info = dayInfo(state, d);
    const t = sessionTimes(info, Number(state.settings.size) === 3 ? 3 : 5);
    const warn = aloneWarning(state, info);
    return `<div class="pl-day ${info.kind}"><div class="pl-date"><b>${frDate(d, { weekday: 'short' })}</b><small>${frDate(d, { day: 'numeric', month: 'short' })}</small></div>
      <div class="grow"><b>${KIND_ICON[info.kind]} ${info.label}</b><br><small class="muted">${freeText(info)}</small>
      ${t.length ? `<br><small>🎓 ${t.map(fmtH).join(' · ')}</small>` : ''}${warn ? '<br><small class="neg">⚠️ absence trop longue pour elle</small>' : ''}${info.half ? `<br><small>${info.half}</small>` : ''}</div></div>`;
  }).join('');
  return `
    <h1 class="page-title">Mon planning</h1>
    <section class="card">
      <h2>🔗 Calendrier congés</h2>
      <p class="small">Le cycle matin / après-midi est calculé comme dans votre appli Calendrier congés. Pour ajouter vos <b>congés</b> et <b>fériés chômés</b> :</p>
      <p class="small">1. Dans <b>Calendrier congés</b>, touchez <b>Exporter</b> et enregistrez le fichier.<br>2. Ici, touchez <b>Importer</b> et choisissez ce fichier.<br>3. Recommencez quand vous posez de nouveaux congés.</p>
      <label class="btn block">📥 Importer depuis Calendrier congés<input type="file" accept="application/json,.json" data-action="import-cal" hidden></label>
      <p class="small muted">${wd.importedAt ? `Dernier import : ${new Date(wd.importedAt).toLocaleDateString('fr-FR')} · ${nLeaves} jour${nLeaves > 1 ? 's' : ''} de congé à venir` : 'Aucun import pour l\'instant.'}</p>
    </section>
    <section class="card"><h2>14 prochains jours</h2><div class="pl-list">${days}</div>
      <p class="small muted">🎓 = heures conseillées pour les séances d'éducation, dans vos moments libres. Seule, elle ne doit pas dépasser ${fmtDur(maxAlone(week))} à son âge.</p></section>
    <form class="form card" data-form="work">
      <h2>Mes horaires</h2>
      <label class="check"><input type="checkbox" name="linked" ${w.linked ? 'checked' : ''}> <span>Caler l'éducation sur mon planning</span></label>
      <div class="two"><label>Départ (poste du matin) <input type="time" name="amLeave" value="${w.amLeave}"></label>
      <label>Disponible dès <input type="time" name="amFree" value="${w.amFree}"></label></div>
      <div class="two"><label>Libre jusqu'à (poste d'après-midi) <input type="time" name="pmFree" value="${w.pmFree}"></label>
      <label>Retour à la maison <input type="time" name="pmBack" value="${w.pmBack}"></label></div>
      <div class="two"><label>Lever <input type="time" name="wake" value="${w.wake}"></label>
      <label>Coucher <input type="time" name="bed" value="${w.bed}"></label></div>
      <h2>Quand je travaille</h2>
      <label class="check"><input type="checkbox" name="partner" ${w.partner ? 'checked' : ''}> <span>Ma compagne est à la maison (elle travaille le week-end)</span></label>
      <label>Prénom ou nom affiché <input name="partnerName" value="${esc(w.partnerName)}"></label>
      <p class="small muted">Jours où elle est à la maison :</p>
      <div class="days">${[1, 2, 3, 4, 5, 6, 0].map((i) => `<label class="${(w.partnerDays || []).map(Number).includes(i) ? 'on' : ''}"><input type="checkbox" name="pd${i}" ${(w.partnerDays || []).map(Number).includes(i) ? 'checked' : ''}> ${WEEKDAYS[i].slice(0, 3)}</label>`).join('')}</div>
      <label class="check"><input type="checkbox" name="sitter" ${w.sitter ? 'checked' : ''}> <span>Les autres jours aussi, quelqu'un s'occupe d'elle</span></label>
      <button class="btn">Enregistrer</button>
    </form>`;
};

// ---------------------------------------------------------------------------
// Album photo
// ---------------------------------------------------------------------------
async function hydratePhotos(root) {
  for (const img of root.querySelectorAll('img[data-photo]')) {
    const id = img.dataset.photo;
    let src = await getPhoto(id).catch(() => null);
    if (!src && syncConfig()) {
      src = await downloadPhoto(id).catch(() => null);
      if (src) await putPhoto(id, src).catch(() => {});
    }
    if (src) { img.src = src; img.classList.add('ready'); } else img.closest('.pol')?.classList.add('missing');
  }
}
const photoTile = (p, i) => `<button class="pol" style="--r:${((i * 37) % 7) - 3}deg" data-action="photo-edit" data-id="${esc(p.id)}">
  <img data-photo="${esc(p.id)}" alt="">${p.cover ? '<span class="cover-star">⭐</span>' : ''}
  <span class="pol-cap">${esc(p.caption || '')}</span><small>${frShort(p.date)} · ${ageAt(state, p.date)}</small></button>`;

views.album = () => {
  const chs = chapters(state);
  const n = (state.album || []).length;
  return `
    <h1 class="page-title">📸 L'album de ${esc(state.profile.name)}</h1>
    <section class="card album-actions">
      <label class="btn block">＋ Ajouter des photos<input type="file" accept="image/*" multiple data-action="photo-add" hidden></label>
      ${n ? `<div class="two"><button class="btn ghost" data-action="album-html">✨ Album web</button><button class="btn ghost" data-action="album-pages">🖼️ Pages à partager</button></div>
      <p class="small muted">« Album web » : un seul fichier à ouvrir sur n'importe quel téléphone ou ordinateur. « Pages » : une image par page, idéale pour WhatsApp ou Instagram.</p>` : ''}
    </section>
    ${n ? '' : `<section class="card album-empty"><p class="big">📷</p><p>Ajoutez des photos de ${esc(state.profile.name)} : l'appli les range en chapitres selon sa phase d'éducation (arrivée, socialisation, premiers apprentissages, balades, adolescence, dressage…).</p><p class="small muted">La date de prise de vue est lue dans la photo. Touchez une photo pour changer sa phase, ajouter une légende ou la relier à un exercice.</p></section>`}
    ${chs.map((ch) => {
      const ms = milestones(state, ch, byId);
      return `<section class="chapter" style="--a:${ch.phase.color[0]};--b:${ch.phase.color[1]};--ink:${ch.phase.ink}">
        <header><span class="ch-ic">${ch.phase.icon}</span><h2>${esc(ch.phase.label)}</h2><p>${esc(rangeText(state, ch))}</p></header>
        ${ms.length ? `<p class="ms">${ms.map((m) => `<span>🎓 ${esc(m.title)}</span>`).join('')}</p>` : ''}
        <div class="pol-grid">${ch.photos.map(photoTile).join('')}</div></section>`;
    }).join('')}`;
};

function phaseOptions(sel, auto) {
  return `${auto ? `<option value="">Automatique (selon la date)</option>` : ''}${PHASES.map((p) => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${p.icon} ${p.label}</option>`).join('')}`;
}
function exOptions(sel) {
  const started = EXERCISES.filter((e) => prog(state, e.id).logs.length);
  const list = started.length ? started : EXERCISES;
  return `<option value="">Aucun</option>${list.map((e) => `<option value="${e.id}" ${sel === e.id ? 'selected' : ''}>${CATS[e.cat].icon} ${esc(e.title)}</option>`).join('')}`;
}
function openPhoto(id) {
  const p = state.album.find((x) => x.id === id);
  if (!p) return;
  $('#modal-body').innerHTML = `
    <div class="photo-big"><img data-photo="${esc(p.id)}" alt=""></div>
    <form class="form" data-form="photo" data-id="${esc(p.id)}">
      <label>Phase d'éducation <select name="phase">${phaseOptions(p.phase)}</select></label>
      <label>Légende <input name="caption" value="${esc(p.caption || '')}" maxlength="80" placeholder="Premier « assis » réussi !"></label>
      <label>Date <input type="date" name="date" value="${p.date}" required></label>
      <label>Exercice lié <select name="ex">${exOptions(p.ex)}</select></label>
      <label class="check"><input type="checkbox" name="cover" ${p.cover ? 'checked' : ''}> <span>Photo de couverture de l'album</span></label>
      <button class="btn">Enregistrer</button>
    </form>
    <button class="btn ghost block" data-action="photo-del" data-id="${esc(p.id)}">🗑️ Retirer de l'album</button>`;
  const d = $('#modal');
  if (!d.open) d.showModal();
  hydratePhotos($('#modal-body'));
}
function openBatch(ids) {
  $('#modal-body').innerHTML = `
    <h2>${ids.length} photo${ids.length > 1 ? 's' : ''} ajoutée${ids.length > 1 ? 's' : ''} 📸</h2>
    <div class="batch">${ids.map((id) => `<img data-photo="${esc(id)}" alt="">`).join('')}</div>
    <form class="form" data-form="photo-batch" data-ids="${esc(ids.join(','))}">
      <label>Phase d'éducation <select name="phase">${phaseOptions('', true)}</select></label>
      <label>Légende (facultatif, pour toutes) <input name="caption" maxlength="80"></label>
      <label>Exercice lié (facultatif) <select name="ex">${exOptions('')}</select></label>
      <button class="btn">Ranger dans l'album</button>
    </form>`;
  const d = $('#modal');
  if (!d.open) d.showModal();
  hydratePhotos($('#modal-body'));
}
// Envoie à l'autre téléphone les photos pas encore partagées.
let uploading = false;
async function uploadPending() {
  if (!syncConfig() || uploading) return;
  uploading = true;
  try {
    for (const p of (state.album || []).filter((x) => !x.up)) {
      const data = await getPhoto(p.id).catch(() => null);
      if (!data) continue;
      if (await uploadPhoto(p.id, data).catch(() => false)) {
        const cur = state.album.find((x) => x.id === p.id);
        if (cur) { cur.up = true; save(); }
      }
    }
  } finally { uploading = false; }
}
async function addPhotos(files) {
  const ids = [];
  toast(`Import de ${files.length} photo${files.length > 1 ? 's' : ''}…`, 6000);
  for (const f of files) {
    try {
      const r = await readPhoto(f);
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await putPhoto(id, r.data);
      state.album.push({ id, date: r.date, phase: suggestPhase(state, r.date), caption: '', added: Date.now() });
      ids.push(id);
    } catch { toast('Une photo n\'a pas pu être lue'); }
  }
  save(); rerender();
  uploadPending();
  if (ids.length) openBatch(ids);
}
async function exportAlbum(kind) {
  if (!state.album.length) return;
  toast('Préparation de l\'album…', 8000);
  try {
    if (kind === 'html') {
      const html = await exportHtml(state, byId);
      download(`Album-${state.profile.name}.html`, html, 'text/html');
    } else {
      const pages = await exportPages(state);
      if (isNative) await shareImages(pages, `L'album de ${state.profile.name}`);
      else for (const pg of pages) { const a = document.createElement('a'); a.href = pg.data; a.download = pg.name; document.body.appendChild(a); a.click(); a.remove(); await new Promise((r) => setTimeout(r, 300)); }
    }
    toast('Album prêt ✨');
  } catch { toast('Impossible de créer l\'album'); }
}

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
    <a class="card album-link" href="#album"><span class="big">📸</span><span class="grow"><b>L'album de ${esc(state.profile.name)}</b><br><small class="muted">${(state.album || []).length ? `${state.album.length} photo${state.album.length > 1 ? 's' : ''} · ${chapters(state).length} chapitre${chapters(state).length > 1 ? 's' : ''}` : 'Ajoutez ses premières photos'}</small></span><span class="muted">›</span></a>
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
    ${backupPanel()}
    ${syncPanel(sync.status)}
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
    <a class="card plan-card" href="#planning"><span class="plan-kind">🗓️</span><span class="grow"><b>Mon planning</b><br><small class="muted">Lien avec Calendrier congés, horaires, heures des séances</small></span><span class="muted">›</span></a>
    <a class="card plan-card" href="#arrivee"><span class="plan-kind">🏡</span><span class="grow"><b>Guide de l'arrivée</b><br><small class="muted">Préparation, jour J heure par heure, première semaine</small></span><span class="muted">›</span></a>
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
const ROUTES = ['jour', 'programme', 'bienetre', 'points', 'progres', 'plus', 'arrivee', 'planning', 'album'];
const TAB_OF = { arrivee: 'jour', planning: 'plus', album: 'progres' };
function render() {
  const r = location.hash.slice(1);
  const route = ROUTES.includes(r) ? r : 'jour';
  $('#view').innerHTML = views[route]();
  hydratePhotos($('#view'));
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${TAB_OF[route] || route}`));
}
function rerender() { const y = scrollY; render(); scrollTo(0, y); }
addEventListener('hashchange', () => { guideSel = null; render(); scrollTo(0, 0); });

// Partage entre téléphones (même réglage que la partie Santé).
let pendingRender = false;
const typing = () => ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName) && $('#view').contains(document.activeElement);
var sync = createSync({
  app: 'education',
  getState: () => state,
  applyState: (s) => {
    localStorage.setItem(KEY, JSON.stringify(s));
    state = load();
    if (typing() || $('#modal').open) pendingRender = true; else rerender();
    nativeSoon();
  },
  onStatus: (st) => {
    document.querySelectorAll('.sync-status').forEach((x) => { x.innerHTML = statusText(st); });
    document.querySelectorAll('.sync-dot').forEach((x) => { x.dataset.state = syncConfig() ? st.state : 'off'; });
  },
  sets: ['ledger', 'arrival.logs', 'progress.*.logs', 'album'],
  exclude: ['settings.sound', 'settings.welcomed'],
});
const flushRender = () => setTimeout(() => { if (pendingRender && !typing() && !$('#modal').open) { pendingRender = false; rerender(); } }, 50);
document.addEventListener('focusout', flushRender);
$('#modal').addEventListener('close', flushRender);
bindSyncUI({ toast, onChange: () => { sync.start(); rerender(); setTimeout(uploadPending, 3000); } });
// Le guide et l'accueil suivent l'heure réelle : rafraîchissement régulier.
setInterval(() => {
  const r = location.hash.slice(1) || 'jour';
  const busy = $('#modal').open || ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
  if (!document.hidden && !busy && (r === 'arrivee' || r === 'jour')) rerender();
}, 30000);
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
    case 'photo-edit': openPhoto(id); break;
    case 'photo-del':
      if (confirm('Retirer cette photo de l\'album ?')) {
        state.album = state.album.filter((x) => x.id !== id);
        delPhoto(id).catch(() => {}); // la copie en ligne reste, comme sauvegarde
        save(); $('#modal').close(); rerender();
      }
      break;
    case 'album-html': exportAlbum('html'); break;
    case 'album-pages': exportAlbum('pages'); break;
    case 'close': $('#modal').close(); break;
    case 'welcome': state.settings.welcomed = true; save(); rerender(); break;
    case 'arr-start':
      if (confirm(`${state.profile.name} est arrivée à la maison ? Le guide démarre maintenant.`)) {
        state.arrival.start = Date.now(); state.arrival.logs = [];
        guideSel = null; replan(state, now); save(); rerender(); scrollTo(0, 0);
        toast('Bienvenue à la maison ! 🏡 Première étape : pipi.', 4000);
      }
      break;
    case 'arr-reset':
      if (confirm('Revenir avant l\'arrivée ? Le journal du guide sera effacé.')) { state.arrival.start = null; state.arrival.logs = []; replan(state, now); save(); rerender(); }
      break;
    case 'arr-log': {
      const type = el.dataset.type;
      state.arrival.logs.push({ t: Date.now(), type });
      if (state.arrival.logs.length > 600) state.arrival.logs = state.arrival.logs.slice(-600);
      save(); rerender();
      const msg = { pipi: 'Bravo ! Fête calme et friandise 🌿', caca: 'Parfait 💩👍', accident: 'Pas de punition : nettoyez au produit enzymatique et sortez-la plus souvent.', repas: 'Pipi dans 15 minutes 🌿', dodo: 'Chut… bonne sieste 😴', reveil: 'Réveil : pipi tout de suite ! 🌿', jeu: 'Après le jeu : pipi 🌿' }[type];
      toast(msg, 3500);
      break;
    }
    case 'arr-undo': state.arrival.logs.pop(); save(); rerender(); break;
    case 'guide-day': guideSel = Number(el.dataset.day); rerender(); break;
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
  if (el.dataset.action === 'arr-check') {
    state.arrival.checks[el.dataset.key] = el.checked; save(); rerender();
  }
  if (el.dataset.action === 'import-cal' && el.files[0]) {
    el.files[0].text().then((t) => {
      state.workData = importCalendar(t);
      state.settings.work.linked = true;
      save(); rerender();
      toast(`Calendrier importé : ${Object.keys(state.workData.leaves).length} jours de congé`, 3500);
    }).catch(() => toast('Ce fichier n\'est pas une sauvegarde de Calendrier congés'));
    el.value = '';
  }
  if (el.dataset.action === 'photo-add' && el.files.length) {
    addPhotos([...el.files]);
    el.value = '';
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
  if (f.dataset.form === 'photo') {
    const ph = state.album.find((x) => x.id === f.dataset.id);
    if (ph) {
      if (d.cover === 'on') for (const x of state.album) x.cover = false;
      Object.assign(ph, { phase: d.phase, caption: d.caption.trim(), date: d.date || ph.date, ex: d.ex || '', cover: d.cover === 'on' });
      save(); $('#modal').close(); rerender(); toast('Photo enregistrée');
    }
  }
  if (f.dataset.form === 'photo-batch') {
    const ids = f.dataset.ids.split(',');
    for (const ph of state.album.filter((x) => ids.includes(x.id))) {
      ph.phase = d.phase || suggestPhase(state, ph.date, d.ex ? byId(d.ex).cat : '');
      if (d.caption.trim()) ph.caption = d.caption.trim();
      if (d.ex) ph.ex = d.ex;
    }
    save(); $('#modal').close(); rerender(); toast('Photos rangées dans l\'album 📸');
  }
  if (f.dataset.form === 'arrival') {
    Object.assign(state.arrival, { pickupDate: d.pickupDate, pickupTime: d.pickupTime, leaveTime: d.leaveTime });
    save(); rerender(); toast('Arrivée enregistrée');
  }
  if (f.dataset.form === 'work') {
    const w = state.settings.work;
    for (const k of ['amLeave', 'amFree', 'pmFree', 'pmBack', 'wake', 'bed']) if (d[k]) w[k] = d[k];
    w.linked = d.linked === 'on'; w.sitter = d.sitter === 'on'; w.partner = d.partner === 'on';
    w.partnerName = (d.partnerName || '').trim() || 'ma compagne';
    w.partnerDays = [0, 1, 2, 3, 4, 5, 6].filter((i) => d[`pd${i}`] === 'on');
    save(); rerender(); toast('Horaires enregistrés');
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

function download(name, content, type = 'application/json') {
  if (isNative) { shareFile(name, content).catch(() => toast("Impossible d'enregistrer le fichier")); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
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
// Notifications des 7 prochains jours : séances calées sur le planning,
// et pendant la première semaine, les moments clés du guide de l'arrivée.
function atMin(date, min) { const [y, m, d] = date.split('-').map(Number); return new Date(y, m - 1, d, 0, min, 0); }
function notifications(now) {
  const out = [];
  const name = state.profile.name;
  const size = Number(state.settings.size) === 3 ? 3 : 5;
  for (let i = 0; i < 7; i++) {
    const date = addDays(now, i);
    const info = dayInfo(state, date);
    if (state.settings.work.linked) {
      const plan = i === 0 ? planFor(state, date) : null;
      const n = plan ? plan.length : size;
      const times = sessionTimes(info, n);
      times.forEach((m, k) => {
        if (plan && doneToday(state, plan[k], date)) return;
        const ex = plan ? byId(plan[k]) : null;
        out.push({ at: atMin(date, m), title: `🎓 ${name} : séance ${k + 1}/${n}`, body: ex ? `${CATS[ex.cat].icon} ${ex.title} (${ex.minutes} min)` : 'Une petite séance d\'éducation de 2 à 5 minutes 🐾' });
      });
    } else if (!(i === 0 && planFor(state, date).every((x) => doneToday(state, x, date)))) {
      out.push({ at: atMin(date, toMin(state.settings.reminder)), title: `🎓 Éducation de ${name}`, body: 'Le programme du jour vous attend 🐾' });
    }
    if (guideDay(state, date) !== null) {
      for (const x of timeline(state, date).items) if (x.notify) out.push({ at: atMin(date, x.min), title: `${x.icon} ${x.title.replace(' ⚠️ vous êtes au travail', '')}`, body: x.text.slice(0, 140) });
    }
  }
  if (guideDay(state, now) !== null) {
    const pa = pottyAdvice(state);
    if (!pa.asleep && pa.due) out.push({ at: new Date(Math.max(pa.due, Date.now() + 60000)), title: `🌿 Sortie pipi pour ${name}`, body: 'C\'est l\'heure : coin pipi, en laisse, en silence. « Oui ! » et friandise dès qu\'elle fait.' });
  }
  return out;
}

function nativeSoon(delay = 1200) {
  if (!isNative) return;
  clearTimeout(nativeSoon.t);
  nativeSoon.t = setTimeout(() => {
    const now = today();
    scheduleList(notifications(now)).catch(() => {});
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
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rerender(); nativeSoon(0); if (syncConfig() && sync.status.state !== 'ok') sync.start(); } });
sync.start();
bindBackupUI({ toast, onRestored: (full) => { if (full) location.reload(); else rerender(); } });
startAutoBackup();
setTimeout(uploadPending, 4000);
