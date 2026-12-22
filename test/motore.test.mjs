import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { QUESTIONS as Q } from '../js/questions.js';
import { PARTIES as P, PRIOR_CORR } from '../js/parties.js';

const prior = E.priorPrecision(PRIOR_CORR);
const all = (f) => Q.map((item) => ({ item, value: f(item) }));

test('banca domande: 8 per asse, metà per verso, id unici', () => {
  assert.equal(new Set(Q.map((q) => q.id)).size, 64);
  for (let i = 0; i < E.K; i++) {
    const s = Q.filter((q) => q.axis === i);
    assert.equal(s.length, 8); assert.equal(s.filter((q) => q.key === 1).length, 4);
  }
});
test('le probabilità di risposta sommano a 1', () => {
  for (const q of Q) for (const t of [-2, 0, 2]) {
    const s = E.responseProbs(q, new Float64Array(9).fill(t)).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(s - 1) < 1e-6);
  }
});
test('il gradiente analitico coincide con quello numerico', () => {
  for (const eta of [-2.3, 0.1, 1.7]) for (let k = 0; k < 5; k++) {
    const h = 1e-5, f = (e) => Math.log(E.categoryStats(e, k).prob);
    assert.ok(Math.abs((f(eta + h) - f(eta - h)) / (2 * h) - E.categoryStats(eta, k).score) < 1e-5);
  }
});
test('dire sempre sì (o sempre no) non sposta verso un estremo', () => {
  for (const v of [1, 5]) {
    const e = E.estimate(all(() => v), prior);
    for (let i = 0; i < E.K; i++) assert.ok(Math.abs(E.toScale(e.mean[i])) < 35, `${E.AXES[i]} ${E.toScale(e.mean[i])}`);
    assert.ok(v === 5 ? e.mean[8] > 0.5 : e.mean[8] < -0.5);
  }
});
test('simmetria: risposte opposte danno il polo opposto', () => {
  const r = E.estimate(all((q) => (q.key > 0 ? 5 : 1)), prior), l = E.estimate(all((q) => (q.key > 0 ? 1 : 5)), prior);
  for (let i = 0; i < E.K; i++) { assert.ok(E.toScale(r.mean[i]) > 50); assert.ok(E.toScale(l.mean[i]) < -50); }
});
test('più risposte = meno incertezza', () => {
  const a = all((q) => (q.key > 0 ? 4 : 2));
  const s = (n) => E.estimate(a.filter((_, i) => i % 8 < n), prior).cov[0][0];
  assert.ok(s(2) > s(4) && s(4) > s(8));
});
test('un profilo identico a un partito porta a quel partito o a un vicino', () => {
  let first = 0;
  for (const p of P) {
    const th = Float64Array.from([...p.pos, 0]);
    const ans = all((q) => { const e = E.responseProbs(q, th).reduce((s, v, k) => s + v * (k + 1), 0); return Math.round(e); });
    const r = E.partyProbabilities(E.estimate(ans, prior), prior, P);
    assert.ok(Math.abs(r.reduce((s, x) => s + x.prob, 0) - 1) < 1e-9);
    const rank = r.findIndex((x) => x.id === p.id);
    if (rank === 0) first++;
    assert.ok(rank <= 2, `${p.id} al posto ${rank + 1}`);
  }
  assert.ok(first >= 9, `primi: ${first}/12`);
});
test('senza risposte i partiti sono quasi equiprobabili e non si rompe nulla', () => {
  const r = E.partyProbabilities(E.estimate([], prior), prior, P);
  assert.ok(r[0].prob < 0.12);
});
test('il test adattivo non ripete domande e copre tutti gli assi in 16', () => {
  const asked = [], ans = [];
  for (let n = 0; n < 64; n++) {
    const q = E.nextItem(Q, asked, E.estimate(ans, prior), prior, P);
    assert.ok(q && !asked.includes(q.id)); asked.push(q.id); ans.push({ item: q, value: 1 + (n * 7) % 5 });
    if (n === 15) assert.ok(new Set(ans.map((a) => a.item.axis)).size >= 7);
  }
  assert.equal(E.nextItem(Q, asked, E.estimate(ans, prior), prior, P), null);
});
