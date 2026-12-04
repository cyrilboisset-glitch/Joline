import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, CATS, VIDEOS } from '../js/exercises.js';
import { planFor, logSession, prog, swap, streak, isAvailable, ageWeeks, addDays, byId } from '../js/plan.js';

const fresh = (size = 5) => ({ profile: { name: 'Joline', birth: '2026-09-27' }, settings: { size }, progress: {}, plans: {}, swapped: {} });

test('les données des exercices sont complètes', () => {
  const ids = new Set();
  for (const e of EXERCISES) {
    assert.ok(!ids.has(e.id), `doublon ${e.id}`); ids.add(e.id);
    assert.ok(CATS[e.cat], `catégorie ${e.cat}`);
    assert.equal(e.levels.length, 3, e.id);
    assert.ok(e.steps.length >= 3, e.id);
    for (const n of e.needs || []) assert.ok(byId(n), `prérequis ${n} de ${e.id}`);
  }
});

test('programme de 5 exercices variés pour un chiot de 9 semaines', () => {
  const s = fresh();
  const plan = planFor(s, '2026-12-04');
  assert.equal(ageWeeks('2026-09-27', '2026-12-04'), 9);
  assert.equal(plan.length, 5);
  assert.equal(new Set(plan).size, 5);
  for (const id of plan) assert.ok(isAvailable(s, byId(id), 9), id);
  assert.ok(plan.some((id) => byId(id).cat === 'rappel'));
});

test('programme réduit à 3 exercices', () => {
  assert.equal(planFor(fresh(3), '2026-12-04').length, 3);
});

test('le programme du jour reste stable', () => {
  const s = fresh();
  assert.deepEqual(planFor(s, '2026-12-04'), planFor(s, '2026-12-04'));
});

test('3 réussites sur 3 jours différents font monter de niveau', () => {
  const s = fresh();
  logSession(s, 'assis', '2026-12-04', 3);
  logSession(s, 'assis', '2026-12-04', 3); // même jour : ne compte qu'une fois
  assert.equal(prog(s, 'assis').wins, 1);
  logSession(s, 'assis', '2026-12-05', 3);
  const r = logSession(s, 'assis', '2026-12-06', 3);
  assert.ok(r.levelUp);
  assert.equal(prog(s, 'assis').level, 1);
});

test('exercice acquis après 3 niveaux', () => {
  const s = fresh();
  let d = '2026-12-04', r;
  for (let i = 0; i < 9; i++) { r = logSession(s, 'nom', d, 3); d = addDays(d, 1); }
  assert.ok(r.mastered);
  assert.equal(prog(s, 'nom').level, 3);
});

test('deux séances difficiles déclenchent un conseil', () => {
  const s = fresh();
  logSession(s, 'nom', '2026-12-04', 1);
  assert.ok(logSession(s, 'nom', '2026-12-05', 1).struggling);
});

test('les exercices commencés reviennent et les prérequis débloquent', () => {
  const s = fresh();
  const d = '2026-12-20'; // 12 semaines
  assert.ok(!isAvailable(s, byId('couche'), 12));
  logSession(s, 'assis', '2026-12-18', 2);
  assert.ok(isAvailable(s, byId('couche'), 12));
  logSession(s, 'rappel_maison', '2026-12-15', 2);
  assert.ok(planFor(s, d).includes('rappel_maison'));
});

test('changer un exercice', () => {
  const s = fresh();
  const plan = [...planFor(s, '2026-12-04')];
  const next = swap(s, '2026-12-04', plan[0]);
  assert.ok(next && next !== plan[0]);
  assert.ok(!s.plans['2026-12-04'].includes(plan[0]));
});

test('série de jours consécutifs', () => {
  const s = fresh();
  for (const d of ['2026-12-01', '2026-12-02', '2026-12-03']) logSession(s, 'nom', d, 2);
  assert.equal(streak(s, '2026-12-03'), 3);
  assert.equal(streak(s, '2026-12-04'), 3);
  assert.equal(streak(s, '2026-12-05'), 0);
});

test('un an de programme sans blocage', () => {
  const s = fresh();
  let d = '2026-11-29';
  for (let i = 0; i < 365; i++) {
    const plan = planFor(s, d);
    assert.ok(plan.length >= 3, `programme vide le ${d}`);
    for (const id of plan) logSession(s, id, d, i % 4 === 0 ? 2 : 3);
    d = addDays(d, 1);
  }
  const mastered = EXERCISES.filter((e) => prog(s, e.id).level >= 3).length;
  assert.ok(mastered > EXERCISES.length * 0.6, `${mastered} acquis`);
});

test('chaque exercice a ses recherches vidéo', () => {
  for (const e of EXERCISES) assert.equal(VIDEOS[e.id]?.length, 2, e.id);
  for (const id of Object.keys(VIDEOS)) assert.ok(byId(id), id);
});
