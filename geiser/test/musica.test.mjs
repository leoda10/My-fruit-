// node --test geiser/test/musica.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync, existsSync, readFileSync } from 'node:fs';
import { TEMAS, PRE, PASO, TOQUES } from '../js/partitura.js';
import { BOOKS } from '../js/worlds.js';

const file = (n) => new URL(`../audio/${n}.mp3`, import.meta.url), nombre = (id, v) => (id === 'magia' ? id : id + v);
const todos = () => Object.entries(TEMAS).flatMap(([id, l]) => l.map((T, v) => [nombre(id, v), T]).filter(([, T]) => T));

test('cada libro tiene música de calma y tema de villano, y hay tema de biblioteca y de magia', () => {
  for (const id of BOOKS) { const l = TEMAS[id]; assert.ok(l?.[0], id); const v = l.filter(Boolean); assert.ok(v.length >= 2, id); assert.equal(v[0].entra, 0, id); v.forEach((T, i) => i && assert.ok(T.entra > v[i - 1].entra && T.entra < 0.9, id)); }
  assert.ok(TEMAS.biblioteca[0] && TEMAS.magia[0]);
  for (const [n, T] of todos()) { assert.ok(existsSync(file(n)), n); assert.ok(statSync(file(n)).size < 1.6e6, n); assert.ok(T.dura > 12 && T.dura < 130, n); }
});

test('pulsos, frases y acordes van en orden y caben en el tema', () => {
  for (const [n, T] of todos()) {
    for (const k of ['pulsos', 'frases']) { assert.ok(T[k].length > 1 && T[k][0] < 1, n + k); T[k].forEach((t, i) => assert.ok(t >= 0 && t < T.dura && (!i || t > T[k][i - 1]), n + k + i)); }
    assert.equal(T.acordes[0][0], 0, n); T.acordes.forEach(([t, r, m], i) => assert.ok(t < T.dura && r >= 0 && r < 12 && [0, 1, 2].includes(m) && (!i || t > T.acordes[i - 1][0]), n + i));
  }
});

test('están los remates y las notas de los efectos', () => {
  for (const n of ['gana', 'pierde', 'toques']) assert.ok(existsSync(file(n)), n);
  assert.ok(PRE > 0.1 && PASO > 1); const have = new Set(TOQUES.map((t) => t[0])), src = readFileSync(new URL('../js/audio.js', import.meta.url), 'utf8');
  for (const [, inst] of src.matchAll(/(?:note|run)\('(\w+)'/g)) assert.ok(have.has(inst), inst);
});
