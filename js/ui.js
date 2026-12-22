export const $ = (s, r = document) => r.querySelector(s);
export const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const it = (x, d = 1) => Number(x).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
export const giorno = (s, o = { day: 'numeric', month: 'long' }) => new Date(s.length > 10 ? s : s + 'T12:00').toLocaleDateString('it-IT', o);
/** Segno a matita: due tratti leggermente irregolari. */
export const croce = (x, y, r, c = 'var(--matita)', w = 5) => `<path d="M${x - r} ${y - r * .9}Q${x + r * .1} ${y - r * .1} ${x + r} ${y + r}M${x + r * .95} ${y - r}Q${x - r * .15} ${y + r * .1} ${x - r * .9} ${y + r * .95}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
