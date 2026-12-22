/**
 * Motore Politometro V9.
 *
 * Modello: risposta graduata multidimensionale (MIRT, Samejima 1969) con
 *  - 8 assi politici correlati,
 *  - 1 fattore di disturbo per l'acquiescenza (la tendenza a dire "d'accordo" a tutto),
 *  - stima bayesiana (massimo a posteriori + approssimazione di Laplace),
 *  - scelta adattiva della domanda successiva,
 *  - probabilità di partito per integrazione esatta sulla gaussiana dell'utente.
 * Nessuna dipendenza: gira identico nel browser e in Node.
 */
export const AXES = ['ECO', 'DIR', 'SIC', 'IMM', 'EUR', 'AMB', 'EST', 'IST'];
export const K = AXES.length;
const D = K + 1; // + acquiescenza
export const ACQ_SD = 0.8;       // quanto variano le persone nel dire sempre sì
const THRESHOLDS = [-1.9, -0.45, 0.45, 1.9]; // 5 categorie
export const WITHIN_SD = 0.75;          // dispersione degli elettori attorno al proprio partito
// Gli elettori sono più moderati dei partiti che votano. 0,6 è fissato a priori: con WITHIN_SD
// dà una varianza totale vicina a 1, coerente col prior. Non è stato scelto sui dati di verifica.
export const PARTY_SHRINK = 0.6;

// ---------- algebra ----------
const zeros = (n) => Array.from({ length: n }, () => new Float64Array(n));
export function cholesky(A) {
  const n = A.length, L = zeros(n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    let s = A[i][j];
    for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    if (i === j) { if (s <= 0) throw new Error('matrice non definita positiva'); L[i][i] = Math.sqrt(s); }
    else L[i][j] = s / L[j][j];
  }
  return L;
}
export function cholSolve(L, b) {
  const n = L.length, y = new Float64Array(n), x = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k][i] * x[k]; x[i] = s / L[i][i]; }
  return x;
}
export function inverse(A) {
  const n = A.length, L = cholesky(A), R = zeros(n);
  for (let j = 0; j < n; j++) { const e = new Float64Array(n); e[j] = 1; const x = cholSolve(L, e); for (let i = 0; i < n; i++) R[i][j] = x[i]; }
  return R;
}
export const logdet = (L) => 2 * L.reduce((s, r, i) => s + Math.log(r[i]), 0);
const sig = (x) => 1 / (1 + Math.exp(-x));

// ---------- item ----------
/** Vettore dei pesi: asse principale, eventuale secondario, acquiescenza (sempre positiva). */
export function loadings(item, m = null) {
  const ka = m ? m.ka : 1;
  const v = new Float64Array(D);
  v[item.axis] = item.key * item.a * ka;
  if (item.sec) for (const [ax, w] of item.sec) v[ax] += w * ka;
  v[K] = 1;
  return v;
}
/** Probabilità delle 5 risposte dato il predittore lineare, più punteggio e informazione di Fisher. */
export function categoryStats(eta, cat, kt = 1, lapse = 0) {
  const P = [1], dP = [0];
  for (const t of THRESHOLDS) { const p = sig(eta - kt * t); P.push(p); dP.push(p * (1 - p)); }
  P.push(0); dP.push(0);
  let info = 0, score = 0, prob = 0;
  for (let k = 0; k < 5; k++) {
    const p = Math.max((1 - lapse) * (P[k] - P[k + 1]) + lapse / 5, 1e-9), d = (1 - lapse) * (dP[k] - dP[k + 1]);
    info += d * d / p;
    if (k === cat) { score = d / p; prob = p; }
  }
  return { info, score, prob };
}
const offset = (item, m) => -item.key * item.a * (m ? m.ka : 1) * ((item.b || 0) + (m ? m.db : 0));
export function linear(item, theta, load = loadings(item), m = null) {
  let e = offset(item, m);
  for (let i = 0; i < D; i++) e += load[i] * theta[i];
  return e;
}
export function responseProbs(item, theta) {
  const e = linear(item, theta);
  return [0, 1, 2, 3, 4].map((k) => categoryStats(e, k).prob);
}

