// Programme du jour, bien-être, progrès et points.
import { EXERCISES, CATS } from './exercises.js';

const DAY = 86400000;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const fmt = (t) => new Date(t).toISOString().slice(0, 10);
export const addDays = (s, n) => fmt(parse(s) + n * DAY);
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
export const weekday = (s) => new Date(parse(s)).getUTCDay(); // 0 = dimanche
export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const ageWeeks = (birth, on) => Math.floor(diffDays(birth, on) / 7);

export const LEVELS = 3;
export const WINS_TO_LEVEL = 3;

// Créneaux du programme quotidien.
export const SLOTS = [
  { id: 'focus', label: 'Éducation', cats: ['bases', 'laisse'] },
  { id: 'rappel', label: 'Rappel', cats: ['rappel'] },
  { id: 'monde', label: 'Découverte', cats: ['social', 'soins'] },
  { id: 'calme', label: 'Calme & bien-être', cats: ['calme', 'bienetre'] },
  { id: 'dressage', label: 'Dressage & jeux', cats: ['obeissance', 'tours', 'sport', 'jeux', 'levrier'] },
];
const ALL_CATS = Object.keys(CATS);

// ---------------------------------------------------------------------------
// Bien-être : humeur du jour et modes de programme
// ---------------------------------------------------------------------------
export const MOODS = {
  bien: { icon: '😊', label: 'En forme', score: 5 },
  excitee: { icon: '🤪', label: 'Très excitée', score: 3 },
  fatiguee: { icon: '😴', label: 'Fatiguée', score: 3 },
  stressee: { icon: '😟', label: 'Inquiète / stressée', score: 1 },
  malade: { icon: '🤒', label: 'Pas en forme', score: 1 },
};

export const STRESS_SIGNS = [
  ['baille', 'Bâillements hors fatigue'], ['truffe', 'Se lèche la truffe'], ['halete', 'Halète sans effort'],
  ['oreilles', 'Oreilles plaquées, queue basse'], ['evite', 'Évite, se cache'], ['tremble', 'Tremble'],
  ['gemit', 'Gémit, aboie beaucoup'], ['detruit', 'Destructions, mordille tout'], ['dort_mal', 'Sommeil agité'],
  ['mange_pas', 'Mange moins'],
];

export const NEEDS = [
  ['flair', '👃', 'Flair (10 min de reniflage)'],
  ['mastication', '🦴', 'Mastication ou léchage'],
  ['sommeil', '😴', 'Siestes respectées (18-20 h de sommeil pour un chiot)'],
  ['jeu', '🎾', 'Jeu libre avec vous'],
  ['social', '🐕', 'Contact positif (chien calme, personnes)'],
];

export const MODES = {
  normal: { label: 'Programme normal', text: '' },
  excite: { label: 'On commence par le calme', text: 'Elle est très excitée : le programme commence par un exercice de calme, et les séances restent courtes.' },
  leger: { label: 'Programme léger', text: 'Elle est fatiguée : 2 exercices doux seulement. Le sommeil fait partie de l\'apprentissage.' },
  doux: { label: 'Mode doux', text: 'Des signes de stress : pas de nouveauté aujourd\'hui, seulement des activités apaisantes et des exercices qu\'elle connaît. Si le stress dure plusieurs jours, parlez-en à votre vétérinaire.' },
  repos: { label: 'Repos', text: 'Elle n\'est pas en forme : pas d\'éducation aujourd\'hui. Repos, câlins et, si besoin, vétérinaire.' },
  arrivee: { label: 'Jour de l\'arrivée', text: 'Premier jour à la maison : pas d\'éducation. Elle découvre, dort et mange. Suivez le guide de l\'arrivée.' },
  installation: { label: 'Installation', text: 'Premiers jours : 3 mini-séances de 1 à 2 minutes, surtout du jeu et de la confiance.' },
  off: { label: 'Jour de repos', text: 'Jour de repos hebdomadaire : une balade de décompression, du flair et de la détente. Les apprentissages se consolident.' },
};

export function checkin(state, date) {
  return state.checkins[date] || null;
}

