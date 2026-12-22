// Caperucita mirando la partida: que su modelo esté entero, que tenga todos los gestos y formas que pide la dirección y que reaccione a lo que pasa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
globalThis.matchMedia = () => ({ matches: false }); const nada = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : nada), apply: () => nada, set: () => true });
globalThis.document = { createElement: () => ({ getContext: (q) => (q === 'webgl2' ? null : nada), addEventListener() {}, width: 1, height: 1 }) };
const { Compania, estudio, NERVIOS, FUERZA, GRANDE, BUENA, NORMAL } = await import('../js/compania.js'), { Modelo } = await import('../js/cine.js');
const b = gunzipSync(readFileSync(new URL('../cine/joven.bin', import.meta.url))), M = new Modelo(null, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), F = M.F; estudio().M = M;
const POSTURAS = ['mira', 'atenta', 'aburre', 'cruza', 'gana', 'pena', ...NERVIOS.map(([, g]) => g)], MIEDO = ['ojos', 'capucha', 'grita', 'senala'];
/** Una Compania ya saludada y con la partida en marcha. */
const nueva = (o = {}) => { const C = new Compania(), base = { ch: 0, k: 0.1, peligro: 0, fin: null, magia: 0, ...o }; C.pasa = (s, x = {}, f) => { for (let t = 0; t < s; t += 1 / 60) { C.update(1 / 60, { ...base, ...x }); f?.(C); } return C; }; return C.pasa(3); };
const cara = (C, f) => C.W[M.canal[f]];

test('el modelo está entero y cabe en la tarjeta gráfica', () => {
  assert.ok(F.huesos.length <= 64); assert.ok(F.mats.length <= 16); assert.ok(F.vc > 0 && F.vc < F.v && F.ic < F.i); assert.equal(M.v.length, F.v * 32); const ix = new (F.chico ? Uint16Array : Uint32Array)(M.i.buffer, M.i.byteOffset, F.i); assert.ok(ix.every((i) => i < F.v), 'hay triángulos que apuntan fuera');
  for (const [f, [ix]] of Object.entries(M.f)) assert.ok(ix.every((i) => i < F.vc), `la forma «${f}» toca vértices que no son de la cara`);
});
test('tiene todos los gestos que pide la dirección', () => { for (const g of POSTURAS) assert.ok(F.gestos[g]?.bucle, `«${g}» tiene que ser un bucle`); for (const g of Object.keys(FUERZA)) assert.ok(F.gestos[g] && !F.gestos[g].bucle, `«${g}» tiene que pasar una vez`); });
test('tranquila: sonríe, no suda y no hace aspavientos', () => { const C = nueva().pasa(3); assert.ok(['mira', 'atenta'].includes(C.A.gesto), C.A.gesto); assert.ok(cara(C, 'sonrieL') > 0.3); assert.ok(cara(C, 'gota') < 0.05 && cara(C, 'ondula') < 0.05); });
test('se va poniendo nerviosa poco a poco según se llena el pozo', () => {
  const C = nueva(); C.pasa(0.25, { peligro: 0.95 }); assert.ok(C.nivel < 3, 'el pánico no llega de golpe'); const visto = [];
  for (const [i, [u, g]] of NERVIOS.entries()) { const D = nueva().pasa(4, { peligro: u + 0.06 }, (c) => visto.push(c.A.gesto)); assert.equal(D.nivel, i + 1); assert.ok(visto.includes(g), `con ${u} debería salir «${g}»`); assert.ok(cara(D, 'sonrieL') < 0.3, 'con miedo no sonríe'); }
  const P = nueva(); let sudor = 0, cubre = false; P.pasa(14, { peligro: 0.95 }, (c) => { sudor = Math.max(sudor, cara(c, 'gota')); cubre ||= MIEDO.includes(c.A.gesto); }); assert.ok(sudor > 0.8, 'suda'); assert.ok(cubre, 'con mucho miedo se tapa, se esconde o grita');
});
test('cuantas más fichas vuelan, más lo celebra', () => {
  const tras = (n) => { const C = nueva(); C.pasa(4); C.suceso('lanza', n); C.pasa(0.4); return C; }; assert.equal(tras(GRANDE).A.gesto, 'arriba'); assert.ok(['palmas', 'si', 'risa'].includes(tras(BUENA).A.gesto)); assert.ok(['bien', 'si'].includes(tras(NORMAL).A.gesto)); assert.ok(!FUERZA[tras(2).A.gesto]);
  const [a, b] = [4, 14].map((n) => tras(n).gozo); assert.ok(b > a); assert.ok(tras(GRANDE).chorro.length === 0);
});
test('lo fuerte corta a lo flojo, y no al revés', () => { const C = nueva(); C.pasa(4); C.suceso('lanza', NORMAL); C.pasa(0.1); C.suceso('trampa'); assert.equal(C.sola, 'susto'); C.freno = 0; C.suceso('lanza', NORMAL); assert.equal(C.sola, 'susto'); });
test('respira cuando pasa el peligro', () => { const C = nueva().pasa(4, { peligro: 0.7 }); let uf = false; C.pasa(5, { peligro: 0 }, (c) => (uf ||= c.A.gesto === 'uf')); assert.ok(uf); assert.equal(C.nivel, 0); });
test('celebra si ganas; si pierdes, llora y luego te anima', () => {
  const G = nueva(); G.pasa(0.3, { fin: 'gana' }); assert.equal(G.A.gesto, 'arriba'); G.pasa(4, { fin: 'gana' }); assert.equal(G.A.gesto, 'gana'); const P = nueva().pasa(3, { peligro: 0.9 }); P.pasa(3, { fin: 'pierde' }); assert.equal(P.A.gesto, 'pena'); assert.ok(cara(P, 'llanto') > 0.5); let anima = false; P.pasa(6, { fin: 'pierde' }, (c) => (anima ||= c.A.gesto === 'animo')); assert.ok(anima); assert.ok(['mira', 'atenta'].includes(P.A.gesto));
});
test('mira hacia donde está la jugada', () => { const lado = (x) => { const C = nueva({ punto: [x, 120] }); let s = 0; C.pasa(4, { punto: [x, 120] }, (c) => { if (!c.contacto) s += c.cab[0] + c.ojo[0]; }); return s; }; assert.ok(lado(-120) < -5); assert.ok(lado(320) > 5); });
test('ningún gesto rompe la cara ni el esqueleto', () => {
  for (const g of Object.keys(F.gestos)) { const C = nueva(); C.sola = g; C.A.pon(g); for (let i = 0; i < F.gestos[g].dur * 30; i++) { C.A.update(1 / 30); C.vive(1 / 30, C.A, M); assert.ok(C.W.every((x) => Number.isFinite(x) && x > -1.01 && x < 1.6), g); assert.ok(C.A.U.every(Number.isFinite), g); for (const l of 'LR') assert.ok(cara(C, 'cierra' + l) + cara(C, 'feliz' + l) < 1.02, `${g}: el párpado se pasa de cerrado`); } }
});
