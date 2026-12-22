/**
 * Stima dei seggi con la legge 9 ottobre 2026 n. 180.
 * Semplificazioni dichiarate: riparto nazionale unico anche al Senato (la legge lo fa per regione),
 * niente circoscrizione Estero (8 deputati, 4 senatori), niente seggi speciali di Valle d'Aosta e Trentino-Alto Adige.
 */
export const HOUSES = { camera: { seats: 392, bonus: 70, cap: 220, majority: 201 }, senato: { seats: 196, bonus: 35, cap: 113, majority: 103 } };
export const COALITIONS = {
  separati: { csx: ['PD', 'M5S', 'AVS', 'IV', '+E'], cdx: ['FdI', 'Lega', 'FI', 'NM'], fn: ['FN'], az: ['A'] },
  fn_cdx: { csx: ['PD', 'M5S', 'AVS', 'IV', '+E'], cdx: ['FdI', 'Lega', 'FI', 'NM', 'FN'], az: ['A'] },
};
const sum = (a) => a.reduce((x, y) => x + y, 0);
/** Quozienti interi e più alti resti. */
export function hare(votes, seats) {
  const ids = Object.keys(votes), tot = sum(Object.values(votes)), out = {};
  if (!tot || seats <= 0) { ids.forEach((i) => (out[i] = 0)); return out; }
  const q = ids.map((i) => [i, votes[i] * seats / tot]);
  q.forEach(([i, v]) => (out[i] = Math.floor(v)));
  let left = seats - sum(Object.values(out));
  for (const [i] of q.sort((a, b) => (b[1] % 1) - (a[1] % 1))) if (left-- > 0) out[i]++;
  return out;
}
/** votes: {partito: %}. Restituisce seggi per lista, per coalizione e chi prende il premio. */
export function allocate(votes, coalitions, H) {
  const cv = {}, elig = {};
  for (const [c, list] of Object.entries(coalitions)) {
    const l = list.filter((p) => votes[p] > 0), over = l.filter((p) => votes[p] >= 3);
    cv[c] = sum(l.map((p) => votes[p]));
    const coalOk = l.length > 1 && cv[c] >= 10 && over.length;
    const best = coalOk ? l.filter((p) => votes[p] < 3).sort((a, b) => votes[b] - votes[a])[0] : null;
    elig[c] = best ? [...over, best] : over;
  }
  const [win] = Object.entries(cv).sort((a, b) => b[1] - a[1])[0];
  const bonus = cv[win] >= 42 && elig[win].length ? win : null;
  const split = (n, cs) => {
    const s = hare(Object.fromEntries(cs.map((c) => [c, sum(elig[c].map((p) => votes[p]))])), n);
    return s;
  };
  const all = Object.keys(coalitions);
  let cs = split(H.seats - (bonus ? H.bonus : 0), all);
  if (bonus) {
    cs[bonus] += H.bonus;
    if (cs[bonus] > H.cap) { cs = split(H.seats - H.cap, all.filter((c) => c !== bonus)); cs[bonus] = H.cap; }
  }
  const lists = {};
  for (const c of all) Object.assign(lists, hare(Object.fromEntries(elig[c].map((p) => [p, votes[p]])), cs[c]));
  return { coalition: cs, lists, bonus, votes: cv };
}
/** Errore tipico (dev. standard) di una media di sondaggi: circa 2 punti per un partito al 15%. Ipotesi, non stima. */
export const pollError = (p) => 2 * Math.sqrt(p * (100 - p) / (15 * 85));
/** Montecarlo: fa variare i voti entro l'errore dei sondaggi e rifà il conto dei seggi. */
export function simulate(avg, coalitions, H, n = 4000, seed = 42) {
  let s = seed >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const ids = Object.keys(avg), other = Math.max(0, 100 - sum(Object.values(avg)));
  const S = Object.fromEntries(Object.keys(coalitions).map((c) => [c, []])), B = { nessuno: 0 }, M = { nessuna: 0 };
  for (const c in coalitions) { B[c] = 0; M[c] = 0; }
  for (let k = 0; k < n; k++) {
    const v = {}; for (const i of ids) v[i] = Math.max(0.05, avg[i] + g() * pollError(avg[i]));
    const t = (sum(Object.values(v)) + other) / 100; for (const i of ids) v[i] /= t;
    const r = allocate(v, coalitions, H);
    B[r.bonus || 'nessuno']++;
    let maj = 'nessuna';
    for (const c in S) { S[c].push(r.coalition[c]); if (r.coalition[c] >= H.majority) maj = c; }
    M[maj]++;
  }
  const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  const out = {}; for (const c in S) { S[c].sort((a, b) => a - b); out[c] = { med: q(S[c], 0.5), lo: q(S[c], 0.1), hi: q(S[c], 0.9) }; }
  for (const o of [B, M]) for (const k in o) o[k] /= n;
  return { seats: out, bonus: B, majority: M };
}