// Jour depuis l'arrivée à la maison (0 = jour J), d'après le guide de l'arrivée.
export function arrivalDay(state, date) {
  const st = state.arrival?.start;
  if (!st) return null;
  const d = new Date(st);
  const p = (n) => String(n).padStart(2, '0');
  const n = diffDays(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, date);
  return n >= 0 && n < 7 ? n : null;
}

export function modeFor(state, date) {
  const c = checkin(state, date);
  if (c?.mood === 'malade') return 'repos';
  if (c && (c.mood === 'stressee' || (c.stress || []).length >= 3)) return 'doux';
  const ad = arrivalDay(state, date);
  if (ad === 0) return 'arrivee';
  if (c?.mood === 'fatiguee') return 'leger';
  if (ad !== null && ad <= 2) return 'installation';
  if (Number(state.settings.restDay) === weekday(date) && !c?.skipRest) return 'off';
  if (c?.mood === 'excitee') return 'excite';
  return 'normal';
}

export function wellbeingScore(c) {
  if (!c) return null;
  return Math.max(0, MOODS[c.mood].score - Math.min((c.stress || []).length, 4) * 0.5);
}

// Périodes sensibles du développement.
export function fearPeriod(week) {
  if (week >= 8 && week <= 11) return 'Première période de peur (8-11 semaines) : évitez les expériences effrayantes, et privilégiez des découvertes très douces et positives.';
  if (week >= 26 && week <= 60) return 'Adolescence (6-14 mois) : une deuxième période de peur est possible, avec des peurs soudaines de choses connues. Restez patient, ne forcez rien et laissez de la distance.';
  return '';
}

export const maxSessions = (week) => (week < 26 ? 8 : 10);

// ---------------------------------------------------------------------------
// Progrès
// ---------------------------------------------------------------------------
export const byId = (id) => EXERCISES.find((e) => e.id === id);
export function prog(state, id) {
  return state.progress[id] || { level: 0, wins: 0, logs: [] };
}
export const isMastered = (state, id) => prog(state, id).level >= LEVELS;
export const isStarted = (state, id) => prog(state, id).logs.length > 0;

export function isAvailable(state, ex, week) {
  if (week < ex.minWeek) return false;
  if (ex.maxWeek && week > ex.maxWeek && !isStarted(state, ex.id)) return false;
  return (ex.needs || []).every((n) => isStarted(state, n));
}

function jitter(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}
function lastDate(state, id) {
  const l = prog(state, id).logs;
  return l.length ? l[l.length - 1].date : null;
}

// Priorité : alterner exercices en cours et nouveautés, sans en ouvrir trop.
function score(state, ex, date, newCount, openCount) {
  const p = prog(state, ex.id);
  const last = lastDate(state, ex.id);
  if (last === date) return -1000;
  let s;
  if (p.level >= LEVELS) s = 5 + Math.min(diffDays(last, date), 30) * 0.5;
  else if (p.logs.length) s = 45 + Math.min(diffDays(last, date), 10) * 12;
  else s = 78 - ex.minWeek * 0.5 - newCount * 20 - Math.max(0, openCount - 3) * 15;
  return s + jitter(`${date}|${ex.id}`) * 20;
}

export function pickFor(state, cats, date, exclude, { noNew = false, prefer = null } = {}) {
  const week = ageWeeks(state.profile.birth, date);
  let pool = EXERCISES.filter((e) => cats.includes(e.cat) && !exclude.includes(e.id) && isAvailable(state, e, week));
  if (noNew) pool = pool.filter((e) => isStarted(state, e.id) || e.cat === 'bienetre');
  if (!pool.length) return null;
  if (prefer) {
    const p = prefer.find((id) => pool.some((e) => e.id === id) && lastDate(state, id) !== date);
    if (p) return p;
  }
  const newCount = exclude.filter((id) => !isStarted(state, id)).length;
  const openCount = EXERCISES.filter((e) => cats.includes(e.cat) && isStarted(state, e.id) && !isMastered(state, e.id)).length;
  const sc = new Map(pool.map((e) => [e.id, score(state, e, date, newCount, openCount)]));
  pool.sort((a, b) => sc.get(b.id) - sc.get(a.id));
  return pool[0].id;
}

