import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cycleShift, dayInfo, sessionTimes, importCalendar, aloneWarning, DEFAULT_WORK, toMin } from '../js/work.js';
import { timeline, guideDay, pottyAdvice, DEFAULT_ARRIVAL } from '../js/arrival.js';
import { modeFor, planFor } from '../js/plan.js';

const fresh = () => ({
  profile: { name: 'Joline', birth: '2026-09-27' }, settings: { size: 5, restDay: -1, work: { ...DEFAULT_WORK } },
  progress: {}, plans: {}, swapped: {}, checkins: {}, needs: {}, ledger: [], workData: {}, arrival: { ...DEFAULT_ARRIVAL, logs: [] },
});

test('cycle identique au Calendrier congés', () => {
  assert.equal(cycleShift('2025-12-29'), 'AM');
  assert.equal(cycleShift('2026-01-01'), 'OFF');
  assert.equal(cycleShift('2026-01-02'), 'OFF'); // vendredi d'une semaine du matin
  assert.equal(cycleShift('2026-01-09'), 'PM'); // vendredi d'une semaine d'après-midi
  assert.equal(cycleShift('2026-12-06'), 'OFF'); // dimanche de l'arrivée
  assert.equal(cycleShift('2026-12-07'), 'PM');
  assert.equal(cycleShift('2026-12-14'), 'AM');
  assert.equal(cycleShift('2026-12-18'), 'OFF');
});

test('créneaux libres et heures des séances', () => {
  const s = fresh();
  const pm = dayInfo(s, '2026-12-07');
  assert.equal(pm.kind, 'aprem');
  for (const m of sessionTimes(pm, 5)) assert.ok(m < toMin('11:00') || m >= toMin('21:30'), `séance pendant le travail : ${m}`);
  const am = dayInfo(s, '2026-12-14');
  assert.equal(am.kind, 'matin');
  for (const m of sessionTimes(am, 5)) assert.ok(m >= toMin('13:30'));
  assert.equal(new Set(sessionTimes(am, 5)).size, 5);
  assert.equal(aloneWarning(s, pm), ''); // sa compagne est là en semaine
  assert.equal(pm.carer, 'ma compagne');
  s.settings.work.partner = false;
  assert.ok(aloneWarning(s, dayInfo(s, '2026-12-07'))); // 10 h 30 seule à 10 semaines : trop long
  s.settings.work.partnerDays = [6, 0];
  s.settings.work.partner = true;
  assert.ok(aloneWarning(s, dayInfo(s, '2026-12-07')));
  s.settings.work.sitter = true;
  assert.equal(aloneWarning(s, dayInfo(s, '2026-12-07')), '');
});

test('import des congés du Calendrier', () => {
  const s = fresh();
  s.workData = importCalendar(JSON.stringify({ years: { 2026: { leaves: { '2026-12-07': { t: 'CPP', q: 1 }, '2026-12-08': { t: 'CPP', q: 0.5 } }, hm: { '2026-12-25': 'chome' }, comments: {} } } }));
  assert.equal(dayInfo(s, '2026-12-07').kind, 'conge');
  assert.equal(dayInfo(s, '2026-12-08').kind, 'aprem');
  assert.ok(dayInfo(s, '2026-12-08').half);
  assert.equal(dayInfo(s, '2026-12-25').kind, 'ferie');
  assert.equal(dayInfo(s, '2026-12-07').away, null);
  assert.throws(() => importCalendar('{"foo":1}'));
});

test('guide de l\'arrivée heure par heure', () => {
  const s = fresh();
  assert.equal(guideDay(s, '2026-12-06'), null);
  s.arrival.start = new Date(2026, 11, 6, 12, 10).getTime();
  assert.equal(guideDay(s, '2026-12-06'), 0);
  assert.equal(guideDay(s, '2026-12-12'), 6);
  assert.equal(guideDay(s, '2026-12-13'), null);
  const tl = timeline(s, '2026-12-06');
  assert.equal(tl.items[0].min, 12 * 60 + 10);
  assert.match(tl.items[0].title, /Pipi/);
  assert.ok(tl.items.some((x) => x.night));
  for (let i = 1; i < tl.items.length; i++) assert.ok(tl.items[i].min >= tl.items[i - 1].min);
  assert.equal(modeFor(s, '2026-12-06'), 'arrivee');
  assert.equal(planFor(s, '2026-12-06').length, 1);
  assert.equal(modeFor(s, '2026-12-07'), 'installation');
  assert.equal(planFor(s, '2026-12-07').length, 3);
  assert.equal(modeFor(s, '2026-12-10'), 'normal');
  const j2 = timeline(s, '2026-12-07');
  assert.equal(j2.warn, '');
  assert.ok(j2.items.some((x) => x.title.includes('Relais')));
  assert.ok(j2.items.some((x) => x.title.includes('(ma compagne)')));
  s.settings.work.partner = false;
  assert.ok(timeline(s, '2026-12-07').warn);
});

test('prochaine sortie pipi', () => {
  const s = fresh();
  const t0 = new Date(2026, 11, 6, 14, 0).getTime();
  s.arrival.start = t0 - 3600000;
  s.arrival.logs = [{ t: t0, type: 'pipi' }];
  assert.equal(pottyAdvice(s, t0 + 60000).due, t0 + 60 * 60000);
  s.arrival.logs.push({ t: t0 + 10 * 60000, type: 'repas' });
  assert.equal(pottyAdvice(s, t0 + 11 * 60000).due, t0 + 25 * 60000);
  s.arrival.logs.push({ t: t0 + 26 * 60000, type: 'pipi' });
  s.arrival.logs.push({ t: t0 + 30 * 60000, type: 'dodo' });
  assert.ok(pottyAdvice(s, t0 + 40 * 60000).asleep);
  s.arrival.logs.push({ t: t0 + 90 * 60000, type: 'reveil' });
  assert.ok(pottyAdvice(s, t0 + 91 * 60000).due <= t0 + 92 * 60000); // au réveil : tout de suite
});
