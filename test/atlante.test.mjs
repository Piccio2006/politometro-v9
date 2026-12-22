import test from 'node:test';
import assert from 'node:assert/strict';
import { ATLANTE, IDEOLOGIE, PERSONAGGI, ESTERI, SOLO_STUDIO, proponibile, vicini } from '../js/atlante.js';
import { PARTY_SHRINK } from '../js/engine.js';
test('ogni voce ha 8 temi validi, una descrizione e un nome unico', () => {
  for (const x of ATLANTE) { assert.equal(x.pos.length, 8, x.name); assert.ok(x.pos.every((v) => v === null || Math.abs(v) <= 2), x.name); assert.ok(x.info.length > 15, x.name); assert.ok(x.pos.filter((v) => v !== null).length >= 3, x.name); }
  for (const L of [IDEOLOGIE, PERSONAGGI, ESTERI]) assert.equal(new Set(L.map((x) => x.name + x.gruppo)).size, L.length);
});
test('chi sta esattamente su una voce la trova al primo posto', () => {
  for (const L of [IDEOLOGIE, PERSONAGGI, ESTERI]) for (const x of L) if (proponibile(x)) { const v = vicini(x.pos.map((p) => (p ?? 0) * PARTY_SHRINK), L); assert.ok(v.find((r) => r.x === x).v >= v[0].v, x.name); }
});
test('dittatori e regimi non vengono mai proposti', () => {
  for (const x of [...IDEOLOGIE, ...PERSONAGGI].filter((y) => SOLO_STUDIO.has(y.gruppo))) for (const L of [IDEOLOGIE, PERSONAGGI]) assert.ok(vicini(x.pos.map((p) => (p ?? 0) * PARTY_SHRINK), L).every((r) => !SOLO_STUDIO.has(r.x.gruppo)));
});
test('ogni personaggio ha un ritratto con autore, licenza e fonte', async () => {
  const { RITRATTI } = await import('../js/ritratti.js'), { existsSync } = await import('node:fs');
  for (const x of PERSONAGGI) { const r = RITRATTI[x.name]; assert.ok(r && r[1] && r[2] && /^https:\/\/(commons\.wikimedia\.org|multimedia\.europarl\.europa\.eu)\//.test(r[4]), x.name); assert.ok(existsSync(new URL(`../img/personaggi/${r[0]}.jpg`, import.meta.url)), x.name); assert.ok(!/^CC BY/.test(r[2]) || r[3].startsWith('https://'), x.name); }
});
