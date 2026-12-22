import * as E from './engine.js';
import { Ensemble } from './ensemble.js';
import { QUESTIONS } from './questions.js';
import { PARTIES, PRIOR_CORR, AXIS_INFO } from './parties.js';
import { IDEOLOGIE, PERSONAGGI, ESTERI, ATLANTE } from './atlante.js';
import { mappa3d } from './mappa3d.js';
import { $, esc, foto } from './ui.js';
import { RITRATTI } from './ritratti.js';

const byId = new Map(QUESTIONS.map((q) => [q.id, q]));
let post = null;
try { // le risposte restano sul dispositivo: qui le rileggiamo soltanto
  const log = JSON.parse(localStorage.getItem('politometro9'))?.log?.filter((r) => r[1] && byId.has(r[0])) || [];
  if (log.length >= 10) post = new Ensemble(PARTIES, PRIOR_CORR).run(log.map(([id, value]) => ({ item: byId.get(id), value })));
} catch { /* nessun test salvato */ }
$('#conta').textContent = `${IDEOLOGIE.length} ideologie, ${PERSONAGGI.length} personaggi e ${ESTERI.length} partiti esteri sugli stessi otto temi del test.`;
$('#tuo').innerHTML = post ? 'La croce sei tu, secondo le risposte salvate su questo dispositivo.' : '<a href="./">Fai il test</a> e nella mappa ci sarai anche tu.';
const tre = mappa3d($('#tre-d'), post);

const TIPI = { ideologia: ['Ideologie', 'Le abbiamo collocate noi: sono tipi ideali, non misure. I regimi sono qui per capirli e non compaiono mai fra i risultati del test.'], personaggio: ['Personaggi', 'Li abbiamo collocati noi, per gioco. Chi è vissuto secoli fa non ha una posizione su Europa o clima. I dittatori non compaiono mai fra i risultati del test.'], estero: ['Partiti esteri', 'I partiti europei vengono dai politologi dell’indagine CHES 2024. Stati Uniti e Cina li abbiamo collocati noi.'] };
let tipo = 'ideologia';
$('#tipi').innerHTML = Object.entries(TIPI).map(([k, [n]]) => `<button type="button" data-t="${k}" aria-pressed="${k === tipo}">${n}</button>`).join('');
const piano = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
function elenco() {
  const q = piano($('#cerca').value.trim()), L = ATLANTE.filter((x) => (q ? piano(`${x.name} ${x.gruppo} ${x.info}`).includes(q) : x.tipo === tipo)), G = new Map();
  for (const x of L) { const k = q ? TIPI[x.tipo][0] : x.gruppo; G.has(k) ? G.get(k).push(x) : G.set(k, [x]); }
  $('#nota').textContent = q ? (L.length === 1 ? 'Una voce trovata.' : L.length ? `${L.length} voci trovate.` : 'Nessuna voce. Prova con un’altra parola.') : TIPI[tipo][1];
  $('#elenco').innerHTML = [...G].map(([k, v]) => `<section class="gruppo"><h3>${esc(k)}</h3>${v.map((x) => `<details data-i="${ATLANTE.indexOf(x)}"><summary><span>${foto(x, 40)}${esc(x.name)}</span></summary></details>`).join('')}</section>`).join('');
}
$('#elenco').addEventListener('toggle', (e) => {
  const d = e.target; if (!d.open || d.children.length > 1) return;
  const x = ATLANTE[d.dataset.i], v = post && E.closeness(post.mean, x.pos.map((p) => (p == null ? null : p * E.PARTY_SHRINK)));
  d.insertAdjacentHTML('beforeend', `<div class="corpo">${foto(x, 144)}${x.tipo === 'personaggio' && RITRATTI[x.name] ? `<small>Immagine: ${esc(RITRATTI[x.name][1])}. ${esc(RITRATTI[x.name][2])}. <a href="${esc(RITRATTI[x.name][4])}">Originale</a></small>` : ''}<p>${x.quando ? `${esc(x.quando)}. ` : ''}${esc(x.info)}</p>${v != null ? `<p>Vicinanza a te: <b>${v}</b> su 100</p>` : ''}<div class="righe8">${AXIS_INFO.map((a, i) => (x.pos[i] == null ? `<div><span>${a.name}</span><small>non valutato</small></div>` : `<div><span>${a.name}</span><i title="${x.pos[i] < 0 ? a.neg : a.pos}"><b style="left:${(E.toScale(x.pos[i]) + 100) / 2}%"></b></i></div>`)).join('')}</div><div><button type="button" class="lieve">Mostra nella mappa 3D</button></div></div>`);
  $('button', d).onclick = () => { tre.mostra(x); $('#tre-d').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };
}, true);
$('#tipi').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; tipo = b.dataset.t; $('#cerca').value = ''; for (const x of $('#tipi').children) x.setAttribute('aria-pressed', x === b); elenco(); };
$('#cerca').oninput = elenco;
elenco();
