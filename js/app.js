import * as E from './engine.js';
import { Ensemble } from './ensemble.js';
import { QUESTIONS } from './questions.js';
import { PARTIES, PRIOR_CORR, SALIENCE, AXIS_INFO } from './parties.js';
import { IDEOLOGIE, PERSONAGGI, ESTERI, vicini } from './atlante.js';
import { mappa3d } from './mappa3d.js';
import { CONFIG } from './config.js';
import { $, esc, it, croce, foto } from './ui.js';

const KEY = 'politometro9', prior = E.priorPrecision(PRIOR_CORR), X = new Ensemble(PARTIES, PRIOR_CORR), byId = new Map(QUESTIONS.map((q) => [q.id, q]));
const LAB = ['Per niente d’accordo', 'Poco d’accordo', 'Né sì né no', 'Abbastanza d’accordo', 'Del tutto d’accordo'];
const fresh = () => ({ target: 28, log: [], focus: [], polls: false, party: null, code: null });
let S = fresh(), current = null, polls = null;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.log)) S = { ...S, ...o, log: o.log.filter((r) => byId.has(r[0])) }; } catch { /* archivio illeggibile: si riparte */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* navigazione privata */ } };
const answers = () => S.log.filter((r) => r[1]).map(([id, value]) => ({ item: byId.get(id), value }));
const view = (v) => { for (const s of ['home', 'test', 'esito']) $('#' + s).hidden = s !== v; document.body.dataset.view = v; scrollTo(0, 0); };

fetch('data/sondaggi.json').then((r) => r.json()).then((d) => { polls = d.media.voti; if (!$('#esito').hidden) results(); }).catch(() => {});

// ---------- test ----------
function ask() {
  if (S.log.length >= S.target || S.log.length >= QUESTIONS.length) return results();
  view('test');
  const post = E.estimate(answers(), prior);
  current = E.nextItem(QUESTIONS, S.log.map((r) => r[0]), post, prior, PARTIES);
  show();
}
function show() {
  const n = S.log.length + 1, h = $('#domanda');
  $('#passo').textContent = `Domanda ${n} di ${S.target}`; $('#tema').textContent = AXIS_INFO[current.axis].name;
  $('#barra').style.width = `${100 * (n - 1) / S.target}%`; h.textContent = current.text; $('#indietro').hidden = !S.log.length;
  h.focus({ preventScroll: true });
}
function answer(v) {
  if (!current || $('#test').hidden) return;
  S.log.push([current.id, v]); current = null; save(); ask();
}
$('#risposte').innerHTML = LAB.map((l, i) => `<button type="button" data-v="${i + 1}"><svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="3" width="34" height="34" rx="3"/><g>${croce(20, 20, 10)}</g></svg><span>${l}</span></button>`).join('');
$('#risposte').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) answer(+b.dataset.v); });
$('#nonso').onclick = () => answer(0);
$('#indietro').onclick = () => { const r = S.log.pop(); save(); if (r) { view('test'); current = byId.get(r[0]); show(); } };
addEventListener('keydown', (e) => { if (!$('#test').hidden && !e.metaKey && !e.ctrlKey && !e.altKey) { if (/^[1-5]$/.test(e.key)) answer(+e.key); else if (e.key === '0') answer(0); } });
document.querySelectorAll('[data-inizia]').forEach((b) => (b.onclick = () => { S = { ...fresh(), target: +b.dataset.inizia }; save(); ask(); }));
$('#riprendi').onclick = ask;
$('#riprendi').hidden = !S.log.length;
if (S.log.length) $('#riprendi').textContent = S.log.length >= S.target ? 'Rivedi il tuo risultato' : `Riprendi dalla domanda ${S.log.length + 1}`;

