import test from 'node:test';
import assert from 'node:assert/strict';
import { allocate, hare, HOUSES, COALITIONS, simulate } from '../js/seats.js';
const V = { FdI: 28, PD: 20, M5S: 13, Lega: 6, FI: 7, FN: 6, AVS: 6, A: 3.1, IV: 2.3, '+E': 1.3, NM: 1.2 };
const tot = (o) => Object.values(o).reduce((a, b) => a + b, 0);
test('hare assegna esattamente i seggi', () => { assert.equal(tot(hare({ a: 1, b: 1, c: 1 }, 100)), 100); });
for (const [h, H] of Object.entries(HOUSES)) test(`${h}: totale, premio, tetto`, () => {
  const r = allocate(V, COALITIONS.separati, H);
  assert.equal(tot(r.coalition), H.seats); assert.equal(tot(r.lists), H.seats);
  assert.equal(r.bonus, 'csx'); assert.ok(r.coalition.csx <= H.cap && r.coalition.csx >= H.majority);
});
test('sotto il 42% niente premio', () => {
  const r = allocate({ ...V, PD: 16, FdI: 25 }, COALITIONS.separati, HOUSES.camera);
  assert.equal(r.bonus, null); assert.equal(tot(r.coalition), 392);
});
test('soglia 3%: Azione al 2,9 resta fuori; in coalizione entra il migliore escluso', () => {
  const r = allocate({ ...V, A: 2.9 }, COALITIONS.separati, HOUSES.camera);
  assert.equal(r.coalition.az, 0); assert.ok(r.lists.IV > 0); assert.equal(r.lists['+E'], undefined);
});
test('tetto di 220 rispettato con vittoria larga', () => {
  assert.equal(allocate({ ...V, PD: 35 }, COALITIONS.separati, HOUSES.camera).coalition.csx, 220);
});
test('simulazione: probabilità coerenti', () => {
  const s = simulate(V, COALITIONS.separati, HOUSES.camera, 500);
  assert.ok(Math.abs(tot(s.bonus) - 1) < 1e-9 && Math.abs(tot(s.majority) - 1) < 1e-9);
});
