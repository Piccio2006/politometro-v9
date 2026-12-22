/**
 * Motore 9.1: media di molte versioni plausibili del modello in engine.js.
 *
 * Pesi delle domande, soglie, moderazione degli elettori e quota di risposte distratte sono ipotesi,
 * non misure. Invece di fissarle, ne estraiamo M combinazioni e facciamo la media: il risultato porta
 * con sé anche l'incertezza su queste scelte. Valori fissati in docs/protocollo-9.1.md.
 */
import * as E from './engine.js';
import { SALIENCE } from './parties.js';
const { K } = E, D = K + 1;
export const M = 60;

export function rng(seed) { // mulberry32: stesso seme, stesso risultato per tutti
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  u.n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return u;
}
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** Una versione plausibile del modello. */
export function drawParams(seed) {
  const r = rng(seed), un = (a, b) => a + (b - a) * r(), cache = new Map();
  return {
    kt: Math.exp(0.15 * r.n()), shrink: un(0.4, 0.8), within: un(0.6, 0.95), lapse: un(0.01, 0.1), loose: un(0.05, 0.3),
    item(id) { let m = cache.get(id); if (!m) { const q = rng(hash(`${seed}:${id}`)); m = { ka: Math.exp(0.25 * q.n()), db: 0.35 * q.n() }; cache.set(id, m); } return m; },
  };
}
/** Quanto si somigliano fra loro, su un tema, gli elettori di un partito che lo mette al centro. */
export const salienceFactor = (s) => (s == null ? 1 : Math.min(1.2, Math.max(0.85, (5.9 / s) ** 0.25)));
const SD_MIN = [0, 0, 0, 0, 0, 0.28, 0, 0.4];
const partySd = (p, i) => (p.fonte === 'redazione' ? p.sd[i] : Math.max(p.sd[i], SD_MIN[i]));

/** Media e covarianza degli elettori di un partito in una versione del modello. */
export function partyDist(p, par, corr, focus = []) {
  const sal = p.sal || SALIENCE[p.id] || [], C = Array.from({ length: D }, () => new Float64Array(D)), mu = new Float64Array(D);
  const s = p.pos.map((_, i) => par.within * salienceFactor(sal[i]) * (focus.includes(i) ? Math.SQRT1_2 : 1));
  for (let i = 0; i < K; i++) {
    mu[i] = par.shrink * p.pos[i];
    for (let j = 0; j < K; j++) C[i][j] = i === j ? s[i] ** 2 + partySd(p, i) ** 2 * (focus.includes(i) ? 0.5 : 1) : 0.5 * corr[i][j] * s[i] * s[j];
  }
  C[K][K] = E.ACQ_SD ** 2;
  return { mu, C };
}
/** log p(risposte | elettori ~ N(mu, P^-1)), a meno di una costante comune a tutti i partiti. */
function evidence(L, h, g) {
  const A = L.map((r, i) => r.map((v, j) => v + g.P[i][j])), b = h.map((v, i) => v + g.Pm[i]), ch = E.cholesky(A), x = E.cholSolve(ch, b);
  let q = 0; for (let i = 0; i < D; i++) q += b[i] * x[i];
  return 0.5 * (q - g.c - g.ld - E.logdet(ch));
}
function gaussian(mu, C) {
  const P = E.inverse(C), Pm = P.map((r) => r.reduce((s, v, j) => s + v * mu[j], 0));
  return { P, Pm: Float64Array.from(Pm), c: mu.reduce((s, v, i) => s + v * Pm[i], 0), ld: E.logdet(E.cholesky(C)) };
}

export class Ensemble {
  constructor(parties, corr, { m = M, seed = 91 } = {}) {
    this.parties = parties; this.corr = corr; this.prior = E.priorPrecision(corr);
    this.draws = Array.from({ length: m }, (_, i) => drawParams(seed * 1000 + i));
    const C = E.inverse(this.prior); this.pop = gaussian(new Float64Array(D), C); this.cache = new Map();
  }
  dists(focus) {
    const k = [...focus].sort().join();
    if (!this.cache.has(k)) this.cache.set(k, this.draws.map((d) => this.parties.map((p) => { const { mu, C } = partyDist(p, d, this.corr, focus); return gaussian(mu, C); })));
    return this.cache.get(k);
  }
  /** Stima completa: posizione, margini, affinità e stabilità del primo posto. */
  run(answers, { weights = null, focus = [], m = this.draws.length } = {}) {
    const G = this.dists(focus), n = this.parties.length, prob = new Float64Array(n), first = new Float64Array(n), mean = new Float64Array(D), S = Array.from({ length: D }, () => new Float64Array(D)), means = [];
    const w = this.parties.map((p) => (weights ? weights[p.id] || 0 : 1));
    for (let k = 0; k < m; k++) {
      const par = this.draws[k], e = E.estimate(answers, this.prior, par), h = new Float64Array(D);
      const L = e.precision.map((r, i) => r.map((v, j) => { h[i] += v * e.mean[j]; return v - this.prior[i][j]; }));
      const pop = evidence(L, h, this.pop), lg = G[k].map((g) => { const x = evidence(L, h, g), a = Math.log(1 - par.loose) + x, b = Math.log(par.loose) + pop, t = Math.max(a, b); return t + Math.log(Math.exp(a - t) + Math.exp(b - t)); });
      const t = Math.max(...lg), q = lg.map((v, i) => w[i] * Math.exp(v - t)), z = q.reduce((a, b) => a + b, 0);
      let best = 0; q.forEach((v, i) => { prob[i] += v / z / m; if (v > q[best]) best = i; }); first[best] += 1 / m;
      means.push(e.mean);
      for (let i = 0; i < D; i++) { mean[i] += e.mean[i] / m; for (let j = 0; j < D; j++) S[i][j] += e.cov[i][j] / m; }
    }
    for (const x of means) for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) S[i][j] += (x[i] - mean[i]) * (x[j] - mean[j]) / m;
    const rank = this.parties.map((p, i) => ({ id: p.id, prob: prob[i], first: first[i] })).sort((a, b) => b.prob - a.prob);
    return { mean, cov: S, n: answers.length, rank };
  }
  /** Affidabilità di ogni tema: quota d'incertezza iniziale eliminata dalle risposte (0-1). */
  reliability(res) { return E.AXES.map((_, i) => Math.max(0, 1 - res.cov[i][i] / this.corr[i][i])); }
  /** Quanto cambia il punteggio di un partito se si toglie ciascuna risposta. */
  influence(answers, id, opt = {}) {
    const m = 20, get = (a) => this.run(a, { ...opt, m }).rank.find((r) => r.id === id).prob, full = get(answers);
    return answers.map((r, i) => ({ item: r.item, value: r.value, delta: full - get(answers.filter((_, j) => j !== i)) })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  }
}
