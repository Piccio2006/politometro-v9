/** Mappa 3D: tre temi a scelta, punti che ruotano, la croce sei tu. Solo canvas, nessuna libreria. */
import { toScale, PARTY_SHRINK } from './engine.js';
import { AXIS_INFO, PARTIES } from './parties.js';
import { IDEOLOGIE, PERSONAGGI, ESTERI, SOLO_STUDIO } from './atlante.js';
import { esc, foto } from './ui.js';

const TIPI = [['partito', 'Partiti italiani', PARTIES.map((p) => ({ tipo: 'partito', name: p.name, short: p.id, color: p.color, pos: p.pos, gruppo: 'Italia', info: p.fonte === 'CHES' ? 'Media dei giudizi dei politologi, CHES 2024.' : 'Collocato da noi, con un margine più largo.', quando: '' }))],
  ['ideologia', 'Ideologie', IDEOLOGIE], ['personaggio', 'Personaggi', PERSONAGGI], ['estero', 'Partiti esteri', ESTERI]];
const FORMA = { // forma e colore insieme: si distinguono anche senza vedere i colori
  partito: (g, x, y, r) => g.rect(x - r, y - r, 2 * r, 2 * r), ideologia: (g, x, y, r) => g.arc(x, y, r, 0, 7),
  personaggio: (g, x, y, r) => { g.moveTo(x, y - r * 1.25); g.lineTo(x + r * 1.15, y + r); g.lineTo(x - r * 1.15, y + r); g.closePath(); },
  estero: (g, x, y, r) => { g.moveTo(x, y - r * 1.4); g.lineTo(x + r * 1.2, y); g.lineTo(x, y + r * 1.4); g.lineTo(x - r * 1.2, y); g.closePath(); } };
const SEGNO = { partito: '<rect x="3" y="3" width="10" height="10"/>', ideologia: '<circle cx="8" cy="8" r="5.5"/>', personaggio: '<path d="M8 2 14 13H2z"/>', estero: '<path d="M8 1 14 8 8 15 2 8z"/>' };
const LATO = 80, s1 = (v) => toScale(v) / LATO; // il cubo arriva a ±80: oltre non c'è quasi nessuno

