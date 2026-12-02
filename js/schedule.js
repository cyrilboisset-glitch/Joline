// Calcul du calendrier : dates, âges, rappels ponctuels et récurrents.
// Toutes les dates sont des chaînes « AAAA-MM-JJ » manipulées en UTC
// pour éviter les décalages liés aux changements d'heure.
import { ONE_SHOTS, SERIES } from './data.js';

const DAY = 86400000;

export function parse(s) {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}
export function fmt(t) {
  return new Date(t).toISOString().slice(0, 10);
}
export function addDays(s, n) {
  return fmt(parse(s) + n * DAY);
}
export function addMonths(s, n) {
  const d = new Date(parse(s));
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return fmt(d.getTime());
}
export function diffDays(a, b) {
  return Math.round((parse(b) - parse(a)) / DAY);
}
export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function ageDays(birth, on) {
  return diffDays(birth, on);
}
export function monthsBetween(a, b) {
  let m = 0;
  while (addMonths(a, m + 1) <= b) m++;
  return m;
}

export function ageLabel(birth, on) {
  const days = diffDays(birth, on);
  if (days < 0) return 'pas encore née';
  if (days < 112) {
    const w = Math.floor(days / 7), r = days % 7;
    return `${w} semaine${w > 1 ? 's' : ''}${r ? ` et ${r} jour${r > 1 ? 's' : ''}` : ''}`;
  }
  const m = monthsBetween(birth, on);
  const r = diffDays(addMonths(birth, m), on);
  if (m < 24) return `${m} mois${r ? ` et ${r} jour${r > 1 ? 's' : ''}` : ''}`;
  const y = Math.floor(m / 12), rm = m % 12;
  return `${y} ans${rm ? ` et ${rm} mois` : ''}`;
}

export function frDate(s, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(parse(s)).toLocaleDateString('fr-FR', { timeZone: 'UTC', ...opts });
}
export function frDateLong(s) {
  return frDate(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
export function relLabel(due, now) {
  const d = diffDays(now, due);
  if (d === 0) return "aujourd'hui";
  if (d === 1) return 'demain';
  if (d === -1) return 'hier';
  const a = Math.abs(d);
  let txt;
  if (a < 14) txt = `${a} jours`;
  else if (a < 60) txt = `${Math.round(a / 7)} semaines`;
  else txt = `${Math.round(a / 30.4)} mois`;
  return d > 0 ? `dans ${txt}` : `il y a ${txt}`;
}

function resolve(v, p) {
  return typeof v === 'function' ? v(p) : v;
}
export function applyOffset(date, off) {
  let d = date;
  if (off.months) d = addMonths(d, off.months);
  if (off.days) d = addDays(d, off.days);
  return d;
}

// Date d'ancrage : naissance, arrivée, assurance, ou un autre rappel
// (date réelle s'il est fait, sinon sa date prévue).
function anchorDate(state, from, memo) {
  const p = state.profile;
  if (from === 'birth') return p.birth;
  if (from === 'arrival') return p.arrival || p.birth;
  if (from === 'insurance') return p.insuranceDate || null;
  if (state.done[from]) return state.done[from].date;
  const t = ONE_SHOTS.find((x) => x.id === from);
  if (!t || (t.when && !t.when(p))) return null;
  return dueOf(state, t, memo);
}

export function dueOf(state, t, memo = {}) {
  if (memo[t.id] !== undefined) return memo[t.id];
  memo[t.id] = null; // garde-fou contre les cycles
  const at = resolve(t.at, state.profile);
  const a = anchorDate(state, at.from, memo);
  const r = a ? applyOffset(a, at) : null;
  memo[t.id] = r;
  return r;
}

// s.every(profil, âgeEnJours) → intervalle jusqu'à la prochaine fois.
function seriesEvery(s, state, date) {
  return s.every(state.profile, ageDays(state.profile.birth, date));
}

export function seriesNext(state, s, memo = {}) {
  const h = state.history[s.id] || [];
  if (h.length) {
    const last = h[h.length - 1].date;
    return applyOffset(last, seriesEvery(s, state, last));
  }
  const st = resolve(s.start, state.profile);
  const a = anchorDate(state, st.from, memo);
  return a ? applyOffset(a, st) : null;
}

// Prochaines occurrences d'une série jusqu'à une date limite (pour l'export agenda).
export function seriesProjection(state, s, until, memo = {}) {
  const out = [];
  let d = seriesNext(state, s, memo);
  let guard = 0;
  while (d && d <= until && guard++ < 400) {
    out.push(d);
    d = applyOffset(d, seriesEvery(s, state, d));
  }
  return out;
}

export function nextHeat(state) {
  if (!state.heats.length) return null;
  const last = [...state.heats].sort((a, b) => a.start.localeCompare(b.start)).pop();
  return addMonths(last.start, 6);
}

// Liste complète des rappels, triée par date.
export function buildItems(state) {
  const p = state.profile;
  const memo = {};
  const out = [];
  for (const t of ONE_SHOTS) {
    if (t.when && !t.when(p)) continue;
    const planned = dueOf(state, t, memo);
    if (!planned) continue;
    out.push({
      key: t.id, id: t.id, kind: 'once', cat: t.cat, title: t.title, details: t.details,
      planned, due: state.snooze[t.id] || planned, done: state.done[t.id] || null,
    });
  }
  for (const s of SERIES) {
    if (s.when && !s.when(p)) continue;
    const planned = seriesNext(state, s, memo);
    if (!planned) continue;
    const key = `${s.id}@${planned}`;
    out.push({
      key, id: s.id, kind: 'series', cat: s.cat, title: s.title, details: s.details,
      planned, due: state.snooze[key] || planned, done: null,
      history: state.history[s.id] || [], everyLabel: resolve(s.everyLabel, p),
    });
  }
  for (const c of state.custom) {
    const key = `c:${c.id}`;
    out.push({
      key, id: key, kind: 'custom', cat: c.cat || 'sante', title: c.title, details: c.notes || '',
      planned: c.date, due: state.snooze[key] || c.date, done: state.done[key] || null,
    });
  }
  const heat = nextHeat(state);
  if (heat) {
    out.push({
      key: `heat@${heat}`, id: 'heat', kind: 'info', cat: 'sante',
      title: 'Chaleurs probables (estimation)',
      details: "Estimation : environ 6 mois après le début des dernières chaleurs. L'intervalle varie de 5 à 10 mois selon les chiennes. Enregistrez le début réel dans Santé > Chaleurs.",
      planned: heat, due: heat, done: null,
    });
  }
  return out.sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title));
}

// Toutes les échéances à venir (séries projetées) pour l'export .ics.
export function projectAll(state, from, until) {
  const p = state.profile;
  const memo = {};
  const events = [];
  for (const it of buildItems(state)) {
    if (it.kind === 'series') continue;
    if (it.done || it.due < from || it.due > until) continue;
    events.push({ uid: it.key, date: it.due, title: it.title, details: it.details, cat: it.cat });
  }
  for (const s of SERIES) {
    if (s.when && !s.when(p)) continue;
    seriesProjection(state, s, until, memo).forEach((d, i) => {
      const key = `${s.id}@${d}`;
      const date = i === 0 && state.snooze[key] ? state.snooze[key] : d;
      if (date >= from) events.push({ uid: key, date, title: s.title, details: s.details, cat: s.cat });
    });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}
