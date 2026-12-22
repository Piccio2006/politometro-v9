import { $, esc, it, giorno } from './ui.js';
import { PARTIES } from './parties.js';
import { CONFIG } from './config.js';
import { HOUSES, COALITIONS, simulate } from './seats.js';
const P = Object.fromEntries(PARTIES.map((p) => [p.id, p])), name = (i) => P[i]?.name || i;
const CN = { csx: ['Centrosinistra', '#c8102e'], cdx: ['Centrodestra', '#1f4fa3'], fn: ['Futuro Nazionale', '#3a3f47'], az: ['Azione', '#0b7285'] };
const REG = { 'Aosta Valley': 'Valle d’Aosta', Piedmont: 'Piemonte', Lombardy: 'Lombardia', Tuscany: 'Toscana', Latium: 'Lazio', Lazio: 'Lazio', Apulia: 'Puglia', Sardinia: 'Sardegna', Sicily: 'Sicilia', 'Trentino-Alto Adige/Südtirol': 'Trentino-Alto Adige' };
// se un sondaggio pubblica solo numeri interi, non aggiungiamo decimali finti
const dec = (vals) => (vals.every((v) => v == null || Number.isInteger(v)) ? 0 : 1);
const bar = (l, v, max, col, extra = '', d = 1) => `<div><b>${esc(l)}</b><i><u style="width:${100 * v / max}%;background:${col}"></u></i><em>${it(v, d)}</em><small>${extra}</small></div>`;
const table = (el, head, rows) => ($(el).innerHTML = `<thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => (c && c.html ? c.html : `<td>${esc(c ?? '–')}</td>`)).join('')}</tr>`).join('')}</tbody>`);
const n1 = (x, d = 1) => (x == null ? '–' : it(x, d));
const mostly = (a) => `${esc(a.istituto)}, ${giorno(a.data, { day: 'numeric', month: 'long', year: 'numeric' })}`;

function silence() { if (!CONFIG.dataVoto) return false; const d = (new Date(CONFIG.dataVoto + 'T23:00') - Date.now()) / 864e5; return d > 0 && d < 16; }
function draw(D) {
  const V = D.media.voti, order = Object.keys(V).sort((a, b) => V[b] - V[a]), sum = (l) => l.reduce((s, p) => s + (V[p] || 0), 0), cs = sum(COALITIONS.separati.csx), cd = sum(COALITIONS.separati.cdx), r1 = (x) => Math.round(x * 10) / 10, gap = Math.abs(r1(cs) - r1(cd));
  $('#titolo').textContent = gap < 3 ? `Testa a testa: ${gap < .1 ? 'coalizioni in parità' : `${cs > cd ? 'centrosinistra' : 'centrodestra'} avanti di ${it(gap)}`}` : `${cs > cd ? 'Il centrosinistra' : 'Il centrodestra'} è avanti di ${it(gap)} punti`;
  $('#sotto').textContent = `Centrosinistra ${it(cs)}%, centrodestra ${it(cd)}%, Futuro Nazionale ${it(V.FN || 0)}%. Media di ${D.media.sondaggi} sondaggi di ${D.media.istituti} istituti, aggiornata al ${giorno(D.aggiornato, { day: 'numeric', month: 'long', year: 'numeric' })}. ${gap < 3 ? 'La differenza è dentro il margine di errore. ' : ''}A destra, la variazione in un mese.`;
  $('#media').innerHTML = order.map((p) => { const d = V[p] - (D.media.un_mese_fa[p] ?? V[p]); return bar(name(p), V[p], V[order[0]], P[p].color, Math.abs(d) < .05 ? '=' : (d > 0 ? '+' : '−') + it(Math.abs(d))); }).join('');
  // seggi
  let sc = 'separati', ho = 'camera';
  const seats = () => {
    for (const [id, v] of [['#scenario', sc], ['#camera', ho]]) document.querySelectorAll(id + ' button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === v));
    const H = HOUSES[ho], r = simulate(V, COALITIONS[sc], H), cols = Object.keys(r.seats), tot = cols.reduce((s, c) => s + r.seats[c].med, 0), pct = (x) => (x < .01 ? '<1%' : Math.round(x * 100) + '%');
    $('#barra').innerHTML = ['csx', 'az', 'fn', 'cdx'].filter((c) => r.seats[c]?.med).map((c) => `<div style="flex:${r.seats[c].med} 0 0;background:${CN[c][1]}" title="${CN[c][0]}: ${r.seats[c].med}">${r.seats[c].med > tot * (innerWidth < 560 ? .07 : .05) ? r.seats[c].med : ''}</div>`).join('');
    $('#legenda').textContent = cols.map((c) => `${CN[c][0]}${c === 'cdx' && sc === 'fn_cdx' ? ' con Futuro Nazionale' : ''}: ${r.seats[c].med} (da ${r.seats[c].lo} a ${r.seats[c].hi})`).join('. ') + `. Per la maggioranza ne servono ${H.majority}.`;
    $('#numeri').innerHTML = [['Premio al centrosinistra', r.bonus.csx], ['Premio al centrodestra', r.bonus.cdx], ['Nessun premio', r.bonus.nessuno]].map(([l, v]) => `<div><b>${pct(v)}</b>${l}</div>`).join('');
    $('#nota-seggi').textContent = `Se si votasse oggi, su 4.000 simulazioni che fanno variare i voti entro l’errore tipico dei sondaggi (ipotesi: circa 2 punti per un partito al 15%). Valore centrale e intervallo in cui cade 8 volte su 10. Restano fuori gli eletti all’estero${ho === 'senato' ? '; il Senato vero si calcola regione per regione, qui è semplificato' : ''}.`;
  };
  for (const [id, f] of [['#scenario', (v) => (sc = v)], ['#camera', (v) => (ho = v)]]) $(id).onclick = (e) => { const b = e.target.closest('button'); if (b) { f(b.dataset.v); seats(); } };
  seats();
  // andamento
  const T = D.andamento;
  $('#andamento').innerHTML = order.map((p) => `<div data-p="${esc(p)}"><h3>${esc(name(p))}</h3><svg viewBox="0 0 240 110" role="img"></svg><p></p></div>`).join('');
  document.querySelectorAll('#andamento>div').forEach((el) => {
    const p = el.dataset.p, pts = T.map((t, i) => [i, t.voti[p], t.data]).filter((x) => x[1] != null), ys = pts.map((x) => x[1]), mid = (Math.min(...ys) + Math.max(...ys)) / 2, lo = Math.max(0, mid - 5), X = (i) => 4 + i / (T.length - 1) * 226, Y = (v) => 104 - (v - lo) / 10 * 98, last = pts[pts.length - 1], svg = $('svg', el), out = $('p', el), base = `${it(pts[0][1])} → ${it(last[1])}${pts[0][0] > 0 ? `, dal ${giorno(pts[0][2])}` : ''}`;
    out.textContent = base; svg.setAttribute('aria-label', `${name(p)}: da ${it(pts[0][1])} a ${it(last[1])} per cento`);
    svg.innerHTML = `<path d="M0 104H236" stroke="var(--soft)" stroke-opacity=".5"/><path d="M${pts.map((q) => `${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join('L')}" fill="none" stroke="light-dark(${P[p].color},#fff)" style="stroke:light-dark(${P[p].color},#f6eef3)" stroke-width="2.5" stroke-linejoin="round"/><circle r="5" cx="${X(last[0])}" cy="${Y(last[1])}" style="fill:light-dark(${P[p].color},#f6eef3)"/>`;
    const dot = $('circle', svg), put = (q) => { dot.setAttribute('cx', X(q[0])); dot.setAttribute('cy', Y(q[1])); };
    svg.onpointermove = (e) => { const b = svg.getBoundingClientRect(), i = (e.clientX - b.left) / b.width * 240, q = pts.reduce((m, x) => (Math.abs(X(x[0]) - i) < Math.abs(X(m[0]) - i) ? x : m)); put(q); out.textContent = `${giorno(q[2], { day: 'numeric', month: 'short', year: 'numeric' })}: ${it(q[1])}%`; };
    svg.onpointerleave = () => { put(last); out.textContent = base; };
  });
  // leader, governo
  if (D.leader.length) { const L = D.leader[0], e = Object.entries(L.valori).sort((a, b) => b[1] - a[1]); $('#leader').innerHTML = e.map(([k, v]) => bar(k, v, 60, 'var(--matita)', '', dec(Object.values(L.valori)))).join(''); $('#leader-n').textContent = `Giudizi positivi. ${L.istituto}, ${giorno(L.data)}, ${L.campione ?? 'n.d.'} intervistati.`; }
  const G = D.governo.slice(0, 5), m = (k) => G.reduce((s, x) => s + x.valori[k], 0) / G.length;
  if (G.length) { $('#governo').innerHTML = bar('Giudizio positivo', m('Approve'), 100, 'var(--matita)') + bar('Giudizio negativo', m('Disapprove'), 100, 'var(--soft)'); $('#governo-n').textContent = `Media degli ultimi ${G.length} sondaggi: ${G.map((x) => x.istituto).filter((x, i, a) => a.indexOf(x) === i).join(', ')}.`; }
  table('#duelli', ['Chi vorresti a Palazzo Chigi?', 'Meloni', 'Sfidante', 'Sondaggio'], D.duelli.map((x) => [`Meloni o ${x.sfidante}`, n1(x.valori.Meloni), n1(x.valori[x.sfidante]), `${x.istituto}, ${giorno(x.data, { month: 'short', year: 'numeric' })}`]));
  const ap = ['FdI', 'PD', 'M5S', 'Lega', 'FI', 'AVS', 'A', 'FN'];
  table('#eta', ['Età', ...ap], D.eta.map((a) => [a.eta, ...ap.map((p) => { const v = a.valori[p]; return { html: `<td${v ? ` style="background:color-mix(in oklab,var(--matita) ${Math.round(v * 1.3)}%,transparent)"` : ''}>${v == null ? '–' : it(v, 0)}</td>` }; })]));
  $('#eta-n').textContent = D.eta.length ? `Fonte: ${[...new Set(D.eta.map((a) => `${a.istituto}, ${giorno(a.data, { month: 'long', year: 'numeric' })}`))].join('; ')}. Ogni fascia conta poche centinaia di persone: guarda le differenze grandi. Il trattino indica un dato non pubblicato da solo.` : '';
  const rd = dec(D.regioni.flatMap((r) => [r.valori.CSX, r.valori.CDX, r.valori.FN])); table('#regioni', ['Regione', 'Centrosin.', 'Centrodes.', 'FN', 'Avanti'], D.regioni.map((r) => { const d = r.valori.CSX - r.valori.CDX; return [REG[r.nome] || r.nome, n1(r.valori.CSX, rd), n1(r.valori.CDX, rd), n1(r.valori.FN, rd), d === 0 ? 'Pari' : `${d > 0 ? 'Csx' : 'Cdx'} +${it(Math.abs(d), 0)}`]; }));
  if (D.regioni[0]) $('#regioni-n').textContent = mostly(D.regioni[0]) + '. Campioni regionali piccoli, dati indicativi.';
  table('#primarie', ['Sondaggio', 'Schlein', 'Conte', 'Altri nomi'], D.primarie.map((x) => [`${x.istituto}, ${giorno(x.data, { day: 'numeric', month: 'short' })}`, n1(x.valori.Schlein), n1(x.valori.Conte), Object.entries(x.valori).filter(([k]) => k !== 'Schlein' && k !== 'Conte').sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${it(v)}`).join('; ') || '–']));
  const tp = ['FdI', 'PD', 'M5S', 'Lega', 'FI', 'FN']; table('#tifo', ['Squadra', ...tp, 'Astenuti'], D.tifo.map((t) => [t.nome, ...tp.map((p) => (t.valori[p] == null ? null : it(t.valori[p], 0))), it(t.valori.Abstention, 0)]));
  if (D.tifo[0]) $('#tifo-n').textContent = mostly(D.tifo[0]) + '. Percentuali su tutti gli intervistati, astenuti compresi. Prendilo come curiosità.';
  table('#ultimi', ['Istituto e data', 'Interviste', ...order], D.ultimi.slice(0, 20).map((u) => { const t = `${esc(u.istituto)}, ${giorno(u.data, { day: 'numeric', month: 'short' })}`; return [{ html: `<td>${/^https?:\/\//.test(u.link || '') ? `<a href="${esc(u.link)}" rel="noopener noreferrer">${t}</a>` : t}</td>` }, u.campione?.toLocaleString('it-IT'), ...order.map((p) => n1(u.voti[p]))]; }));
  $('#fonte').innerHTML = `I dati vengono dalle tabelle di Wikipedia in inglese (${D.fonte.pagine.map((x, i) => `<a href="${esc(x.url)}">pagina ${i + 1}</a>`).join(', ')}), licenza <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it">CC BY-SA 4.0</a>. Media, correzioni e seggi sono calcoli nostri; il file rielaborato ha la stessa licenza ed è <a href="data/sondaggi.json">scaricabile</a>.`;
  const old = (Date.now() - new Date(D.aggiornato)) / 864e5; if (old > 7) $('#sotto').textContent += ' Attenzione: i dati non si aggiornano da più di una settimana.';
  $('#resto').hidden = false;
}
if (silence()) { $('#titolo').textContent = 'Sondaggi sospesi'; $('#sotto').textContent = 'Nei 15 giorni prima del voto la legge vieta di diffondere sondaggi. Questa pagina torna dopo le elezioni.'; }
else fetch('data/sondaggi.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).then(draw).catch((e) => { console.error(e); $('#titolo').textContent = 'Sondaggi non disponibili'; $('#sotto').textContent = 'I dati non si sono caricati. Riprova tra poco.'; });
