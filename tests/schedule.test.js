import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, ageLabel, buildItems, projectAll } from '../js/schedule.js';

const base = () => ({
  profile: {
    name: 'Joline', birth: '2026-09-27', arrival: '2026-11-29',
    tiques: true, sud: false, pension: false, voyages: false,
    vermiMonths: 3, antiparasitDays: 30, rageYears: 1, piroMonths: 12, insuranceDate: '',
  },
  done: {}, history: {}, snooze: {}, custom: [], heats: [],
});
const get = (s, id) => buildItems(s).find((i) => i.id === id);

test('calendrier vaccinal calculé depuis la naissance', () => {
  const s = base();
  assert.equal(get(s, 'v1').due, '2026-11-22');
  assert.equal(get(s, 'v2').due, '2026-12-20');
  assert.equal(get(s, 'v3').due, '2027-01-17');
  assert.equal(get(s, 'rage').due, '2026-12-20');
  assert.equal(get(s, 'v26').due, '2027-03-28');
});

test('les injections se recalent sur la date réelle', () => {
  const s = base();
  s.done.v1 = { date: '2026-11-25' };
  assert.equal(get(s, 'v2').due, '2026-12-23');
  assert.equal(get(s, 'v3').due, '2027-01-20');
});

test('vermifuge mensuel avant 6 mois puis tous les 3 mois', () => {
  const s = base();
  assert.equal(get(s, 'vermifuge').due, '2026-11-27');
  s.history.vermifuge = [{ date: '2026-12-01' }];
  assert.equal(get(s, 'vermifuge').due, '2027-01-01');
  s.history.vermifuge.push({ date: '2027-04-01' });
  assert.equal(get(s, 'vermifuge').due, '2027-07-01');
});

test('repas et croquettes adultes', () => {
  const s = base();
  assert.equal(get(s, 'repas3').due, '2026-12-27');
  assert.equal(get(s, 'repas2').due, '2027-03-27');
  assert.equal(get(s, 'croq_j1').due, '2027-10-27');
  s.done.croq_j1 = { date: '2027-10-01' };
  assert.equal(get(s, 'croq_j7').due, '2027-10-07');
});

test('options selon le mode de vie', () => {
  const s = base();
  assert.ok(get(s, 'piro1'));
  assert.equal(get(s, 'leish1'), undefined);
  assert.equal(get(s, 'toux'), undefined);
  s.profile.sud = true;
  s.profile.pension = true;
  assert.ok(get(s, 'leish1'));
  assert.ok(get(s, 'toux'));
});

test('rappels reportés', () => {
  const s = base();
  s.snooze.v2 = '2026-12-27';
  const it = get(s, 'v2');
  assert.equal(it.due, '2026-12-27');
  assert.equal(it.planned, '2026-12-20');
});

test('projection pour export agenda', () => {
  const s = base();
  const ev = projectAll(s, '2026-12-02', '2027-12-02');
  const verm = ev.filter((e) => e.uid.startsWith('vermifuge@'));
  assert.ok(verm.length >= 6);
  assert.ok(ev.every((e) => e.date >= '2026-12-02' && e.date <= '2027-12-02'));
});

test('âges et mois', () => {
  assert.equal(ageLabel('2026-09-27', '2026-12-02'), '9 semaines et 3 jours');
  assert.equal(ageLabel('2026-09-27', '2027-03-27'), '6 mois');
  assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
});
