// Programme du jour et suivi des progrès.
import { EXERCISES, CATS } from './exercises.js';

const DAY = 86400000;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const fmt = (t) => new Date(t).toISOString().slice(0, 10);
export const addDays = (s, n) => fmt(parse(s) + n * DAY);
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const ageWeeks = (birth, on) => Math.floor(diffDays(birth, on) / 7);

export const LEVELS = 3;
export const WINS_TO_LEVEL = 3;

// Créneaux du programme quotidien, dans l'ordre d'affichage.
export const SLOTS = [
  { id: 'focus', label: 'Exercice principal', cats: ['bases', 'laisse'] },
  { id: 'rappel', label: 'Rappel', cats: ['rappel'] },
  { id: 'monde', label: 'Découverte', cats: ['social', 'soins'] },
  { id: 'calme', label: 'Calme', cats: ['calme', 'levrier'] },
  { id: 'jeu', label: 'Jeu', cats: ['jeux', 'levrier'] },
];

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

// Note de priorité : on alterne les exercices en cours (surtout ceux pas faits
// depuis quelques jours) et les nouveautés, sans en ouvrir trop à la fois.
function score(state, ex, date, newCount, openCount) {
  const p = prog(state, ex.id);
  const last = lastDate(state, ex.id);
  if (last === date) return -1000;
  let s;
  if (p.level >= LEVELS) {
    s = 5 + Math.min(diffDays(last, date), 30) * 0.5; // entretien
  } else if (p.logs.length) {
    s = 45 + Math.min(diffDays(last, date), 10) * 12;
  } else {
    s = 78 - ex.minWeek * 0.5 - newCount * 20 - Math.max(0, openCount - 3) * 15;
  }
  return s + jitter(`${date}|${ex.id}`) * 20;
}

export function pickFor(state, slot, date, exclude) {
  const week = ageWeeks(state.profile.birth, date);
  const pool = EXERCISES.filter((e) => slot.cats.includes(e.cat) && !exclude.includes(e.id) && isAvailable(state, e, week));
  if (!pool.length) return null;
  const newCount = exclude.filter((id) => !isStarted(state, id)).length;
  const openCount = EXERCISES.filter((e) => slot.cats.includes(e.cat) && isStarted(state, e.id) && !isMastered(state, e.id)).length;
  const sc = new Map(pool.map((e) => [e.id, score(state, e, date, newCount, openCount)]));
  pool.sort((a, b) => sc.get(b.id) - sc.get(a.id));
  return pool[0].id;
}

export function makePlan(state, date) {
  const slots = SLOTS.slice(0, Number(state.settings.size) === 3 ? 3 : 5);
  const ids = [];
  for (const slot of slots) {
    const id = pickFor(state, slot, date, ids);
    if (id) ids.push(id);
  }
  return ids;
}

export function planFor(state, date) {
  if (!state.plans[date]) state.plans[date] = makePlan(state, date);
  return state.plans[date];
}

// Remplace un exercice du programme par le meilleur suivant de la même famille.
export function swap(state, date, id) {
  const plan = planFor(state, date);
  const ex = byId(id);
  const slot = SLOTS.find((s) => s.cats.includes(ex.cat)) || SLOTS[0];
  const tried = (state.swapped[date] ||= []);
  tried.push(id);
  const next = pickFor(state, { cats: slot.cats }, date, [...plan, ...tried])
    || pickFor(state, { cats: Object.keys(CATS) }, date, [...plan, ...tried]);
  if (!next) return null;
  state.plans[date] = plan.map((x) => (x === id ? next : x));
  return next;
}

// Enregistre une séance. r : 1 = difficile, 2 = en progrès, 3 = réussi.
export function logSession(state, id, date, r) {
  const p = { ...prog(state, id), logs: [...prog(state, id).logs] };
  const winToday = p.logs.some((l) => l.date === date && l.r === 3 && l.level === p.level);
  p.logs.push({ date, r, level: p.level });
  const out = { levelUp: false, mastered: false, struggling: false };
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
  return out;
}

export function doneToday(state, id, date) {
  return prog(state, id).logs.some((l) => l.date === date);
}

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

export const BADGES = [
  { id: 'first', icon: '🌱', label: 'Première séance', test: (s) => activeDays(s).size >= 1 },
  { id: 'week', icon: '🔥', label: '7 jours de suite', test: (s) => bestStreak(s) >= 7 },
  { id: 'month', icon: '🏆', label: '30 jours de suite', test: (s) => bestStreak(s) >= 30 },
  { id: 'level', icon: '⭐', label: 'Premier niveau franchi', test: (s) => Object.values(s.progress).some((p) => p.level >= 1) },
  { id: 'master', icon: '🎓', label: 'Premier exercice acquis', test: (s) => Object.values(s.progress).some((p) => p.level >= LEVELS) },
  { id: 'recall', icon: '📣', label: 'Rappel en longe acquis', test: (s) => (s.progress.rappel_longe?.level || 0) >= LEVELS },
  { id: 'social', icon: '🌍', label: '5 découvertes faites', test: (s) => ['nouveaute', 'bruits', 'voiture', 'ville', 'personnes', 'chiens', 'petits_animaux'].filter((id) => s.progress[id]?.logs.length).length >= 5 },
  { id: 'ten', icon: '💯', label: '100 séances', test: (s) => Object.values(s.progress).reduce((n, p) => n + p.logs.length, 0) >= 100 },
];
