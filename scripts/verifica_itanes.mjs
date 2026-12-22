/**
 * Verifica fuori campione su elettori reali: ITANES 2022 (Vezzoni et al. 2023), uso non profit.
 * Nessun parametro di V9 è stato stimato su questi dati: la corrispondenza domanda -> asse
 * qui sotto è fissata a priori. I dati non sono nel repository.
 * Uso: node scripts/verifica_itanes.mjs /percorso/pre.tab [out.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as E from '../js/engine.js';
import { PARTIES, PRIOR_CORR } from '../js/parties.js';
const [head, ...rows] = readFileSync(process.argv[2], 'latin1').trim().split('\n').map((l) => l.replace(/\r/g, '').split('\t').map((x) => x.replace(/"/g, '')));
const col = Object.fromEntries(head.map((h, i) => [h, i]));
const [IMM, EUR, IST] = [3, 4, 7];
// [variabile, asse, verso, a, b, conversione a 1..5]
const bin10 = (x) => (x > 10 ? null : Math.min(5, 1 + Math.floor(x / 2.2)));
const agree = (x) => (x > 5 ? null : 6 - x);
const good = (x) => ({ 1: 1, 3: 3, 2: 5 })[x] ?? null; // 1 bene, 2 male
const M = [
  ['D03_3', IMM, -1, 1.8, 0, (x) => (x > 7 ? null : [1, 2, 2, 3, 4, 4, 5][x - 1])], ['D03_4', IMM, 1, 1.6, 0, bin10],
  ['D03_5', IMM, -1, 1.8, 0, bin10], ['D03_6', IMM, -1, 1.6, 0, bin10],
  ['D03_1', EUR, 1, 1.7, 0.6, good], ['D03_2', EUR, 1, 1.7, 0.7, good],
  ...['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => [`D07_0${n}`, IST, 1, 1.3, -0.4, agree]),
].map(([v, axis, key, a, b, f]) => ({ v, f, item: { id: v, axis, key, a, b } }));
const by = Object.fromEntries(PARTIES.map((p) => [p.id, p]));
const mean = (x, y) => x.pos.map((v, i) => (v + y.pos[i]) / 2);
const CODE = { 1: 'FdI', 2: 'Lega', 3: 'FI', 4: 'AzIV', 5: 'M5S', 6: 'PD', 7: '+E', 9: 'AVS' };
const P = ['FdI', 'Lega', 'FI', 'M5S', 'PD', '+E', 'AVS'].map((i) => by[i]).concat({ id: 'AzIV', pos: mean(by.A, by.IV), sd: by.A.sd });
const polls = { FdI: 24.5, PD: 21.5, M5S: 13, Lega: 12.5, FI: 8, AzIV: 6.8, AVS: 3.4, '+E': 2 }; // ultimi sondaggi pubblici, settembre 2022
// --- V8, formule e posizioni del sito pubblicato ---
const V8 = { PD: [-.35, -.2, -.35, -.45, -.45, -.25, -.55, -.35], AVS: [-.8, -.35, -.7, -.55, -.95, -.65, -.85, -.45], M5S: [-.35, -.05, -.25, -.1, -.75, -.45, -.65, -.2], FI: [.5, .25, .35, -.15, .3, .25, .2, .35], Lega: [.2, .7, .6, .85, .3, .1, .35, .8], FdI: [.3, .65, .75, .75, .2, .05, .5, .75], '+E': [.18, -.42, -.52, -.78, -.28, .28, -.18, -.32], AzIV: [.24, -.17, -.15, -.4, -.15, .33, -.06, -.07] };
const L8 = { [IMM]: [0, .175, .14, .972, 0, 0, .07, 0], [EUR]: [0, 0, -.107, .994, 0, 0, 0, 0], [IST]: [0, -.238, 0, 0, 0, -.068, -.969, 0] };
const D8 = { [IMM]: .9, [EUR]: 1, [IST]: .8271 };
const clip = (x, a, b) => Math.max(a, Math.min(b, x));
function v8(ans) {
  const s = Array(8).fill(0), t = Array(8).fill(0), ab = s.map(() => []);
  for (const { item, value } of ans) {
    const r = item.key * (value - 3) / 2, sal = Math.abs(r) > .8 ? 1.5 : Math.abs(r) > .3 ? 1 : .5, l = L8[item.axis], d = D8[item.axis];
    l.forEach((w, i) => { if (Math.abs(w) > 1e-9) { s[i] += r * w * d * sal; t[i] += Math.abs(w) * d * sal; ab[i].push(Math.abs(r)); } });
  }
  const pr = s.map((x, i) => (t[i] ? clip(x / t[i], -1, 1) : 0)), mx = Math.max(1, ...t);
  const cf = t.map((x, i) => Math.max(.2, clip(.62 * clip(x / mx, 0, 1) + .38 * (ab[i].length ? ab[i].reduce((a, b) => a + b) / ab[i].length : 0), 0, 1)));
  return Object.entries(V8).map(([id, q]) => {
    const dl = pr.map((x, i) => (x - q[i]) * cf[i]);
    const eu = 1 - Math.sqrt(dl.reduce((a, x) => a + x * x, 0)) / Math.sqrt(32), ma = 1 - dl.reduce((a, x) => a + Math.abs(x), 0) / 16;
    const n = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0)) || 1e-9, cos = pr.reduce((a, x, i) => a + x * q[i], 0) / n(pr) / n(q);
    return { id, prob: .4 * eu + .3 * ma + .3 * (1 + cos) / 2 };
  }).sort((a, b) => b.prob - a.prob);
}
const prior = E.priorPrecision(PRIOR_CORR), data = [];
for (const r of rows) {
  const vote = CODE[+r[col.D10_1]]; if (!vote) continue;
  const ans = M.map((m) => { const raw = r[col[m.v]]; const x = raw === '' ? null : m.f(+raw); return x ? { item: m.item, value: x } : null; }).filter(Boolean);
  if (ans.length >= 12) data.push({ vote, ans }); // solo chi ha ricevuto il questionario completo
}
const ids = P.map((p) => p.id), n = data.length, share = Object.fromEntries(ids.map((i) => [i, data.filter((d) => d.vote === i).length / n]));
const BL = { FdI: 'cdx', Lega: 'cdx', FI: 'cdx' };
function score(name, f, isProb) {
  let t1 = 0, t3 = 0, bl = 0, ll = 0, conf = 0; const rec = Object.fromEntries(ids.map((i) => [i, 0])), bins = Array.from({ length: 5 }, () => [0, 0, 0]);
  for (const d of data) {
    const r = f(d); const ok = r[0].id === d.vote;
    if (ok) { t1++; rec[d.vote]++; } if (r.slice(0, 3).some((x) => x.id === d.vote)) t3++;
    if ((BL[r[0].id] || 'no') === (BL[d.vote] || 'no')) bl++;
    if (isProb) { ll -= Math.log(Math.max(1e-9, r.find((x) => x.id === d.vote).prob)); conf += r[0].prob; const b = bins[Math.min(4, Math.floor(r[0].prob * 5))]; b[0]++; b[1] += r[0].prob; b[2] += ok; }
  }
  const o = { nome: name, primo: t1 / n, primi3: t3 / n, bilanciata: ids.reduce((s, i) => s + rec[i] / (share[i] * n), 0) / ids.length, area: bl / n };
  if (isProb) Object.assign(o, { logloss: ll / n, fiducia: conf / n, calibrazione: bins.filter((b) => b[0] > 20).map((b) => ({ n: b[0], detta: +(b[1] / b[0]).toFixed(3), reale: +(b[2] / b[0]).toFixed(3) })) });
  return o;
}
const v9 = (w) => (d) => E.partyProbabilities(E.estimate(d.ans, prior), prior, P, { weights: w });
const out = { n, quote: share, risultati: [score('V8', (d) => v8(d.ans)), score('V9', v9(null), true), score('V9 + sondaggi', v9(polls), true)] };
console.log(JSON.stringify(out, null, 1));
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
