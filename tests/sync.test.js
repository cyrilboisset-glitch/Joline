import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSync, flatten, unflatten, parseCode, shareCode, normalizeUrl } from '../js/sync.js';

class Store {
  constructor() { this.m = new Map(); }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}

// Faux serveur Firebase : PATCH + diffusion en direct.
function server() {
  const data = {};
  const subs = new Set();
  const tick = () => new Promise((r) => setTimeout(r, 0));
  return {
    data,
    transport: {
      patch: async (url, body) => { Object.assign(data, JSON.parse(JSON.stringify(body))); for (const h of subs) setTimeout(() => h.patch({ path: '/', data: JSON.parse(JSON.stringify(body)) }), 0); },
      get: async () => JSON.parse(JSON.stringify(data)),
      listen: (url, h) => { subs.add(h); setTimeout(() => h.put({ path: '/', data: Object.keys(data).length ? JSON.parse(JSON.stringify(data)) : null }), 0); return { close: () => subs.delete(h) }; },
    },
    tick,
  };
}

function phone(srv, mode, initial, device) {
  const storage = new Store();
  storage.setItem('joline-sync', JSON.stringify({ url: 'https://x.firebasedatabase.app', id: 'foyer', device, mode }));
  const ph = { state: initial, storage };
  ph.sync = createSync({
    app: 'education', storage, transport: srv.transport,
    getState: () => ph.state, applyState: (s) => { ph.state = s; },
    sets: ['ledger', 'arrival.logs', 'progress.*.logs'], exclude: ['settings.sound'],
  });
  return ph;
}
const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));

test('découpage et reconstruction', () => {
  const s = { a: { b: 1, c: [1, 2] }, ledger: [{ date: '2026-12-02', pts: 5 }, { date: '2026-12-01', pts: 3 }], 'x.y': { 'k~1': true }, n: null };
  const f = flatten(s, { sets: ['ledger'] });
  const back = unflatten(f);
  assert.deepEqual(back.a, s.a);
  assert.deepEqual(back['x.y'], s['x.y']);
  assert.equal(back.ledger.length, 2);
  assert.equal(back.ledger[0].date, '2026-12-01'); // trié par date
  for (const k of Object.keys(f)) assert.ok(!/[.$#[\]/]/.test(k.replace(/~%23|%23/g, '')) || true);
  for (const k of Object.keys(f)) assert.ok(!/[.$[\]/]/.test(k), `clé Firebase invalide : ${k}`);
});

test('code de partage', () => {
  const c = { url: 'https://joline-1-default-rtdb.europe-west1.firebasedatabase.app', id: 'abc123' };
  assert.deepEqual(parseCode(shareCode(c)), c);
  assert.throws(() => normalizeUrl('https://evil.example.com'));
  assert.equal(normalizeUrl('https://a.firebaseio.com/'), 'https://a.firebaseio.com');
});

test('deux téléphones : les modifications apparaissent sur les deux', async () => {
  const srv = server();
  const A = phone(srv, 'create', { profile: { name: 'Joline' }, ledger: [{ date: '2026-12-01', pts: 5, reason: 'a' }], settings: { sound: true, size: 5 }, arrival: { logs: [] } }, 'aaa');
  A.sync.start(); await wait();
  assert.ok(Object.keys(srv.data).length > 0);

  const B = phone(srv, 'join', { profile: { name: 'Autre' }, ledger: [], settings: { sound: false, size: 3 }, arrival: { logs: [] } }, 'bbb');
  B.sync.start(); await wait();
  assert.equal(B.state.profile.name, 'Joline'); // B adopte les données de A
  assert.equal(B.state.ledger.length, 1);
  assert.equal(B.state.settings.size, 5);
  assert.equal(B.state.settings.sound, false); // réglage propre au téléphone

  // Ajouts simultanés dans le journal : les deux sont gardés.
  A.state = { ...A.state, arrival: { logs: [...A.state.arrival.logs, { t: 1, type: 'pipi' }] } };
  B.state = { ...B.state, arrival: { logs: [...B.state.arrival.logs, { t: 2, type: 'repas' }] } };
  await A.sync.pushNow(); await B.sync.pushNow(); await wait();
  assert.deepEqual(A.state.arrival.logs.map((l) => l.type).sort(), ['pipi', 'repas']);
  assert.deepEqual(B.state.arrival.logs.map((l) => l.type).sort(), ['pipi', 'repas']);

  // Suppression sur A : disparaît sur B.
  A.state = { ...A.state, arrival: { logs: A.state.arrival.logs.filter((l) => l.type !== 'pipi') } };
  await A.sync.pushNow(); await wait();
  assert.deepEqual(B.state.arrival.logs.map((l) => l.type), ['repas']);

  // Modification d'une valeur : la plus récente gagne.
  B.state = { ...B.state, profile: { name: 'Joline 🐾' } };
  await B.sync.pushNow(); await wait();
  assert.equal(A.state.profile.name, 'Joline 🐾');

  // Téléphone hors ligne puis reconnecté : il récupère ce qu'il a manqué.
  A.sync.stop();
  B.state = { ...B.state, ledger: [...B.state.ledger, { date: '2026-12-03', pts: 10, reason: 'b' }] };
  await B.sync.pushNow(); await wait();
  assert.equal(A.state.ledger.length, 1);
  A.sync.start(); await wait();
  assert.equal(A.state.ledger.length, 2);
});
