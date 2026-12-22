// node --test geiser/test/musica.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, existsSync, readFileSync } from 'node:fs';
import { FICHA, PRE, PASO, TOQUES } from '../js/partitura.js';
import { BOOKS } from '../js/worlds.js';

const file = (n) => new URL(`../audio/${n}.mp3`, import.meta.url);

test('cada libro tiene su música en tres intensidades, cada una más rápida', () => {
  for (const id of BOOKS) {
    const f = FICHA[id]; assert.ok(f, id); const [a, b, c] = f.compas; assert.ok(a > b && b > c && c > 0, id);
    for (const v of [0, 1, 2]) { assert.ok(existsSync(file(id + v)), id + v); assert.ok(statSync(file(id + v)).size < 1.5e6, id + v); }
  }
  assert.ok(FICHA.biblioteca.compas[0] > 0 && existsSync(file('biblioteca0')));
});

test('los acordes empiezan en el compás 0, van en orden y caben en el tema', () => {
  for (const [id, f] of Object.entries(FICHA)) { assert.equal(f.acordes[0][0], 0, id); f.acordes.forEach(([t, r, m], i) => { assert.ok(t < f.compases && r >= 0 && r < 12 && (m === 0 || m === 1), id); if (i) assert.ok(t > f.acordes[i - 1][0], id); }); }
});

test('están los remates y las notas de los efectos', () => {
  for (const n of ['gana', 'pierde', 'toques']) assert.ok(existsSync(file(n)), n);
  assert.ok(PRE > 0.1 && PASO > 1); const have = new Set(TOQUES.map((t) => t[0])), src = readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8');
  for (const [, inst] of src.matchAll(/(?:note|run)\('(\w+)'/g)) assert.ok(have.has(inst), inst);
});
