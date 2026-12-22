/** Prove A e B del protocollo 9.1. Uso: node scripts/validazione.mjs incerto|ostile|numerico [persone] [seme] */
import * as E from '../js/engine.js';
import { Ensemble, drawParams, partyDist, rng } from '../js/ensemble.js';
import { QUESTIONS as Q } from '../js/questions.js';
import { PARTIES as P, PRIOR_CORR as C } from '../js/parties.js';
const [, , mode = 'incerto', N = 250, seed = 1] = process.argv, r = rng(9000 + +seed), X = new Ensemble(P, C), prior = X.prior, D = E.K + 1;
const mvn = (mu, S) => { const L = E.cholesky(S), z = mu.map(() => r.n()); return Float64Array.from(mu, (m, i) => m + L[i].reduce((s, v, j) => s + (j <= i ? v * z[j] : 0), 0)); };
const pop = E.inverse(prior), zero = new Float64Array(D);
function world(k) {
  const p = drawParams(5e6 + +seed * 1e4 + k); // semi diversi da quelli del motore
  if (mode === 'ostile') return { ...p, kt: 1, shrink: 0.35, lapse: 0.15, item: () => ({ ka: 0.6, db: 0 }) };
  return p;
}
const answer = (q, th, w) => { let u = r(); const m = w.item(q.id), e = E.linear(q, th, E.loadings(q, m), m); for (let k = 0; k < 5; k++) if ((u -= E.categoryStats(e, k, w.kt, w.lapse).prob) < 0) return k + 1; return 5; };
const person = (k) => { const w = world(k), p = P[Math.floor(r() * P.length)], d = partyDist(p, w, C); return { w, p: p.id, th: r() < w.loose ? mvn(zero, pop) : mvn(d.mu, d.C) }; };
const quiz = (h, n = 28) => { const asked = [], ans = []; for (let i = 0; i < n; i++) { const q = E.nextItem(Q, asked, E.estimate(ans, prior), prior, P, r); asked.push(q.id); ans.push({ item: q, value: answer(q, h.th, h.w) }); } return ans; };
if (mode === 'numerico') {
  // Laplace contro campionamento per importanza (proposta t di Student a 5 gradi, 20.000 punti)
  let dm = 0, ds = 0, wm = 0, ess = 0, c = 0;
  for (let k = 0; k < +N; k++) {
    const ans = quiz(person(k)), e = E.estimate(ans, prior), L = E.cholesky(e.cov), S = 20000, lw = [], T = [];
    for (let s = 0; s < S; s++) {
      const z = Array.from({ length: D }, () => r.n()), g = Array.from({ length: 5 }, () => r.n() ** 2).reduce((a, b) => a + b) / 5, f = 1 / Math.sqrt(g), q2 = z.reduce((a, b) => a + b * b, 0) / g;
      const t = Float64Array.from(e.mean, (m, i) => m + f * L[i].reduce((a, v, j) => a + (j <= i ? v * z[j] : 0), 0));
      let lp = 0; for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) lp -= 0.5 * t[i] * prior[i][j] * t[j];
      for (const a of ans) lp += Math.log(E.categoryStats(E.linear(a.item, t), a.value - 1).prob);
      lw.push(lp + (5 + D) / 2 * Math.log(1 + q2 / 5)); T.push(t);
    }
    const m = Math.max(...lw), w = lw.map((v) => Math.exp(v - m)), z = w.reduce((a, b) => a + b); ess += z * z / w.reduce((a, b) => a + b * b, 0) / S / +N;
    for (let i = 0; i < E.K; i++) { let mu = 0, v = 0; T.forEach((t, s) => (mu += w[s] * t[i] / z)); T.forEach((t, s) => (v += w[s] * (t[i] - mu) ** 2 / z)); const sd = Math.sqrt(v), d = Math.abs(mu - e.mean[i]) / sd; dm += d; wm = Math.max(wm, d); ds += Math.sqrt(e.cov[i][i]) / sd; c++; }
  }
  console.log(JSON.stringify({ persone: +N, scarto_media_in_sd: +(dm / c).toFixed(3), scarto_massimo: +wm.toFixed(3), rapporto_sd: +(ds / c).toFixed(3), campione_efficace: +ess.toFixed(2) }));
} else {
  const out = [];
  for (let k = 0; k < +N; k++) {
    const h = person(k), ans = quiz(h), e0 = E.estimate(ans, prior), e1 = X.run(ans);
    const f = (e, rank) => ({ m: [...e.mean].slice(0, 8), s: e.cov.slice(0, 8).map((x, i) => Math.sqrt(x[i])), pv: rank.find((x) => x.id === h.p).prob, top: rank[0].prob, ok: +(rank[0].id === h.p), ok3: +rank.slice(0, 3).some((x) => x.id === h.p), br: rank.reduce((s, x) => s + (x.prob - (x.id === h.p)) ** 2, 0) });
    out.push({ th: [...h.th].slice(0, 8), a: f(e0, E.partyProbabilities(e0, prior, P)), b: f(e1, e1.rank), first: e1.rank[0].first, ok: +(e1.rank[0].id === h.p) });
  }
  console.log(JSON.stringify(out));
}
