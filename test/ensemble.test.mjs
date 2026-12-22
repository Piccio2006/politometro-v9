import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { Ensemble, partyDist, drawParams } from '../js/ensemble.js';
import { QUESTIONS as Q } from '../js/questions.js';
import { PARTIES as P, PRIOR_CORR as C } from '../js/parties.js';
const X = new Ensemble(P, C), all = (f) => Q.map((item) => ({ item, value: f(item) }));
test('stesso input, stesso risultato, e punti che sommano a 1', () => {
  const a = all((q) => (q.key > 0 ? 4 : 2)), r = X.run(a), s = new Ensemble(P, C).run(a);
  assert.deepEqual(r.rank, s.rank); assert.ok(Math.abs(r.rank.reduce((t, x) => t + x.prob, 0) - 1) < 1e-9); assert.ok(Math.abs(r.rank.reduce((t, x) => t + x.first, 0) - 1) < 1e-9);
});
test('senza risposte tutti i partiti sono pari', () => { for (const x of X.run([]).rank) assert.ok(Math.abs(x.prob - 1 / 12) < 0.001); });
test('dire sempre sì non spinge verso un estremo', () => { const r = X.run(all(() => 5)); for (let i = 0; i < E.K; i++) assert.ok(Math.abs(E.toScale(r.mean[i])) < 35); });
test('matrici dei partiti valide in tutte le versioni, anche con temi prioritari', () => { for (let k = 0; k < 60; k++) for (const p of P) E.cholesky(partyDist(p, drawParams(k), C, [0, 3, 7]).C); });
test('ogni partito finisce fra i primi 3 con le risposte del suo elettore tipico', () => {
  for (const p of P) { const th = [...p.pos.map((v) => v * 0.6), 0], r = X.run(all((q) => 1 + Math.round(E.responseProbs(q, th).reduce((s, v, k) => s + v * k, 0)))); const i = r.rank.findIndex((x) => x.id === p.id); assert.ok(i < 3, `${p.id} al posto ${i + 1}`); }
});
test('i sondaggi a zero escludono un partito', () => { const w = Object.fromEntries(P.map((p) => [p.id, p.id === 'PD' ? 0 : 1])); assert.equal(X.run(all(() => 3), { weights: w }).rank.find((x) => x.id === 'PD').prob, 0); });