// ---------- risultato ----------
const pName = (id) => PARTIES.find((p) => p.id === id).name;
const low = (s) => s[0].toLowerCase() + s.slice(1);
const COAL = { csx: 'Centrosinistra', cdx: 'Centrodestra', fn: 'Futuro Nazionale', centro: 'Centro autonomo' };
function compute() {
  const ans = answers(), focus = S.focus;
  const w = S.polls && polls ? Object.fromEntries(PARTIES.map((p) => [p.id, polls[p.id] || 0.8])) : null;
  const post = X.run(ans, { weights: w, focus });
  return { ans, post, focus, w, axes: E.axisResults(post), rank: post.rank };
}
function results() {
  view('esito');
  const R = compute(), [a, b, c] = R.rank, thin = R.ans.length < 10, clear = a.prob > 1.2 * b.prob && a.first >= .8;
  $('#titolo').textContent = thin ? 'Servono più risposte' : a.prob > .35 && a.prob > 2 * b.prob ? `Il più vicino a te è ${pName(a.id)}` : clear ? `${pName(a.id)}, ma non da solo` : `Sei tra ${pName(a.id)} e ${pName(b.id)}`;
  const strong = R.axes.map((x, i) => ({ ...x, i })).filter((x) => Math.sign(x.lo) === Math.sign(x.hi)).sort((x, y) => Math.abs(y.value) - Math.abs(x.value)).slice(0, 2);
  $('#sintesi').textContent = thin ? `Hai dato ${R.ans.length} risposte utili. Ne bastano 10 per una prima stima.` :
    (strong.length ? `Hai le idee più nette su: ${strong.map((x) => `${AXIS_INFO[x.i].name} (${low(AXIS_INFO[x.i][x.value < 0 ? 'neg' : 'pos'])})`).join(' e ')}. ` : 'Su nessun tema la stima supera il margine: sei vicino al centro o hai idee miste. ') + (clear || (a.prob > .35 && a.prob > 2 * b.prob) ? `Subito dopo: ${pName(b.id)} e ${pName(c.id)}.` : `Subito dopo: ${pName(c.id)}.`);
  const coh = E.coherence(R.ans, R.post), warn = [];
  if (coh > 1.9) warn.push('Alcune risposte vanno in direzioni opposte fra loro: prendi il risultato con più cautela.');
  if (Math.abs(R.post.mean[E.K]) > .9) warn.push(`Tendi a ${R.post.mean[E.K] > 0 ? 'dire di sì' : 'dire di no'} più della media: ne abbiamo tenuto conto.`);
  $('#avvisi').innerHTML = warn.map((w) => `<p>${w}</p>`).join('');
  const max = R.rank[0].prob;
  $('#partiti').innerHTML = R.rank.map(({ id, prob }) => { const p = PARTIES.find((x) => x.id === id), v = Math.round(prob * 100); return `<button type="button" data-p="${esc(id)}" aria-pressed="${S.party === id}"><b>${esc(p.name)}</b><i><u style="width:${Math.max(1, 100 * prob / max)}%;background:${p.color}"></u></i><em>${v || '<1'}</em></button>`; }).join('');
  $('#aree').textContent = 'Per area: ' + Object.entries(COAL).map(([k, n]) => [n, R.rank.filter((r) => PARTIES.find((p) => p.id === r.id).coal === k).reduce((s, r) => s + r.prob, 0)]).sort((x, y) => y[1] - x[1]).map(([n, v]) => `${n} ${Math.round(v * 100)}`).join(', ') + '.';
  $('#consondaggi').checked = S.polls; $('#consondaggi').disabled = !polls;
  $('#temi').innerHTML = AXIS_INFO.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${S.focus.includes(i)}">${x.name}</button>`).join('');
  const sel = PARTIES.find((p) => p.id === (S.party || a.id));
  $('#scelta').innerHTML = PARTIES.map((p) => `<option value="${esc(p.id)}"${p === sel ? ' selected' : ''}>${esc(p.name)}</option>`).join('');
  $('#assi').innerHTML = R.axes.map((x, i) => {
    const X = (v) => (v + 100) / 2, P = X(E.toScale(E.PARTY_SHRINK * sel.pos[i])), info = AXIS_INFO[i], pole = info[x.value < 0 ? 'neg' : 'pos'], side = Math.sign(x.lo) === Math.sign(x.hi) ? pole : Math.abs(R.post.mean[i]) > .7 * x.sd ? `Tende a: ${low(pole)}` : 'Al centro o incerto';
    return `<li><h3>${info.name} <span>${side}</span></h3><div class="asse" role="img" aria-label="${info.name}: ${Math.round(x.value)} su una scala da -100 (${info.neg}) a +100 (${info.pos}), margine da ${Math.round(x.lo)} a ${Math.round(x.hi)}"><s style="left:${X(x.lo)}%;width:${X(x.hi) - X(x.lo)}%"></s><b style="left:${P}%;background:${sel.color}" title="${esc(sel.name)}"></b><svg style="left:${X(x.value)}%" viewBox="0 0 24 24">${croce(12, 12, 7, 'var(--matita)', 4)}</svg></div><p><span>${info.neg}</span><span>${info.pos}</span></p></li>`;
  }).join('');
  map(R); why(R, sel); similar(R); how(R, sel);
  const left = QUESTIONS.length - S.log.length;
  $('#altre').hidden = left <= 0; $('#altre').textContent = `Rispondi ad altre ${Math.min(12, left)} domande`;
  $('#dona').hidden = !CONFIG.raccolta || thin;
}
function map(R) {
  const soc = (v) => (v[1] + v[2] + v[3]) / 3, W = 640, H = 460, X = (t) => 40 + (E.toScale(t) + 100) / 200 * (W - 80), Y = (t) => H - 34 - (E.toScale(t) + 100) / 200 * (H - 68);
  const ux = X(R.post.mean[0]), uy = Y(soc(R.post.mean)), C = R.post.cov, sy = Math.sqrt([1, 2, 3].reduce((s, i) => s + [1, 2, 3].reduce((z, j) => z + C[i][j], 0), 0)) / 3, sx = Math.sqrt(C[0][0]);
  const pts = PARTIES.map((p) => ({ p, x: X(E.PARTY_SHRINK * p.pos[0]), y: Y(E.PARTY_SHRINK * soc(p.pos)) })).sort((m, n) => m.y - n.y);
  const used = [];
  const lab = pts.map((q) => { // etichetta a destra o a sinistra, spostata finché non si sovrappone
    const w = q.p.id.length * 9 + 6; let best = null;
    for (const dy of [0, -14, 14, -26, 26]) for (const s of [1, -1]) { const x = s > 0 ? q.x + 11 : q.x - 11 - w, y = q.y + dy; if (!best && !used.some((u) => x < u.x + u.w && u.x < x + w && Math.abs(u.y - y) < 14) && !pts.some((o) => o !== q && o.x > x - 7 && o.x < x + w + 4 && Math.abs(o.y - y) < 11)) best = { x, y, w }; }
    best ||= { x: q.x + 11, y: q.y, w }; used.push(best); return best;
  });
  $('#mappa').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mappa: economia in orizzontale, società in verticale. La croce sei tu."><path d="M${W / 2} 24V${H - 24}M30 ${H / 2}H${W - 30}" stroke="var(--linea)" /><g class="et"><text x="${W / 2}" y="16" text-anchor="middle">Ordine e tradizione</text><text x="${W / 2}" y="${H - 6}" text-anchor="middle">Libertà e apertura</text><text x="30" y="${H / 2 - 8}">Più Stato</text><text x="${W - 30}" y="${H / 2 - 8}" text-anchor="end">Più mercato</text></g><ellipse cx="${ux}" cy="${uy}" rx="${Math.abs(X(R.post.mean[0] + 1.28 * sx) - ux)}" ry="${Math.abs(Y(soc(R.post.mean) + 1.28 * sy) - uy)}" fill="var(--matita)" opacity=".13"/>${pts.map((q, i) => `<circle cx="${q.x}" cy="${q.y}" r="7" fill="${q.p.color}" stroke="var(--carta)" stroke-width="2"><title>${esc(q.p.name)}</title></circle><text x="${lab[i].x}" y="${lab[i].y + 5}">${esc(q.p.id)}</text>`).join('')}${croce(ux, uy, 12, 'var(--matita)', 6)}</svg>`;
}
function why(R, p) {
  const th = Float64Array.from([...p.pos.map((v) => v * .8), 0]);
  const L = R.ans.map((r) => { const e = E.responseProbs(r.item, th).reduce((s, x, k) => s + x * (k + 1), 0); return { r, e, d: Math.abs(e - r.value), s: Math.min(Math.abs(e - 3), Math.abs(r.value - 3)) * (Math.sign(e - 3) === Math.sign(r.value - 3) ? 1 : -1) }; });
  const li = (x) => `<li>${esc(x.r.item.text)}<small>Tu: ${LAB[x.r.value - 1].toLowerCase()}</small></li>`;
  const yes = L.filter((x) => x.s > .4).sort((m, n) => n.s - m.s).slice(0, 4), no = L.filter((x) => x.s < 0 && x.d > 1.3).sort((m, n) => n.d - m.d).slice(0, 4);
  $('#perche-t').textContent = `Tu e ${p.name}`;
  $('#perche').innerHTML = `<div><h3>Dove andate d’accordo</h3><ul>${yes.map(li).join('') || '<li>Nessun accordo netto nelle domande che hai visto.</li>'}</ul></div><div><h3>Dove siete lontani</h3><ul>${no.map(li).join('') || '<li>Nessun disaccordo netto nelle domande che hai visto.</li>'}</ul></div>`;
  $('#nota-p').textContent = p.note ? `${p.name}: ${p.note}` : p.fonte === 'redazione' ? `${p.name} non è nell’indagine CHES 2024: la posizione è una nostra codifica, con un margine più largo.` : '';
}
/** Il calcolo in chiaro: stabilità, peso dei temi, risposte decisive. */
function how(R, p) {
  const a = R.rank.reduce((m, x) => (x.first > m.first ? x : m)), n = Math.round(a.first * 60), rel = X.reliability(R.post), sal = SALIENCE[p.id];
  $('#stabile').textContent = `Abbiamo rifatto il calcolo con 60 versioni del modello, cambiando i pesi che non conosciamo con certezza. ${n === 60 ? `In tutte e 60 al primo posto c’è ${pName(a.id)}.` : `In ${n} su 60 al primo posto c’è ${pName(a.id)}.`} Questo dice quanto è solido il calcolo, non per chi voterai.`;
  $('#pesi').innerHTML = `<thead><tr><th>Tema</th><th>Risposte</th><th>Incertezza tolta</th><th>Peso per ${esc(p.id)}</th></tr></thead><tbody>${AXIS_INFO.map((x, i) => `<tr><td>${x.name}</td><td>${R.ans.filter((r) => r.item.axis === i).length}</td><td>${Math.round(rel[i] * 100)}%</td><td>${sal && sal[i] != null ? it(sal[i]) : '–'}</td></tr>`).join('')}</tbody>`;
  const box = $('#decisive'), fill = () => {
    if (!box.open || R.ans.length < 2) return;
    $('#decisive-t').textContent = `Quanto cambiano i punti di ${p.name} se togliamo una sola risposta.`;
    $('#decisive ul').innerHTML = X.influence(R.ans, p.id, { weights: R.w, focus: R.focus }).slice(0, 6).map((x) => `<li>${esc(x.item.text)}<small>Tu: ${LAB[x.value - 1].toLowerCase()}. ${Math.abs(x.delta) < .0005 ? 'Nessun effetto' : `${x.delta > 0 ? 'Aggiunge' : 'Toglie'} ${it(Math.abs(x.delta) * 100)} punti`}</small></li>`).join('');
  };
  box.ontoggle = fill; fill();
}
let tre = null;
function similar(R) {
  for (const [t, L] of [['ideologia', IDEOLOGIE], ['personaggio', PERSONAGGI], ['estero', ESTERI]]) {
    const v = vicini(R.post.mean, L, R.focus), far = v.at(-1), li = ({ x, v: n }) => `<li${t === 'personaggio' ? ' class="con"' : ''}>${foto(x, 64)}<b>${esc(x.name)}${t === 'estero' ? ` <span>${esc(x.gruppo)}</span>` : ''}</b><em>${n}</em>${t === 'estero' ? '' : `<small>${esc(x.info)}</small>`}</li>`;
    $('#v-' + t).innerHTML = v.slice(0, 5).map(li).join('') + `<li class="opposto"><b><span>Il più lontano:</span> ${esc(far.x.name)}${t === 'estero' ? ` <span>${esc(far.x.gruppo)}</span>` : ''}</b><em>${far.v}</em></li>`;
  }
  if (tre) tre.utente(R.post); else tre = mappa3d($('#tre-d'), R.post);
}
$('#partiti').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { S.party = b.dataset.p; save(); results2(); } });
const results2 = () => { const y = scrollY; results(); scrollTo(0, y); };
$('#scelta').onchange = (e) => { S.party = e.target.value; save(); results2(); };
$('#consondaggi').onchange = (e) => { S.polls = e.target.checked; save(); results2(); };
$('#temi').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; S.focus = S.focus.includes(i) ? S.focus.filter((x) => x !== i) : [...S.focus, i].slice(-3); save(); results2(); });
$('#altre').onclick = () => { S.target = Math.min(QUESTIONS.length, S.log.length + 12); save(); ask(); };
$('#cancella').onclick = () => { S = fresh(); try { localStorage.removeItem(KEY); } catch { /* niente da cancellare */ } $('#riprendi').hidden = true; view('home'); };

