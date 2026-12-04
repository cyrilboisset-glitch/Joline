import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, CATS, VIDEOS } from '../js/exercises.js';
import {
  planFor, logSession, prog, swap, streak, isAvailable, ageWeeks, addDays, byId, modeFor, setCheckin, replan,
  toggleNeed, balance, earned, redeem, rankOf, dailyBonuses, doneToday, trainingPointsOn, DAILY_TRAINING_CAP, BADGES,
} from '../js/plan.js';

const fresh = (size = 5, restDay = -1) => ({
  profile: { name: 'Joline', birth: '2026-09-27' }, settings: { size, restDay },
  progress: {}, plans: {}, swapped: {}, checkins: {}, needs: {}, ledger: [],
});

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

test('humeur : le programme s\'adapte', () => {
  const s = fresh();
  const d = '2026-12-04';
  assert.equal(modeFor(s, d), 'normal');
  assert.equal(setCheckin(s, d, { mood: 'fatiguee' }), 5);
  assert.equal(setCheckin(s, d, { mood: 'fatiguee' }), 0); // bonus une seule fois par jour
  replan(s, d);
  assert.equal(modeFor(s, d), 'leger');
  assert.ok(planFor(s, d).length <= 2);
  setCheckin(s, d, { mood: 'bien', stress: ['baille', 'truffe', 'tremble'] });
  replan(s, d);
  assert.equal(modeFor(s, d), 'doux');
  for (const id of planFor(s, d)) assert.ok(byId(id).cat === 'bienetre' || byId(id).cat === 'calme' || prog(s, id).logs.length, `nouveauté ${id} en mode doux`);
  setCheckin(s, d, { mood: 'malade', stress: [] });
  replan(s, d);
  assert.equal(modeFor(s, d), 'repos');
});

test('jour de repos hebdomadaire', () => {
  const s = fresh(5, 0);
  assert.equal(modeFor(s, '2026-12-06'), 'off'); // dimanche
  assert.equal(modeFor(s, '2026-12-07'), 'normal');
  assert.ok(planFor(s, '2026-12-06').length <= 2);
  s.checkins['2026-12-06'] = { mood: 'bien', skipRest: true };
  assert.equal(modeFor(s, '2026-12-06'), 'normal');
});

test('points : effort récompensé et plafond quotidien', () => {
  const s = fresh();
  const d = '2026-12-04';
  assert.equal(logSession(s, 'nom', d, 1).points, 4);
  assert.equal(logSession(s, 'assis', d, 3).points, 10);
  for (let i = 0; i < 10; i++) logSession(s, 'assis', d, 3);
  assert.equal(trainingPointsOn(s, d), DAILY_TRAINING_CAP);
  assert.ok(logSession(s, 'nom', d, 3).capped);
  assert.equal(toggleNeed(s, d, 'flair'), 3);
  assert.equal(toggleNeed(s, d, 'flair'), 0);
  assert.equal(toggleNeed(s, d, 'flair'), 0); // pas de points en recochant
});

test('bonus de programme terminé et boutique', () => {
  const s = fresh();
  const d = '2026-12-04';
  for (const id of planFor(s, d)) logSession(s, id, d, 3);
  assert.ok(planFor(s, d).every((id) => doneToday(s, id, d)));
  assert.equal(dailyBonuses(s, d), 20);
  assert.equal(dailyBonuses(s, d), 0);
  const before = balance(s);
  assert.ok(!redeem(s, d, { icon: '🧸', label: 'Jouet', cost: before + 1 }));
  assert.ok(redeem(s, d, { icon: '🦴', label: 'Os', cost: 30 }));
  assert.equal(balance(s), before - 30);
  assert.equal(earned(s), before); // le rang ne baisse pas en dépensant
  assert.equal(rankOf(0).label, 'Chiot curieux');
  assert.equal(rankOf(600).icon, '📘');
  assert.ok(BADGES.find((b) => b.label === 'Première récompense').test(s));
});

test('un an avec humeurs et repos sans blocage', () => {
  const s = fresh(5, 0);
  let d = '2026-11-29';
  const moods = ['bien', 'bien', 'excitee', 'bien', 'fatiguee', 'bien', 'stressee', 'bien', 'malade'];
  for (let i = 0; i < 365; i++) {
    setCheckin(s, d, { mood: moods[i % moods.length] });
    replan(s, d);
    for (const id of planFor(s, d)) logSession(s, id, d, i % 4 === 0 ? 2 : 3);
    dailyBonuses(s, d);
    d = addDays(d, 1);
  }
  const mastered = EXERCISES.filter((e) => prog(s, e.id).level >= 3).length;
  assert.ok(mastered > EXERCISES.length * 0.4, `${mastered} acquis`);
  assert.ok(balance(s) > 0);
});