export function makePlan(state, date, keep = []) {
  const mode = modeFor(state, date);
  const ids = [...keep];
  const add = (cats, opts) => { const id = pickFor(state, cats, date, ids, opts); if (id && !ids.includes(id)) ids.push(id); };
  const SOOTHE = ['sniffari', 'mastication', 'massage', 'flair_avance', 'fouille', 'routine', 'tapis'];
  if (mode === 'repos') {
    add(['bienetre'], { prefer: ['massage', 'mastication'] });
  } else if (mode === 'arrivee') {
    add(['bienetre'], { prefer: ['mastication'] });
  } else if (mode === 'installation') {
    add(['bases'], { prefer: ['nom', 'regard'] });
    add(['calme'], { prefer: ['caisse'] });
    add(['bienetre', 'soins', 'jeux'], { prefer: ['mastication', 'pattes', 'massage'] });
  } else if (mode === 'off') {
    add(['bienetre', 'jeux'], { prefer: ['sniffari', 'fouille'] });
    add(['bienetre', 'jeux'], { prefer: ['flair_avance', 'mastication', 'massage'] });
  } else if (mode === 'leger') {
    add(['bienetre', 'calme', 'jeux'], { noNew: true, prefer: SOOTHE });
    add(['bienetre', 'calme', 'jeux'], { noNew: true, prefer: SOOTHE });
  } else if (mode === 'doux') {
    add(['bienetre', 'calme'], { noNew: true, prefer: SOOTHE });
    add(['bienetre', 'jeux'], { noNew: true, prefer: SOOTHE });
    add(['bases', 'rappel', 'tours'], { noNew: true }); // un exercice connu et réussi : confiance
  } else {
    const size = Number(state.settings.size) === 3 ? 3 : 5;
    let slots = size === 3 ? [SLOTS[0], SLOTS[1], SLOTS[4]] : SLOTS;
    if (mode === 'excite') slots = [SLOTS[3], ...slots.filter((s) => s.id !== 'calme')].slice(0, size);
    for (const slot of slots) {
      if (ids.length >= size + keep.length) break;
      add(slot.cats, mode === 'excite' && slot.id === 'calme' ? { prefer: ['calme_apres', 'tapis', 'massage'] } : {});
    }
    if (ids.length < size) add(ALL_CATS);
  }
  return ids;
}

export function planFor(state, date) {
  if (!state.plans[date]) state.plans[date] = makePlan(state, date);
  return state.plans[date];
}

// Recalcule le programme (après le bilan d'humeur) en gardant ce qui est fait.
export function replan(state, date) {
  const done = (state.plans[date] || []).filter((id) => doneToday(state, id, date));
  delete state.swapped[date];
  state.plans[date] = makePlan(state, date, done);
  return state.plans[date];
}

export function swap(state, date, id) {
  const plan = planFor(state, date);
  const ex = byId(id);
  const slot = SLOTS.find((s) => s.cats.includes(ex.cat)) || SLOTS[0];
  const tried = (state.swapped[date] ||= []);
  tried.push(id);
  const mode = modeFor(state, date);
  const noNew = ['doux', 'leger', 'repos', 'arrivee'].includes(mode);
  const next = pickFor(state, slot.cats, date, [...plan, ...tried], { noNew })
    || pickFor(state, ALL_CATS, date, [...plan, ...tried], { noNew });
  if (!next) return null;
  state.plans[date] = plan.map((x) => (x === id ? next : x));
  return next;
}

export function doneToday(state, id, date) {
  return prog(state, id).logs.some((l) => l.date === date);
}
export function sessionsOn(state, date) {
  return Object.values(state.progress).reduce((n, p) => n + p.logs.filter((l) => l.date === date).length, 0);
}
export function hardOn(state, date) {
  return Object.values(state.progress).reduce((n, p) => n + p.logs.filter((l) => l.date === date && l.r === 1).length, 0);
}

// ---------------------------------------------------------------------------
// Points de récompense
// ---------------------------------------------------------------------------
export const DAILY_TRAINING_CAP = 60;
const BASE = { 1: 4, 2: 6, 3: 10 };