// ---------- immagine da condividere ----------
$('#immagine').onclick = async () => {
  const R = compute(), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily;
  g.fillStyle = '#f4bfc8'; g.fillRect(0, 0, W, H); g.fillStyle = '#fffaf8'; g.fillRect(60, 60, W - 120, H - 120);
  g.fillStyle = '#1b1947'; g.font = `800 60px ${F}`; g.fillText('Il mio Politometro', 110, 165);
  R.axes.forEach((x, i) => {
    const y = 262 + i * 84, X = (v) => 110 + (v + 100) / 200 * 860;
    g.fillStyle = '#1b1947'; g.font = `600 27px ${F}`; g.fillText(AXIS_INFO[i].name, 110, y - 14); g.font = `400 23px ${F}`; g.textAlign = 'right'; g.fillText(x.lo * x.hi > 0 ? AXIS_INFO[i][x.value < 0 ? 'neg' : 'pos'] : Math.abs(R.post.mean[i]) > .7 * x.sd ? `tende a: ${low(AXIS_INFO[i][x.value < 0 ? 'neg' : 'pos'])}` : 'al centro o incerto', 970, y - 14); g.textAlign = 'left';
    g.fillStyle = '#e9dfe3'; g.fillRect(110, y + 4, 860, 6); g.fillStyle = '#b9b3e6'; g.fillRect(X(x.lo), y + 1, X(x.hi) - X(x.lo), 12);
    g.strokeStyle = '#3d35a8'; g.lineWidth = 8; g.lineCap = 'round'; const m = X(x.value); g.beginPath(); g.moveTo(m - 13, y - 6); g.lineTo(m + 13, y + 20); g.moveTo(m + 13, y - 6); g.lineTo(m - 13, y + 20); g.stroke();
  });
  g.fillStyle = '#1b1947'; g.font = `700 32px ${F}`; g.fillText('I più vicini', 110, 985);
  R.rank.slice(0, 3).forEach((r, i) => { const p = PARTIES.find((x) => x.id === r.id), y = 1035 + i * 62; g.fillStyle = p.color; g.fillRect(110, y - 28, 14, 38); g.fillStyle = '#1b1947'; g.font = `500 34px ${F}`; g.fillText(p.name, 145, y); g.textAlign = 'right'; g.fillText(String(Math.round(r.prob * 100)), 970, y); g.textAlign = 'left'; });
  g.font = `400 23px ${F}`; g.fillText('Punti di affinità su 100. Non è una previsione di voto.', 110, 1245);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png')), file = new File([blob], 'politometro.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// ---------- contributo volontario ----------
export const rpc = async (fn, body) => { const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CONFIG.supabaseKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(r.status); return r.status === 204 ? null : r.json(); };
$('#dona form').onsubmit = async (e) => {
  e.preventDefault(); const f = new FormData(e.target), out = $('#dona output'), btn = $('#dona form button'); if (!f.get('ok')) return;
  const code = S.code || [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  btn.disabled = true;
  try {
    if (S.code) await rpc('elimina_risposte', { p_codice: S.code });
    await rpc('salva_risposte', { p_codice: code, p_versione: CONFIG.versione, p_consenso: CONFIG.consenso, p_risposte: Object.fromEntries(S.log.filter((r) => r[1])), p_voto: f.get('voto') || null, p_eta: f.get('eta') || null });
    S.code = code; save(); out.textContent = `Grazie. Per cancellarle in futuro usa questo codice: ${code}`;
  } catch { out.textContent = 'Invio non riuscito. Le tue risposte sono rimaste solo su questo dispositivo.'; }
  btn.disabled = false;
};
// ---------- illustrazione della home ----------
{
  const D = [22, 34, 61, 43, 24, 30, 70, 38];
  $('#scheda').innerHTML = AXIS_INFO.map((x, i) => { const y = 92 + i * 47, X = 34 + D[i] / 100 * 352; return `<text x="34" y="${y - 10}">${x.name}</text><path d="M34 ${y + 6}H386" stroke="#d9a3ad" stroke-width="3"/><path d="M${X - 34} ${y + 6}H${X + 34}" stroke="#a9a1e0" stroke-width="9" stroke-linecap="round"/>${croce(X, y + 6, 9, '#3d35a8', 5)}`; }).join('');
}
