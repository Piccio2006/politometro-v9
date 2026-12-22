/** Simulazione: elettori finti generati dal modello stesso. Misura la meccanica, NON la verità sugli italiani. */
import * as E from '../js/engine.js';
import { QUESTIONS as Q } from '../js/questions.js';
import { PARTIES as P, PRIOR_CORR } from '../js/parties.js';
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const prior = E.priorPrecision(PRIOR_CORR), N = +process.argv[2] || 300;
const draw = (q, th) => { let u = rnd(); const p = E.responseProbs(q, th); for (let k = 0; k < 5; k++) if ((u -= p[k]) < 0) return k + 1; return 5; };
const corr = (x, y) => { const n = x.length, a = x.reduce((s, v) => s + v) / n, b = y.reduce((s, v) => s + v) / n; let xy = 0, xx = 0, yy = 0; for (let i = 0; i < n; i++) { xy += (x[i] - a) * (y[i] - b); xx += (x[i] - a) ** 2; yy += (y[i] - b) ** 2; } return xy / Math.sqrt(xx * yy); };
const people = Array.from({ length: N }, () => { const p = P[Math.floor(rnd() * P.length)]; return { p: p.id, th: Float64Array.from([...p.pos.map((m, i) => E.PARTY_SHRINK * m + gauss() * Math.hypot(E.WITHIN_SD, p.sd[i])), gauss() * E.ACQ_SD]) }; });
for (const [mode, n] of [['casuale', 16], ['adattivo', 16], ['casuale', 32], ['adattivo', 32], ['tutte', 64]]) {
  const T = E.AXES.map(() => []), H = E.AXES.map(() => []); let cov = 0, top1 = 0, top3 = 0, conf = 0;
  for (const h of people) {
    const asked = [], ans = []; const mix = [...Q].sort(() => rnd() - 0.5);
    for (let i = 0; i < n; i++) { const q = mode === 'adattivo' ? E.nextItem(Q, asked, E.estimate(ans, prior), prior, P, rnd) : mix[i]; asked.push(q.id); ans.push({ item: q, value: draw(q, h.th) }); }
    const e = E.estimate(ans, prior), r = E.partyProbabilities(e, prior, P);
    for (let i = 0; i < E.K; i++) { T[i].push(h.th[i]); H[i].push(e.mean[i]); if (Math.abs(e.mean[i] - h.th[i]) < 1.2816 * Math.sqrt(e.cov[i][i])) cov++; }
    if (r[0].id === h.p) top1++; if (r.slice(0, 3).some((x) => x.id === h.p)) top3++; conf += r[0].prob;
  }
  const rs = T.map((t, i) => corr(t, H[i]));
  console.log(`${mode} ${n}: r media ${(rs.reduce((a, b) => a + b) / 8).toFixed(3)} (min ${Math.min(...rs).toFixed(2)}), copertura 80% = ${(100 * cov / N / 8).toFixed(1)}%, partito 1° ${(100 * top1 / N).toFixed(1)}% (fiducia media ${(100 * conf / N).toFixed(1)}%), nei primi 3 ${(100 * top3 / N).toFixed(1)}%`);
}