// ---------- prior ----------
export function priorPrecision(corr) {
  const S = zeros(D);
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) S[i][j] = corr[i][j];
  S[K][K] = ACQ_SD ** 2;
  return inverse(S);
}

// ---------- stima ----------
/**
 * answers: [{item, value 1..5}] ("non so" non va passato: non porta informazione).
 * Restituisce media e covarianza a posteriori.
 */
export function estimate(answers, prior, par = null) {
  const kt = par ? par.kt : 1, lapse = par ? par.lapse : 0;
  const rows = answers.map((r) => { const m = par ? par.item(r.item.id) : null; return { ...r, m, load: loadings(r.item, m) }; });
  let th = new Float64Array(D);
  const objective = (t) => {
    let f = 0;
    for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) f -= 0.5 * t[i] * prior[i][j] * t[j];
    for (const r of rows) f += Math.log(categoryStats(linear(r.item, t, r.load, r.m), r.value - 1, kt, lapse).prob);
    return f;
  };
  const build = (t) => {
    const H = prior.map((r) => Float64Array.from(r)), g = new Float64Array(D);
    for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) g[i] -= prior[i][j] * t[j];
    for (const r of rows) {
      const { info, score } = categoryStats(linear(r.item, t, r.load, r.m), r.value - 1, kt, lapse);
      for (let i = 0; i < D; i++) if (r.load[i]) {
        g[i] += score * r.load[i];
        for (let j = 0; j < D; j++) H[i][j] += info * r.load[i] * r.load[j];
      }
    }
    return { H, g };
  };
  let f = objective(th);
  for (let it = 0; it < 60; it++) {
    const { H, g } = build(th), step = cholSolve(cholesky(H), g);
    let s = 1, next, fn;
    do { next = th.map((v, i) => v + s * step[i]); fn = objective(next); s /= 2; } while (fn < f - 1e-12 && s > 1e-6);
    const delta = Math.max(...step.map(Math.abs));
    th = next; f = fn;
    if (delta < 1e-7) break;
  }
  const { H } = build(th);
  return { mean: th, precision: H, cov: inverse(H), n: rows.length };
}

// ---------- partiti ----------
/** Prob. a posteriori dei partiti. weights: partito -> peso a priori (default uniforme). focus: assi prioritari. */
export function partyProbabilities(post, prior, parties, { weights = null, focus = [] } = {}) {
  // Verosimiglianza gaussiana delle risposte = posteriore / prior, in forma informativa.
  const L = zeros(D), h = new Float64Array(D);
  for (let i = 0; i < D; i++) for (let j = 0; j < D; j++) {
    L[i][j] = post.precision[i][j] - prior[i][j];
    h[i] += post.precision[i][j] * post.mean[j];
  }
  const logs = parties.map((p) => {
    const w = weights ? (weights[p.id] || 0) : 1;
    if (w <= 0) return -Infinity;
    const A = zeros(D), b = Float64Array.from(h);
    let c = 0, ld = 0;
    for (let i = 0; i < D; i++) {
      const mu = i < K ? PARTY_SHRINK * p.pos[i] : 0;
      let v = i < K ? WITHIN_SD ** 2 + p.sd[i] ** 2 : ACQ_SD ** 2;
      if (focus.includes(i)) v /= 2;
      for (let j = 0; j < D; j++) A[i][j] = L[i][j];
      A[i][i] += 1 / v; b[i] += mu / v; c += mu * mu / v; ld += Math.log(v);
    }
    const ch = cholesky(A), x = cholSolve(ch, b);
    let q = 0; for (let i = 0; i < D; i++) q += b[i] * x[i];
    return Math.log(w) + 0.5 * (q - c - ld - logdet(ch));
  });
  const m = Math.max(...logs), e = logs.map((l) => Math.exp(l - m)), s = e.reduce((a, b) => a + b, 0);
  return parties.map((p, i) => ({ id: p.id, prob: e[i] / s })).sort((a, b) => b.prob - a.prob);
}

