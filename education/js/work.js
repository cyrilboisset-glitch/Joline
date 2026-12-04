// Planning de travail, relié à l'appli « Calendrier congés ».
// Même règle de cycle que le Calendrier : la semaine du 29/12/2025 est du matin
// (lundi à jeudi), la suivante d'après-midi (lundi à vendredi), et ainsi de suite.
// Le 1er janvier et le 31 décembre sont en repos. Les congés et les fériés chômés
// viennent de la sauvegarde exportée par le Calendrier (bouton « Exporter »).
import { parse, addDays, ageWeeks } from './plan.js';

const DAY = 86400000;
const REF = parse('2025-12-29'); // lundi

export const DEFAULT_WORK = {
  linked: true,
  amLeave: '05:00', // départ pour le poste du matin
  amFree: '13:30', // disponible après le poste du matin
  pmFree: '11:00', // libre jusqu'à cette heure avant le poste d'après-midi
  pmBack: '21:30', // retour du poste d'après-midi
  wake: '07:00',
  bed: '22:30',
  sitter: false, // quelqu'un d'autre s'occupe d'elle pendant le travail
  partner: true, // ma compagne est à la maison ces jours-là (elle travaille le week-end)
  partnerName: 'ma compagne',
  partnerDays: [1, 2, 3, 4, 5], // 0 = dimanche … 6 = samedi
};
export const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

export const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
export const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min % 60)).padStart(2, '0')}`;
export const fmtH = (min) => { const h = Math.floor(min / 60) % 24, m = Math.round(min % 60); return `${h} h${m ? String(m).padStart(2, '0') : ''}`; };
export const fmtDur = (min) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h${m ? ` ${String(m).padStart(2, '0')}` : ''}` : `${m} min`; };

// 'AM' (poste du matin), 'PM' (poste d'après-midi) ou 'OFF'.
export function cycleShift(date) {
  const md = date.slice(5);
  if (md === '01-01' || md === '12-31') return 'OFF';
  const t = parse(date);
  const n = (new Date(t).getUTCDay() + 6) % 7; // 0 = lundi
  const w = Math.round((t - n * DAY - REF) / (7 * DAY));
  return ((w % 2) + 2) % 2 === 0 ? (n <= 3 ? 'AM' : 'OFF') : (n <= 4 ? 'PM' : 'OFF');
}

const LEAVE_NAMES = { CPP: 'congé payé', CP5: 'congé (5e semaine)', CSUP: 'congé supplémentaire', CFE: 'congé', CFR: 'fractionnement', CAN: 'congé ancienneté', CETC: 'CET', RECUP: 'récupération' };

// Lit la sauvegarde exportée par le Calendrier et garde seulement ce qui sert ici.
export function importCalendar(json) {
  const s = typeof json === 'string' ? JSON.parse(json) : json;
  if (!s || typeof s.years !== 'object') throw new Error('format');
  const leaves = {}, chome = {}, notes = {};
  for (const y of Object.values(s.years)) {
    for (const [d, l] of Object.entries(y.leaves || {})) leaves[d] = { t: l.t, q: Number(l.q) || 1 };
    for (const [d, m] of Object.entries(y.hm || {})) if (m === 'chome') chome[d] = true;
    for (const [d, c] of Object.entries(y.comments || {})) if (String(c).trim()) notes[d] = String(c).trim().slice(0, 200);
  }
  return { leaves, chome, notes, importedAt: new Date().toISOString() };
}

// Description d'une journée : poste, créneaux libres et absence (en minutes depuis minuit).
export function dayInfo(state, date) {
  const w = { ...DEFAULT_WORK, ...(state.settings.work || {}) };
  const cal = state.workData || {};
  const wake = toMin(w.wake), bed = toMin(w.bed);
  const leave = cal.leaves?.[date];
  let shift = w.linked ? cycleShift(date) : 'OFF';
  let kind = shift === 'AM' ? 'matin' : shift === 'PM' ? 'aprem' : 'repos';
  let label = kind === 'matin' ? 'Poste du matin' : kind === 'aprem' ? "Poste d'après-midi" : 'Repos';
  if (shift !== 'OFF' && leave && leave.q >= 1) { kind = 'conge'; label = `En congé (${LEAVE_NAMES[leave.t] || leave.t})`; shift = 'OFF'; }
  else if (shift !== 'OFF' && cal.chome?.[date]) { kind = 'ferie'; label = 'Férié chômé'; shift = 'OFF'; }
  let free, away = null;
  if (shift === 'AM') {
    away = [Math.min(toMin(w.amLeave), wake), toMin(w.amFree)];
    free = [[toMin(w.amFree), bed]];
  } else if (shift === 'PM') {
    away = [toMin(w.pmFree), toMin(w.pmBack)];
    free = [[wake, toMin(w.pmFree)]];
    if (bed - toMin(w.pmBack) >= 30) free.push([toMin(w.pmBack), bed]);
  } else {
    free = [[wake, bed]];
  }
  const half = leave && leave.q < 1 && shift !== 'OFF' ? 'Demi-journée de congé : ajustez les horaires si besoin.' : '';
  const note = cal.notes?.[date] || '';
  const wd = new Date(parse(date)).getUTCDay();
  const partnerHome = !!w.partner && (w.partnerDays || []).map(Number).includes(wd);
  const carer = partnerHome ? (w.partnerName || 'ma compagne') : w.sitter ? 'la personne qui la garde' : '';
  return { date, kind, label, shift, free, away, wake, bed, half, note, sitter: !!w.sitter, partnerHome, carer, covered: !!carer };
}

// Heures conseillées pour n séances, réparties dans les créneaux libres.
export function sessionTimes(info, n) {
  if (!n) return [];
  const cand = [];
  for (const [a, b] of info.free) for (let m = a + 30; m <= b - 30; m += 15) cand.push(m);
  if (!cand.length) return [];
  if (cand.length <= n) return cand.slice(0, n);
  const out = [];
  for (let i = 0; i < n; i++) out.push(cand[Math.round((i + 0.5) * cand.length / n - 0.5)]);
  return out;
}

// Durée maximale indicative de solitude selon l'âge (minutes).
export function maxAlone(week) {
  if (week < 12) return 60;
  if (week < 16) return 120;
  if (week < 26) return 180;
  if (week < 52) return 240;
  return 360;
}

export function aloneWarning(state, info) {
  if (!info.away || info.covered) return '';
  const week = ageWeeks(state.profile.birth, info.date);
  const dur = info.away[1] - info.away[0];
  const max = maxAlone(week);
  if (dur <= max) return '';
  return `Absence de ${fmtDur(dur)} : c'est trop long pour elle à ${week} semaines (${fmtDur(max)} au maximum, après un apprentissage progressif). Prévoyez quelqu'un pour une ou deux visites (proche, voisin, pet-sitter) : sortie pipi, repas, jeu calme.`;
}

export const weekDates = (from) => Array.from({ length: 7 }, (_, i) => addDays(from, i));
