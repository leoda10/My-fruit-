// El teatro de cine: que cada cuento con obra tenga a todo su reparto, con los gestos que pide el director, y su decorado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
globalThis.matchMedia = () => ({ matches: false });
const { OBRAS } = await import('../js/cineteatro.js'), { CUENTOS } = await import('../js/cuentos.js'), dir = new URL('../cine/', import.meta.url);
const abre = (n) => { const b = gunzipSync(readFileSync(new URL(n + '.bin', dir))), l = b.readUInt32LE(0); return { F: JSON.parse(b.subarray(4, 4 + l)), b, o: 4 + l }; }, AMIGO = ['calma', 'anda', 'alegre', 'saluda', 'susto'];

for (const [id, O] of Object.entries(OBRAS)) {
  const T = CUENTOS[id], papeles = [[T.heroe, ['calma', 'anda', 'alegre', 'senala', 'susto', 'pena']], ...T.amigos.map((q) => [q, AMIGO]), [T.final, ['calma', 'anda', 'alegre', 'saluda']], [T.villano, ['acecha', 'anda', 'corre', 'rie', 'ataca', 'huye']]];
  for (const [q, gestos] of papeles) test(`${id}: ${q} está modelado y sabe actuar`, () => {
    assert.ok(O[q]?.en && O[q].de && O[q].anda > 0, 'le falta sitio en escena'); const { F, b, o } = abre(q); for (const g of gestos) assert.ok(F.gestos[g], `le falta el gesto «${g}»`); assert.ok(F.huesos.length <= 64, 'demasiados huesos para la tarjeta gráfica'); assert.ok(F.mats.length <= 16);
    const al = (x) => x + ((4 - (x % 4)) % 4), v = F.v * 28, i = F.i * (F.chico ? 2 : 4); assert.equal(b.length, o + al(v) + al(i) + al(F.datos * 2), 'el archivo está cortado'); const J = o + 16; let mx = 0; for (let k = 0; k < F.v; k++) for (let j = 0; j < 4; j++) mx = Math.max(mx, b[J + k * 28 + j]); assert.ok(mx < F.huesos.length, 'un vértice cuelga de un hueso que no existe');
    for (const [n, g] of Object.entries(F.gestos)) for (const [tipo, h, d, c] of g.pistas) { assert.ok(h < F.huesos.length && (c === 1 || c === g.n), n); assert.ok(d + c * (tipo === 'q' ? 4 : 3) <= F.datos, n); }
  });
  test(`${id}: el decorado está completo`, () => { const F = JSON.parse(readFileSync(new URL(id + '.json', dir))); assert.ok(F.cam.tx > 0 && F.cam.ty > 0 && F.ancho > 0 && F.alto > 0); for (const k of ['calma', 'fiesta', 'oscuro', 'capas']) assert.ok(existsSync(new URL(`${id}-${k}.webp`, dir)), k); });
}