/** Vicinanza 0-100 descrittiva: 100 = stessa posizione, 0 = agli estremi opposti. */
export function closeness(mean, pos, focus = []) {
  let s = 0, w = 0;
  for (let i = 0; i < K; i++) {
    if (pos[i] == null) continue;
    const k = focus.includes(i) ? 2 : 1;
    s += k * ((toScale(mean[i]) - toScale(pos[i])) / 200) ** 2; w += k;
  }
  return Math.round(100 * (1 - Math.sqrt(s / w)));
}

// ---------- scelta adattiva ----------
/** Domanda che riduce di più l'incertezza, pesando gli assi che separano i partiti ancora in gioco. */
export function nextItem(bank, asked, post, prior, parties, rng = Math.random) {
  const done = new Set(asked);
  const free = bank.filter((q) => !done.has(q.id));
  if (!free.length) return null;
  const pp = new Map(partyProbabilities(post, prior, parties).map((p) => [p.id, p.prob]));
  const W = new Float64Array(D);
  let tot = 0;
  for (let i = 0; i < K; i++) {
    let m = 0, v = 0;
    for (const p of parties) m += pp.get(p.id) * p.pos[i];
    for (const p of parties) v += pp.get(p.id) * (p.pos[i] - m) ** 2;
    W[i] = v; tot += v;
  }
  for (let i = 0; i < K; i++) W[i] = 0.6 + 0.4 * K * W[i] / (tot || 1);
  // Mai due domande di fila sullo stesso tema, e nessun asse lasciato indietro.
  const count = new Array(K).fill(0);
  for (const id of asked) { const q = bank.find((x) => x.id === id); if (q) count[q.axis]++; }
  const last = bank.find((q) => q.id === asked[asked.length - 1]);
  const min = Math.min(...AXES.map((_, i) => free.some((q) => q.axis === i) ? count[i] : Infinity));
  const scored = free
    .filter((q) => count[q.axis] <= min + 2)
    .filter((q, _, a) => !last || q.axis !== last.axis || a.every((x) => x.axis === last.axis))
    .map((q) => {
      const load = loadings(q), info = categoryStats(linear(q, post.mean, load), 0).info;
      const Sa = post.cov.map((r) => r.reduce((s, v, j) => s + v * load[j], 0));
      const aSa = load.reduce((s, v, i) => s + v * Sa[i], 0);
      let gain = 0;
      for (let i = 0; i < K; i++) gain += W[i] * Sa[i] ** 2;
      return { q, gain: gain * info / (1 + info * aSa) };
    }).sort((a, b) => b.gain - a.gain);
  // Un po' di casualità fra le migliori: due persone non vedono lo stesso test.
  const top = scored.filter((s) => s.gain >= 0.85 * scored[0].gain).slice(0, 3);
  return top[Math.floor(rng() * top.length)].q;
}

// ---------- presentazione ----------
/** Dalla scala latente a -100..+100. */
export const toScale = (t) => 100 * Math.tanh(t / 1.5);
/** Posizione e intervallo di credibilità dell'80% per ogni asse. */
export function axisResults(post) {
  return AXES.map((id, i) => {
    const sd = Math.sqrt(post.cov[i][i]);
    return { id, value: toScale(post.mean[i]), lo: toScale(post.mean[i] - 1.2816 * sd), hi: toScale(post.mean[i] + 1.2816 * sd), sd };
  });
}
/** Scarto fra risposte date e attese: valori alti = risposte incoerenti o casuali. */
export function coherence(answers, post) {
  if (answers.length < 6) return null;
  let z = 0;
  for (const r of answers) {
    const p = responseProbs(r.item, post.mean);
    const m = p.reduce((s, v, k) => s + v * k, 0), v = p.reduce((s, x, k) => s + x * (k - m) ** 2, 0);
    z += (r.value - 1 - m) ** 2 / Math.max(v, 0.05);
  }
  return z / answers.length;
}
