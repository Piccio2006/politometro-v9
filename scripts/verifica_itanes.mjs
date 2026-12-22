/**
 * Verifica fuori campione su elettori reali: ITANES 2022 (Vezzoni et al. 2023), uso non profit.
 * Nessun parametro di V9 è stato stimato su questi dati: la corrispondenza domanda -> asse
 * qui sotto è fissata a priori. I dati non sono nel repository.
 * Uso: node scripts/verifica_itanes.mjs /percorso/pre.tab [out.json]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as E from '../js/engine.js';
import { Ensemble, rng } from '../js/ensemble.js';
import { PARTIES, PRIOR_CORR, SALIENCE } from '../js/parties.js';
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
const BL = { FdI: 'cdx', Lega: 'cdx', FI: 'cdx' }, area = (i) => BL[i] || 'no';
const X = new Ensemble(P.map((p) => (p.id === 'AzIV' ? { ...p, fonte: 'CHES', sal: SALIENCE.A } : p)), PRIOR_CORR), r = rng(2022);
const v90 = (w) => (d) => E.partyProbabilities(E.estimate(d.ans, prior), prior, P, { weights: w }), v91 = (w) => (d) => X.run(d.ans, { weights: w }).rank;
// Riferimenti semplici: media delle risposte per tema e distanza dal partito
const near = (norm) => (d) => { const t = [IMM, EUR, IST].map((a) => { const v = d.ans.filter((x) => x.item.axis === a).map((x) => x.item.key * (x.value - 3) / 2); return v.length ? v.reduce((p, q) => p + q) / v.length : 0; }); return P.map((p) => ({ id: p.id, prob: -norm([IMM, EUR, IST].map((a, i) => t[i] - p.pos[a] / 2)) })).sort((a, b) => b.prob - a.prob); };
const top = ids.slice().sort((a, b) => share[b] - share[a]);
const METHODS = {
  'Caso': [() => ids.map((id) => [r(), id]).sort((a, b) => a[0] - b[0]).map(([, id]) => ({ id, prob: 1 / 8 })), true], 'Sempre il più votato': [() => top.map((id) => ({ id, prob: 0 })), false],
  'Distanza euclidea': [near((v) => Math.hypot(...v)), false], 'Distanza a blocchi': [near((v) => v.reduce((s, x) => s + Math.abs(x), 0)), false],
  'V8': [(d) => v8(d.ans), false], '9.0': [v90(null), true], '9.1': [v91(null), true], '9.0 + sondaggi': [v90(polls), true], '9.1 + sondaggi': [v91(polls), true],
};
const wq = data.map((d) => 1 / (share[d.vote] * 8)); // partiti ripesati in parti uguali
const rows1 = {};
for (const [name, [f, isP]] of Object.entries(METHODS)) rows1[name] = { isP, r: data.map((d) => { const k = f(d), pv = k.find((x) => x.id === d.vote).prob; return { ok: +(k[0].id === d.vote), ok3: +k.slice(0, 3).some((x) => x.id === d.vote), ar: +(area(k[0].id) === area(d.vote)), ll: -Math.log(Math.max(1e-9, pv)), br: k.reduce((s, x) => s + (x.prob - (x.id === d.vote)) ** 2, 0), top: k[0].prob, first: k[0].first, id: k[0].id }; }) };
const ece = (R, I, w) => { const b = {}; let W = 0; for (const i of I) { const x = R[i], k = Math.min(9, Math.floor(x.top * 10)), u = w ? wq[i] : 1; b[k] = (b[k] || 0) + u * (x.top - x.ok); W += u; } return Object.values(b).reduce((s, v) => s + Math.abs(v), 0) / W; };
const mean1 = (R, I, k, w) => { let s = 0, W = 0; for (const i of I) { const u = w ? wq[i] : 1; s += u * R[i][k]; W += u; } return s / W; };
const all = data.map((_, i) => i), boots = Array.from({ length: 2000 }, () => all.map(() => Math.floor(r() * n)));
const ci = (g) => { const v = boots.map(g).sort((a, b) => a - b); return [g(all), v[49], v[1949]].map((x) => +x.toFixed(4)); };
const METR = { primo: (R) => (I) => mean1(R, I, 'ok'), primi3: (R) => (I) => mean1(R, I, 'ok3'), bilanciata: (R) => (I) => mean1(R, I, 'ok', true), area: (R) => (I) => mean1(R, I, 'ar') };
const PMETR = { logloss: (R) => (I) => mean1(R, I, 'll'), brier: (R) => (I) => mean1(R, I, 'br'), ece: (R) => (I) => ece(R, I), logloss_pari: (R) => (I) => mean1(R, I, 'll', true), ece_pari: (R) => (I) => ece(R, I, true) };
const risultati = Object.entries(rows1).map(([nome, { isP, r: R }]) => ({ nome, ...Object.fromEntries(Object.entries({ ...METR, ...(isP ? PMETR : {}) }).map(([k, g]) => [k, ci(g(R))])) }));
// McNemar con correzione di continuità, poi Holm
const erfc = (x) => { const t = 1 / (1 + 0.3275911 * x); return t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); };
const mc = (a, b, k) => { let p = 0, q = 0; rows1[a].r.forEach((x, i) => { const y = rows1[b].r[i]; if (x[k] && !y[k]) p++; if (!x[k] && y[k]) q++; }); const c = Math.max(0, Math.abs(p - q) - 1) ** 2 / Math.max(1, p + q); return { confronto: `${a} contro ${b}`, misura: k, solo_a: p, solo_b: q, p: erfc(Math.sqrt(c / 2)) }; };
const test = [['9.1', '9.0', 'ok'], ['9.1', '9.0', 'ok3'], ['9.1', 'V8', 'ok'], ['9.1', 'V8', 'ok3'], ['9.1', 'Distanza euclidea', 'ok'], ['9.1', 'Distanza euclidea', 'ok3'], ['9.1', 'Distanza a blocchi', 'ok'], ['9.1', 'Distanza a blocchi', 'ok3'], ['9.1 + sondaggi', '9.0 + sondaggi', 'ok'], ['9.1 + sondaggi', '9.0 + sondaggi', 'ok3']].map((x) => mc(...x)).sort((a, b) => a.p - b.p);
let mx = 0; test.forEach((t, i) => { mx = Math.max(mx, Math.min(1, t.p * (test.length - i))); t.p_holm = +mx.toFixed(4); t.p = +t.p.toFixed(5); });
const diff = (a, b, k, w) => ci((I) => mean1(rows1[a].r, I, k, w) - mean1(rows1[b].r, I, k, w));
const calib = (R) => { const b = {}; R.forEach((x) => { const k = Math.min(9, Math.floor(x.top * 10)); (b[k] ||= []).push(x); }); return Object.values(b).filter((v) => v.length > 20).map((v) => ({ n: v.length, detta: +(v.reduce((s, x) => s + x.top, 0) / v.length).toFixed(3), reale: +(v.reduce((s, x) => s + x.ok, 0) / v.length).toFixed(3) })); };
const stab = [[0, .6], [.6, .9], [.9, 1.01]].map(([lo, hi]) => { const v = rows1['9.1'].r.filter((x) => x.first >= lo && x.first < hi); return { da: lo, n: v.length, primo: +(v.reduce((s, x) => s + x.ok, 0) / v.length).toFixed(3) }; });
const perParty = Object.fromEntries(ids.map((id) => [id, Object.fromEntries(['9.0', '9.1', '9.1 + sondaggi'].map((k) => { const I = all.filter((i) => data[i].vote === id); return [k, +mean1(rows1[k].r, I, 'ok').toFixed(3)]; }))]));
const out = { n, quote: share, risultati, test, diff: { logloss_91_90: diff('9.1', '9.0', 'll'), logloss_sondaggi: diff('9.1 + sondaggi', '9.0 + sondaggi', 'll'), primo_91_90: diff('9.1', '9.0', 'ok') }, calibrazione: { '9.0': calib(rows1['9.0'].r), '9.1': calib(rows1['9.1'].r), '9.1 + sondaggi': calib(rows1['9.1 + sondaggi'].r) }, stabilita: stab, per_partito: perParty };
console.log(risultati.map((x) => `${x.nome}: ` + Object.entries(x).slice(1).map(([k, v]) => `${k} ${v[0].toFixed(3)} [${v[1].toFixed(3)};${v[2].toFixed(3)}]`).join(' ')).join('\n')); console.log(JSON.stringify({ test, diff: out.diff, c: out.calibrazione, stab, perParty }, null, 0));
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
