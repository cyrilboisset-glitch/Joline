import { CATS, EXERCISES, PRINCIPLES, VIDEOS } from './exercises.js';
import {
  today, addDays, diffDays, ageWeeks, planFor, swap, logSession, doneToday, prog, isAvailable,
  isMastered, streak, bestStreak, activeDays, byId, BADGES, LEVELS, WINS_TO_LEVEL, SLOTS,
} from './plan.js';
import { isNative, shareFile, scheduleDaily, notificationStatus, requestNotifications } from './native.js';

// ---------------------------------------------------------------------------
// État
// ---------------------------------------------------------------------------
const KEY = 'joline-education-v1';
const defaults = () => ({
  profile: { name: 'Joline', birth: '2026-09-27' },
  settings: { size: 5, reminder: '18:00', sound: true, welcomed: false },
  progress: {}, plans: {}, swapped: {}, notes: [],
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
  // On ne garde que les programmes des 60 derniers jours.
  const limit = addDays(today(), -60);
  for (const k of Object.keys(state.plans)) if (k < limit) delete state.plans[k];
  for (const k of Object.keys(state.swapped)) if (k < limit) delete state.swapped[k];
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("Impossible d'enregistrer sur cet appareil."); }
  scheduleSoon();
}

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const frDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', o);
function toast(msg, ms = 2600) {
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
  return `${Math.floor(d / 30.44)} mois`;
}
const levelDots = (p) => Array.from({ length: LEVELS }, (_, i) => `<span class="dot ${i < p.level ? 'on' : ''}"></span>`).join('');

// Son du clicker et fin de minuteur (Web Audio, sans fichier).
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
// Vues
// ---------------------------------------------------------------------------
const views = {};