export function mappa3d(box, utente = null) {
  const st = { ax: [0, 1, 4], on: new Set(['partito', 'ideologia']), yaw: .6, pitch: .32, zoom: 1, gira: !matchMedia('(prefers-reduced-motion: reduce)').matches, sel: null };
  let tu = utente, W = 0, H = 0, hit = [], vis = false, raf = 0, last = 0, drag = null;
  box.innerHTML = `<div class="chips strati">${TIPI.map(([t, n]) => `<button type="button" data-t="${t}" aria-pressed="${st.on.has(t)}"><svg viewBox="0 0 16 16" class="s-${t}" aria-hidden="true">${SEGNO[t]}</svg>${n}</button>`).join('')}</div>
<div class="riga assi3">${['Larghezza', 'Altezza', 'Profondità'].map((n, k) => `<label>${n} <select data-k="${k}">${AXIS_INFO.map((a, i) => `<option value="${i}"${i === st.ax[k] ? ' selected' : ''}>${a.name}</option>`).join('')}</select></label>`).join('')}</div>
<div class="tela"><canvas tabindex="0" role="img" aria-label="Mappa in tre dimensioni. Frecce per ruotare, più e meno per ingrandire. Le stesse voci sono nell’elenco dell’atlante."></canvas><div class="comandi"><button type="button" data-c="gira"></button><button type="button" data-c="piu" aria-label="Ingrandisci">+</button><button type="button" data-c="meno" aria-label="Rimpicciolisci">−</button></div></div>
<p class="voce3" aria-live="polite"></p>`;
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), voce = box.querySelector('.voce3'), bg = box.querySelector('[data-c=gira]');
  const css = (n) => getComputedStyle(probe[n]).color, probe = {};
  for (const n of ['ink', 'soft', 'linea', 'carta', 'matita', 'c-ideologia', 'c-personaggio', 'c-estero']) { const e = document.createElement('i'); e.style.cssText = `display:none;color:var(--${n})`; box.append(e); probe[n] = e; }
  const proj = (p) => {
    const cy = Math.cos(st.yaw), sy = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const x = p[0] * cy - p[2] * sy, z = p[0] * sy + p[2] * cy, y = p[1] * cp - z * sp, d = p[1] * sp + z * cp, k = 6 / (6 + d), R = Math.min(W * .3, H * .275) * st.zoom;
    return [W / 2 + x * k * R, H / 2 - y * k * R, d, k];
  };
  const at = (pos, f = 1) => st.ax.map((i) => (pos[i] == null ? null : s1(pos[i] * f)));
  function draw() {
    if (!W) return;
    const c = Object.fromEntries(Object.keys(probe).map((n) => [n, css(n)])), F = getComputedStyle(box).fontFamily, seg = (a, b, col, w = 1) => { const p = proj(a), q = proj(b); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
    g.clearRect(0, 0, W, H); g.lineCap = 'round';
    for (const a of [-1, 1]) for (const b of [-1, 1]) { seg([-1, a, b], [1, a, b], c.linea); seg([a, -1, b], [a, 1, b], c.linea); seg([a, b, -1], [a, b, 1], c.linea); }
    for (const t of [-.5, 0, .5]) { seg([t, -1, -1], [t, -1, 1], c.linea); seg([-1, -1, t], [1, -1, t], c.linea); }
    const used = [], libera = (x, y, w) => !used.some((u) => x < u[0] + u[2] && u[0] < x + w && Math.abs(u[1] - y) < 15) && x > 2 && x + w < W - 2 && y > 12 && y < H - 6;
    const testo = (t, x, y, col, peso = 600, px = 14, forza = false) => { g.font = `${peso} ${px}px ${F}`; const w = g.measureText(t).width; for (const X of [x, x - w - 22]) if (libera(X, y, w)) return scrivi(t, X, y, w, col); if (forza) scrivi(t, Math.max(4, Math.min(W - w - 4, x)), y, w, col); };
    const scrivi = (t, x, y, w, col) => { used.push([x, y, w]); g.lineWidth = 4; g.strokeStyle = c.carta; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
    // estremi dei tre assi
    st.ax.forEach((i, k) => { const e = [[0, -1, 0], [0, 0, 0], [0, -1, 0]][k], m = [...e], n = [...e]; m[k] = -1; n[k] = 1; seg(m, n, c.soft); for (const s of [-1, 1]) { const p = [...e]; p[k] = s * (k === 1 ? 1.06 : 1.14); const q = proj(p); g.font = `500 13px ${F}`; const t = AXIS_INFO[i][s < 0 ? 'neg' : 'pos'], w = g.measureText(t).width; scrivi(t, Math.max(4, Math.min(W - w - 4, q[0] - w / 2)), Math.max(14, Math.min(H - 8, q[1] + 4)), w, c.soft); } });
    const u = tu && at(tu.mean), pts = [];
    for (const [t, , L] of TIPI) if (st.on.has(t)) for (const x of L) { const p = at(x.pos, PARTY_SHRINK); if (p.includes(null)) continue; const q = proj(p); pts.push({ x, p, q, d: u ? Math.hypot(...p.map((v, i) => v - u[i])) : 9 - Math.hypot(...p) }); }
    if (st.sel) { const s = pts.find((z) => z.x === st.sel); if (s) { if (u) seg(s.p, u, c.matita, 2); seg(s.p, [s.p[0], -1, s.p[2]], c.soft); } }
    pts.sort((a, b) => b.q[2] - a.q[2]); hit = [];
    for (const z of pts) {
      const r = (z.x === st.sel ? 9 : 5.5) * z.q[3]; g.globalAlpha = Math.max(.35, Math.min(1, .95 - z.q[2] * .28)); g.beginPath(); FORMA[z.x.tipo](g, z.q[0], z.q[1], r);
      g.fillStyle = z.x.color || c['c-' + z.x.tipo]; g.fill(); g.strokeStyle = c.carta; g.lineWidth = 1.5; g.stroke(); hit.push(z);
    }
    g.globalAlpha = 1;
    if (u) { // la croce nello spazio: ogni braccio è il margine della stima su quel tema
      st.ax.forEach((i, k) => { const a = [...u], b = [...u], sd = 1.2816 * Math.sqrt(tu.cov[i][i]); a[k] = s1(tu.mean[i] - sd); b[k] = s1(tu.mean[i] + sd); seg(a, b, c.matita, 5); });
      const q = proj(u); testo('Tu', q[0] + 12, q[1] - 8, c.matita, 800, 17, true);
    }
    const s = pts.find((z) => z.x === st.sel); if (s) testo(s.x.name, s.q[0] + 13, s.q[1] + 5, c.ink, 800, 15, true);
    const nomi = W < 500 ? 14 : 34;
    pts.filter((z) => !SOLO_STUDIO.has(z.x.gruppo)).sort((a, b) => (b.x.tipo === 'partito') - (a.x.tipo === 'partito') || a.d - b.d).slice(0, nomi).forEach((z) => z !== s && testo(z.x.short || z.x.name, z.q[0] + 10, z.q[1] + 5, c.ink, 600, 13));
  }
  const loop = (t) => { raf = 0; if (st.gira && vis && !drag) { st.yaw += Math.min(50, t - last) * .00022; last = t; draw(); raf = requestAnimationFrame(loop); } };
  const avvia = () => { bg.textContent = st.gira ? 'Ferma' : 'Fai ruotare'; draw(); if (st.gira && vis && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  const racconta = () => {
    const x = st.sel, n = TIPI.filter(([t]) => st.on.has(t)).flatMap(([, , L]) => L).filter((v) => at(v.pos).includes(null)).length;
    voce.innerHTML = x ? `${foto(x, 72)}<span><b>${esc(x.name)}</b>${x.quando ? ` (${esc(x.quando)})` : ''}. ${esc(x.info)}</span>` : `Trascina per ruotare, tocca un punto per sapere cos’è.${n === 1 ? ' Una voce non compare: per lei uno di questi temi non esiste o non è misurato.' : n ? ` ${n} voci non compaiono: per loro uno di questi temi non esiste o non è misurato.` : ''}`;
  };
  const vicino = (e) => { const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = null, d = 22; for (const z of hit) { const k = Math.hypot(z.q[0] - x, z.q[1] - y); if (k <= d) { d = k; m = z.x; } } return m; };
  cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (!drag) { cv.style.cursor = vicino(e) ? 'pointer' : 'grab'; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); st.yaw -= dx * .008; st.pitch = Math.max(-1.3, Math.min(1.3, st.pitch + dy * .006)); drag.x = e.clientX; drag.y = e.clientY; draw(); };
  cv.onpointerup = (e) => { const click = drag && drag.m < 6; drag = null; if (click) { st.sel = vicino(e); if (st.sel) st.gira = false; racconta(); } avvia(); };
  cv.onpointercancel = () => { drag = null; avvia(); };
  cv.onkeydown = (e) => { const k = { ArrowLeft: ['yaw', .12], ArrowRight: ['yaw', -.12], ArrowUp: ['pitch', -.1], ArrowDown: ['pitch', .1] }[e.key]; if (k) { st[k[0]] += k[1]; st.pitch = Math.max(-1.3, Math.min(1.3, st.pitch)); } else if (e.key === '+' || e.key === '-') st.zoom = Math.max(.7, Math.min(2.4, st.zoom * (e.key === '+' ? 1.2 : 1 / 1.2))); else return; e.preventDefault(); draw(); };
  box.querySelector('.comandi').onclick = (e) => { const c = e.target.dataset.c; if (c === 'gira') st.gira = !st.gira; else if (c) st.zoom = Math.max(.7, Math.min(2.4, st.zoom * (c === 'piu' ? 1.25 : .8))); avvia(); };
  box.querySelector('.strati').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t; st.on.has(t) ? st.on.delete(t) : st.on.add(t); b.setAttribute('aria-pressed', st.on.has(t)); if (st.sel && !st.on.has(st.sel.tipo)) st.sel = null; racconta(); draw(); };
  box.querySelectorAll('select').forEach((s) => (s.onchange = () => { const k = +s.dataset.k, v = +s.value, o = st.ax.indexOf(v); if (o >= 0) { st.ax[o] = st.ax[k]; box.querySelector(`[data-k="${o}"]`).value = st.ax[k]; } st.ax[k] = v; racconta(); draw(); }));
  new ResizeObserver(() => { const r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); draw(); }).observe(cv);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; avvia(); }).observe(cv);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);
  racconta();
  return {
    utente(p) { tu = p; draw(); },
    mostra(x) { // se la voce non ha uno dei temi scelti, si passa a un tema che ha
      st.ax.forEach((i, k) => { if (x.pos[i] == null) { st.ax[k] = x.pos.findIndex((v, j) => v != null && !st.ax.includes(j)); box.querySelector(`[data-k="${k}"]`).value = st.ax[k]; } });
      st.sel = x; st.gira = false; if (!st.on.has(x.tipo)) { st.on.add(x.tipo); box.querySelector(`[data-t="${x.tipo}"]`).setAttribute('aria-pressed', true); } racconta(); avvia(); },
  };
}