export const RANKS = [
  [0, '🐣', 'Chiot curieux'], [150, '🌱', 'Apprentie'], [500, '📘', 'Élève appliquée'],
  [1200, '🤝', 'Bonne camarade'], [2500, '📣', 'As du rappel'], [5000, '🏅', 'Championne'],
  [9000, '👑', 'Légende des lévriers'],
];

export const DEFAULT_REWARDS = [
  { id: 'friandise', icon: '🦴', label: 'Une friandise spéciale à mâcher', cost: 120 },
  { id: 'calin', icon: '🛋️', label: 'Après-midi câlins et sieste au plaid', cost: 100 },
  { id: 'balade', icon: '🌲', label: 'Balade dans un lieu nouveau (forêt, plage)', cost: 250 },
  { id: 'jouet', icon: '🧸', label: 'Un nouveau jouet', cost: 350 },
  { id: 'fouille', icon: '🧩', label: 'Un nouveau jeu d\'intelligence', cost: 500 },
  { id: 'copain', icon: '🐕', label: 'Après-midi jeu avec un copain chien', cost: 300 },
  { id: 'coursing', icon: '🏁', label: 'Séance au cynodrome (adulte)', cost: 900 },
  { id: 'photo', icon: '📸', label: 'Séance photo souvenir', cost: 400 },
];

export function addPoints(state, date, pts, reason, key) {
  if (key && state.ledger.some((l) => l.key === key)) return 0;
  state.ledger.push({ date, pts, reason, ...(key ? { key } : {}) });
  return pts;
}
export const trainingPointsOn = (state, date) => state.ledger.filter((l) => l.date === date && l.kind === 'train').reduce((n, l) => n + l.pts, 0);
export const earned = (state) => state.ledger.filter((l) => l.pts > 0).reduce((n, l) => n + l.pts, 0);
export const balance = (state) => state.ledger.reduce((n, l) => n + l.pts, 0);
export function rankOf(total) {
  let r = RANKS[0];
  for (const x of RANKS) if (total >= x[0]) r = x;
  const next = RANKS[RANKS.indexOf(r) + 1] || null;
  return { min: r[0], icon: r[1], label: r[2], next };
}

export function redeem(state, date, reward) {
  if (balance(state) < reward.cost) return false;
  state.ledger.push({ date, pts: -reward.cost, reason: `${reward.icon} ${reward.label}` });
  return true;
}

// Enregistre une séance. r : 1 = difficile, 2 = en progrès, 3 = réussi.
export function logSession(state, id, date, r) {
  const p = { ...prog(state, id), logs: [...prog(state, id).logs] };
  const winToday = p.logs.some((l) => l.date === date && l.r === 3 && l.level === p.level);
  p.logs.push({ date, r, level: p.level });
  const out = { levelUp: false, mastered: false, struggling: false, points: 0, capped: false };
  if (r === 3 && !winToday && p.level < LEVELS) {
    p.wins += 1;
    if (p.wins >= WINS_TO_LEVEL) {
      p.level += 1;
      p.wins = 0;
      out.levelUp = true;
      out.mastered = p.level >= LEVELS;
    }
  }
  const last2 = p.logs.slice(-2);
  out.struggling = last2.length === 2 && last2.every((l) => l.r === 1);
  state.progress[id] = p;

  // Points : l'effort compte aussi, mais les points d'entraînement sont plafonnés
  // chaque jour pour ne jamais pousser à trop la faire travailler.
  const ex = byId(id);
  const room = DAILY_TRAINING_CAP - trainingPointsOn(state, date);
  const base = Math.max(0, Math.min(BASE[r], room));
  out.capped = base < BASE[r];
  if (base) { state.ledger.push({ date, pts: base, reason: `${CATS[ex.cat].icon} ${ex.title}`, kind: 'train' }); out.points += base; }
  if (out.levelUp && !out.mastered) out.points += addPoints(state, date, 25, `⭐ Niveau ${p.level + 1} : ${ex.title}`, `lvl:${id}:${p.level}`);
  if (out.mastered) out.points += addPoints(state, date, 50, `🎓 Acquis : ${ex.title}`, `master:${id}`);
  return out;
}