function exCard(id, date) {
  const ex = byId(id);
  const p = prog(state, id);
  const done = doneToday(state, id, date);
  const c = CATS[ex.cat];
  const status = isMastered(state, id) ? '🎓 Acquis · entretien' : p.logs.length ? `Niveau ${p.level + 1} · ${p.wins}/${WINS_TO_LEVEL} réussites` : '✨ Nouveau';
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

views.jour = () => {
  const now = today();
  const plan = planFor(state, now);
  save();
  const done = plan.filter((id) => doneToday(state, id, now)).length;
  const pct = plan.length ? done / plan.length : 0;
  const st = streak(state, now);
  const total = plan.reduce((n, id) => n + byId(id).minutes, 0);
  const pr = PRINCIPLES[diffDays('2026-01-01', now) % PRINCIPLES.length];
  const C = 2 * Math.PI * 34;
  const welcome = state.settings.welcomed ? '' : `<section class="card welcome">
    <h2>Bienvenue ! 🎓</h2>
    <p>Chaque jour, ${state.profile.name} reçoit un petit programme adapté à son âge et à ses progrès : environ ${total} minutes, à répartir en plusieurs moments.</p>
    <p>Après chaque exercice, notez comment ça s'est passé : <b>3 séances réussies</b> font passer au niveau suivant, et l'exercice est <b>acquis</b> au niveau 3.</p>
    <p class="small muted">Matériel utile : petites friandises (ou croquettes), une pochette, un harnais, une longe de 10 m, un tapis et un sifflet.</p>
    <button class="btn" data-action="welcome">C'est parti !</button></section>`;
  return `
    <section class="hero card">
      <svg class="ring" viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r="34" class="ring-bg"/>
        <circle cx="40" cy="40" r="34" class="ring-fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/>
        <text x="40" y="46" text-anchor="middle">${done}/${plan.length}</text>
      </svg>
      <div>
        <p class="muted small cap">${frDate(now)}</p>
        <h1>${pct === 1 ? 'Bravo ! 🎉' : `Programme de ${esc(state.profile.name)}`}</h1>
        <p class="muted small">${ageText(state.profile.birth, now)} · ≈ ${total} min · 🔥 ${st} jour${st > 1 ? 's' : ''} de suite</p>
      </div>
    </section>
    ${welcome}
    <div class="list">${plan.map((id) => exCard(id, now)).join('')}</div>
    ${pct === 1 ? '<section class="card done-card"><p>Programme terminé pour aujourd\'hui ! Le reste de la journée : siestes, balades, câlins. 🐾</p><button class="btn ghost" data-action="extra">➕ Un exercice de plus</button></section>' : ''}
    <section class="card tip"><h2>💡 ${esc(pr[0])}</h2><p>${esc(pr[1])}</p></section>
    <p class="disclaimer">Répartissez les exercices dans la journée : 2 à 3 petites séances valent mieux qu'une longue.</p>`;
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
      <p class="small muted">Les exercices se débloquent avec l'âge et les prérequis. Touchez un exercice pour le pratiquer en dehors du programme.</p>
    </section>
    ${Object.entries(CATS).map(([cat, c]) => `<section class="card"><h2>${c.icon} ${c.label}</h2><div class="list">${EXERCISES.filter((e) => e.cat === cat).map((e) => {
      const p = prog(state, e.id);
      const avail = isAvailable(state, e, week);
      const lock = !avail ? (week < e.minWeek ? `🔒 dès ${e.minWeek} semaines (${frDate(addDays(state.profile.birth, e.minWeek * 7), { day: 'numeric', month: 'short' })})` : `🔒 après : ${(e.needs || []).map((n) => byId(n).title).join(', ')}`) : '';
      return `<button class="row ${avail ? '' : 'locked'}" data-action="open" data-id="${e.id}">
        <span class="row-title">${esc(e.title)}</span>
        <span class="row-meta">${lock || (isMastered(state, e.id) ? '🎓 Acquis' : p.logs.length ? `Niveau ${p.level + 1}` : 'Pas commencé')} <span class="dots">${levelDots(p)}</span></span>
      </button>`;
    }).join('')}</div></section>`).join('')}`;
};

views.progres = () => {
  const now = today();
  const days = activeDays(state);
  const sessions = Object.values(state.progress).reduce((n, p) => n + p.logs.length, 0);
  // Calendrier des 12 dernières semaines (lundi en premier).
  const startOffset = (new Date(`${now}T12:00:00`).getDay() + 6) % 7;
  const start = addDays(now, -(7 * 11 + startOffset));
  const counts = {};
  for (const p of Object.values(state.progress)) for (const l of p.logs) counts[l.date] = (counts[l.date] || 0) + 1;
  let cells = '';
  for (let i = 0; i < 84; i++) {
    const d = addDays(start, i);
    const n = counts[d] || 0;
    const lvl = d > now ? 'future' : n === 0 ? 'l0' : n < 3 ? 'l1' : n < 5 ? 'l2' : 'l3';
    cells += `<span class="cell ${lvl}" title="${d} : ${n} séance(s)"></span>`;
  }
  const perCat = Object.entries(CATS).map(([k, c]) => {
    const exs = EXERCISES.filter((e) => e.cat === k);
    const lv = exs.reduce((n, e) => n + prog(state, e.id).level, 0);
    return `<div class="bar-row"><span>${c.icon} ${c.label}</span><div class="progress"><span style="width:${(lv / (exs.length * LEVELS)) * 100}%"></span></div></div>`;
  }).join('');
  const recent = EXERCISES.flatMap((e) => prog(state, e.id).logs.map((l) => ({ ...l, e }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const R = ['', '😕 Difficile', '🙂 En progrès', '🤩 Réussi'];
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

views.conseils = () => `
  <h1 class="page-title">Conseils</h1>
  <section class="card"><h2>🎯 Les règles d'or</h2>${PRINCIPLES.map(([t, d]) => `<details><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}</section>
  <section class="card"><h2>🍗 Les récompenses</h2>
    <p>• <b>Maison</b> : croquettes de sa ration.</p>
    <p>• <b>Dehors</b> : poulet cuit, fromage, saucisse pour chien, en tout petits morceaux (de la taille d'un petit pois).</p>
    <p>• <b>Jackpot</b> : plusieurs friandises une par une, pour les grandes réussites et le rappel.</p>
    <p>• Les friandises ne doivent pas dépasser 10 % de la ration : retirez-les de la gamelle les jours de grosses séances.</p>
    <p>• Le jeu, la course et le reniflage sont aussi des récompenses.</p>
  </section>
  <section class="card"><h2>🗣️ Le marqueur « Oui ! » (ou clicker)</h2>
    <p>Chargez le marqueur : dites « Oui ! » (ou cliquez), puis donnez une friandise, 10 fois de suite, sans rien demander.</p>
    <p>Ensuite, il marque l'instant exact du bon comportement. Le clicker est disponible dans chaque exercice.</p>
  </section>
  <section class="card"><h2>🐕 Le whippet</h2>
    <p>• Sensible, affectueux et très rapide : éducation douce et ludique, séances courtes.</p>
    <p>• Instinct de poursuite fort : rappel et « Laisse » sont les priorités, et la liberté se donne en lieu clos tant que le rappel n'est pas fiable.</p>
    <p>• Pendant la croissance (jusqu'à 12-14 mois) : pas de sauts, ni de sprints prolongés, ni de virages serrés.</p>
    <p>• Elle a froid facilement : séances dehors courtes en hiver, avec un manteau.</p>
  </section>
  <section class="card"><h2>🚩 Quand demander de l'aide</h2>
    <p>Consultez un éducateur en méthodes positives ou un vétérinaire comportementaliste si vous observez :</p>
    <p>• une peur qui s'aggrave ;</p>
    <p>• des grognements quand on s'approche de sa gamelle ou de ses objets ;</p>
    <p>• une détresse importante quand elle est seule ;</p>
    <p>• des morsures qui ne diminuent pas après 5 mois.</p>
  </section>`;

views.reglages = () => {
  const s = state.settings;
  const p = state.profile;
  return `
    <h1 class="page-title">Réglages</h1>
    <form class="form card" data-form="settings">
      <label>Nom <input name="name" value="${esc(p.name)}" required></label>
      <label>Date de naissance <input type="date" name="birth" value="${p.birth}" required></label>
      <label>Exercices par jour <select name="size"><option value="3" ${Number(s.size) === 3 ? 'selected' : ''}>3 (≈ 10 min)</option><option value="5" ${Number(s.size) !== 3 ? 'selected' : ''}>5 (≈ 15-20 min)</option></select></label>
      <label>Heure du rappel quotidien <input type="time" name="reminder" value="${s.reminder}"></label>
      <label class="check"><input type="checkbox" name="sound" ${s.sound ? 'checked' : ''}> <span>Son du clicker et du minuteur</span></label>
      <button class="btn">Enregistrer</button>
    </form>
    <section class="card">
      <h2>🔔 Rappel quotidien</h2>
      ${isNative ? `<p class="small">Une notification chaque jour à ${s.reminder}, sauf si le programme du jour est déjà terminé.</p><button class="btn ghost block" data-action="notif">${notifState === 'granted' ? '✅ Notifications activées' : '🔔 Activer les notifications'}</button>`
    : '<p class="small muted">Les rappels quotidiens sont disponibles dans l\'application Android.</p>'}
    </section>
    <section class="card">
      <h2>💾 Sauvegarde</h2>
      <button class="btn ghost block" data-action="export">⬇️ Exporter une sauvegarde</button>
      <label class="btn ghost block">⬆️ Restaurer une sauvegarde<input type="file" accept="application/json,.json" data-action="import" hidden></label>
      <button class="btn ghost block" data-action="replan">🔄 Recalculer le programme du jour</button>
      <button class="btn ghost block" data-action="reset">🗑️ Tout effacer</button>
    </section>`;
};

// Liens de recherche vidéo (YouTube). Dans l'appli Android, le lien s'ouvre
// dans l'application YouTube ou le navigateur.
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

// ---------------------------------------------------------------------------
// Fiche d'exercice
// ---------------------------------------------------------------------------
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
  $('#modal-body').innerHTML = `
    <p class="muted small">${c.icon} ${c.label} · ${ex.minutes} min · dès ${ex.minWeek} semaines</p>
    <h2>${esc(ex.title)}</h2>
    <p class="why">${esc(ex.why)}</p>
    <div class="levels">${ex.levels.map((l, i) => `<div class="lvl ${i < p.level ? 'ok' : i === lvl && p.level < LEVELS ? 'cur' : ''}"><b>${i < p.level ? '✅' : `N${i + 1}`}</b> ${esc(l)}</div>`).join('')}</div>
    ${isMastered(state, id) ? '<p class="info">🎓 Exercice acquis ! Pratiquez-le de temps en temps et dans des lieux nouveaux pour l\'entretenir.</p>' : `<p class="small muted">Objectif actuel : <b>niveau ${lvl + 1}</b> · ${p.wins}/${WINS_TO_LEVEL} séances réussies</p>`}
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
    <p class="small muted">« Réussi » : 8 essais sur 10 au niveau actuel. Une seule réussite compte par jour.</p>`
    : `<p class="alert">🔒 Pas encore débloqué : ${week < ex.minWeek ? `à partir de ${ex.minWeek} semaines` : `commencez d'abord : ${(ex.needs || []).map((n) => byId(n).title).join(', ')}`}.</p>`}`;
  const d = $('#modal');
  if (!d.open) d.showModal();
}

// ---------------------------------------------------------------------------
// Événements
// ---------------------------------------------------------------------------
const ROUTES = ['jour', 'programme', 'progres', 'conseils', 'reglages'];
function render() {
  const r = location.hash.slice(1);
  const route = ROUTES.includes(r) ? r : 'jour';
  $('#view').innerHTML = views[route]();
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${route}`));
}
function rerender() { const y = scrollY; render(); scrollTo(0, y); }
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
$('#modal').addEventListener('close', stopTimer);

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  const id = el.dataset.id;
  const now = today();
  switch (el.dataset.action) {
    case 'open': openEx(id); break;
    case 'close': $('#modal').close(); break;
    case 'welcome': state.settings.welcomed = true; save(); rerender(); break;
    case 'swap': {
      const next = swap(state, now, id);
      save(); rerender();
      toast(next ? `Remplacé par : ${byId(next).title}` : 'Pas d\'autre exercice disponible');
      break;
    }
    case 'extra': {
      const plan = planFor(state, now);
      const slot = SLOTS[plan.length % SLOTS.length];
      const pool = EXERCISES.filter((x) => !plan.includes(x.id) && isAvailable(state, x, ageWeeks(state.profile.birth, now)) && !isMastered(state, x.id));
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
          stopTimer(); lab.textContent = '⏱️ Terminé ! Arrêtez sur une réussite';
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
      if (!planFor(state, now).includes(id)) state.plans[now].push(id);
      save(); $('#modal').close(); rerender();
      if (res.mastered) toast(`🎓 « ${byId(id).title} » est acquis ! Bravo ${state.profile.name} !`, 4000);
      else if (res.levelUp) toast(`⭐ Niveau ${prog(state, id).level + 1} débloqué !`, 3500);
      else if (res.struggling) toast('Deux séances difficiles : revenez à une étape plus facile et terminez sur une réussite.', 5000);
      else toast(r === 3 ? 'Super séance ! 🤩' : r === 2 ? 'Ça progresse 👍' : 'Pas grave : on facilite la prochaine fois.');
      const plan = planFor(state, now);
      if (plan.every((x) => doneToday(state, x, now))) setTimeout(() => toast(`🎉 Programme du jour terminé ! ${streak(state, now)} jour(s) de suite 🔥`, 4000), 2700);
      break;
    }
    case 'notif':
      requestNotifications().then((r) => { notifState = r; scheduleSoon(0); rerender(); });
      break;
    case 'export': download(`${state.profile.name}-education-${today()}.json`, JSON.stringify(state, null, 2)); break;
    case 'replan': delete state.plans[now]; delete state.swapped[now]; save(); location.hash = '#jour'; render(); toast('Programme recalculé'); break;
    case 'reset':
      if (confirm('Effacer toute la progression ? (Pensez à exporter une sauvegarde.)')) { state = defaults(); save(); location.hash = '#jour'; render(); }
      break;
    default: break;
  }
});

document.addEventListener('change', (e) => {
  const el = e.target;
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
  if (e.target.dataset.form !== 'settings') return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target));
  const birthChanged = d.birth !== state.profile.birth || Number(d.size) !== Number(state.settings.size);
  state.profile.name = d.name.trim() || 'Joline';
  state.profile.birth = d.birth;
  state.settings.size = Number(d.size);
  state.settings.reminder = d.reminder || '18:00';
  state.settings.sound = d.sound === 'on';
  if (birthChanged) delete state.plans[today()];
  save(); rerender(); toast('Réglages enregistrés');
});

function download(name, content) {
  if (isNative) { shareFile(name, content).catch(() => toast("Impossible d'enregistrer le fichier")); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

// ---------------------------------------------------------------------------
// Rappel quotidien (Android)
// ---------------------------------------------------------------------------
let notifState = null;
function scheduleSoon(delay = 1200) {
  if (!isNative) return;
  clearTimeout(scheduleSoon.t);
  scheduleSoon.t = setTimeout(() => {
    const now = today();
    const plan = planFor(state, now);
    const doneNow = plan.length && plan.every((x) => doneToday(state, x, now));
    const first = plan.find((x) => !doneToday(state, x, now));
    scheduleDaily({
      time: state.settings.reminder, name: state.profile.name, skipToday: doneNow,
      todayHint: first ? byId(first).title : '', today: now, addDays,
    }).catch(() => {});
  }, delay);
}

render();
if (isNative) {
  notificationStatus().then(async (st) => {
    notifState = st;
    if (st === 'prompt' || st === 'prompt-with-rationale') notifState = await requestNotifications();
    scheduleSoon(0);
  }).catch(() => {});
} else if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { rerender(); scheduleSoon(0); } });