// Bonus de fin de journée (programme terminé, repos respecté, séries).
export function dailyBonuses(state, date) {
  let pts = 0;
  const plan = planFor(state, date);
  const mode = modeFor(state, date);
  if (plan.length && plan.every((id) => doneToday(state, id, date))) {
    pts += ['off', 'repos', 'arrivee'].includes(mode)
      ? addPoints(state, date, 15, '🌙 Repos respecté', `rest:${date}`)
      : addPoints(state, date, 20, '✅ Programme du jour terminé', `plan:${date}`);
  }
  const st = streak(state, date);
  for (const [n, b] of [[7, 50], [30, 200], [100, 500]]) {
    if (st >= n) pts += addPoints(state, date, b, `🔥 ${n} jours de suite`, `streak:${n}:${date.slice(0, 7)}`);
  }
  return pts;
}

export function setCheckin(state, date, data) {
  state.checkins[date] = { ...(state.checkins[date] || {}), ...data };
  return addPoints(state, date, 5, '💚 Bilan bien-être', `checkin:${date}`);
}

export function toggleNeed(state, date, need) {
  const day = (state.needs[date] ||= {});
  day[need] = !day[need];
  if (day[need]) return addPoints(state, date, 3, `${NEEDS.find((n) => n[0] === need)[1]} Besoin comblé`, `need:${date}:${need}`);
  return 0;
}

// ---------------------------------------------------------------------------
// Séries et badges
// ---------------------------------------------------------------------------
export function activeDays(state) {
  const set = new Set();
  for (const p of Object.values(state.progress)) for (const l of p.logs) set.add(l.date);
  return set;
}
export function streak(state, date) {
  const days = activeDays(state);
  let d = days.has(date) ? date : addDays(date, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
export function bestStreak(state) {
  const days = [...activeDays(state)].sort();
  let best = 0, cur = 0, prev = null;
  for (const d of days) {
    cur = prev && diffDays(prev, d) === 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = d;
  }
  return best;
}

const started = (s, ids) => ids.filter((id) => s.progress[id]?.logs.length).length;
export const BADGES = [
  { icon: '🌱', label: 'Première séance', test: (s) => activeDays(s).size >= 1 },
  { icon: '🔥', label: '7 jours de suite', test: (s) => bestStreak(s) >= 7 },
  { icon: '🏆', label: '30 jours de suite', test: (s) => bestStreak(s) >= 30 },
  { icon: '⭐', label: 'Premier niveau', test: (s) => Object.values(s.progress).some((p) => p.level >= 1) },
  { icon: '🎓', label: 'Premier acquis', test: (s) => Object.values(s.progress).some((p) => p.level >= LEVELS) },
  { icon: '📣', label: 'Rappel en longe acquis', test: (s) => (s.progress.rappel_longe?.level || 0) >= LEVELS },
  { icon: '🌍', label: '5 découvertes', test: (s) => started(s, ['nouveaute', 'bruits', 'voiture', 'ville', 'personnes', 'chiens', 'petits_animaux']) >= 5 },
  { icon: '🎪', label: '3 tours appris', test: (s) => EXERCISES.filter((e) => e.cat === 'tours' && (s.progress[e.id]?.level || 0) >= LEVELS).length >= 3 },
  { icon: '🏅', label: 'Obéissance : 3 acquis', test: (s) => EXERCISES.filter((e) => e.cat === 'obeissance' && (s.progress[e.id]?.level || 0) >= LEVELS).length >= 3 },
  { icon: '💚', label: '14 bilans bien-être', test: (s) => Object.keys(s.checkins).length >= 14 },
  { icon: '🌙', label: '4 jours de repos', test: (s) => s.ledger.filter((l) => l.key?.startsWith('rest:')).length >= 4 },
  { icon: '🦴', label: 'Besoins comblés 7 jours', test: (s) => Object.values(s.needs).filter((d) => NEEDS.every(([k]) => d[k])).length >= 7 },
  { icon: '💯', label: '100 séances', test: (s) => Object.values(s.progress).reduce((n, p) => n + p.logs.length, 0) >= 100 },
  { icon: '🎁', label: 'Première récompense', test: (s) => s.ledger.some((l) => l.pts < 0) },
];
