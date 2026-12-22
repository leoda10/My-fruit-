// node --test geiser/test/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CUENTOS, Narrador, amigos } from '../js/cuentos.js';
import { WORLDS, BOOKS } from '../js/worlds.js';

const corre = (N, s, o) => { const v = []; for (let t = 0; t < s; t += 0.1) { N.update(0.1, o); if (N.dice && v.at(-1) !== N.dice.s) v.push(N.dice.s); } return v; };

test('cada libro tiene su reparto y su guion completos', () => {
  assert.deepEqual(Object.keys(CUENTOS), BOOKS);
  for (const [k, T] of Object.entries(CUENTOS)) {
    assert.equal(T.villano, WORLDS[k].villain); assert.equal(new Set([T.heroe, T.villano, T.final, ...T.amigos]).size, 7, k);
    assert.deepEqual([T.inicio, T.llega, T.mal, T.gana].map((l) => l.length), [3, 4, 2, 3], k); assert.ok(T.pierde && T.vuelve, k);
  }
});

test('los amigos se unen poco a poco y nadie se va al avanzar', () => {
  assert.deepEqual([0, 0.3, 0.7, 1].map((k) => amigos(0, k)), [0, 1, 2, 2]);
  assert.deepEqual([0, 0.3, 0.7].map((k) => amigos(1, k)), [2, 3, 4]);
  assert.equal(amigos(2, 0), 4);
  for (const ch of [null, 0, 1, 2]) for (let k = 0, a = 0; k <= 1; k += 0.05) { const n = amigos(ch, k); assert.ok(n >= a && n <= 4); a = n; }
});

test('el narrador cuenta la llegada, el peligro, la vuelta de la luz y el final bueno', () => {
  const T = CUENTOS.caperucita, N = new Narrador('caperucita', 0);
  assert.deepEqual(corre(N, 6, { k: 0, peligro: 0 }), [T.inicio[0]]);
  assert.deepEqual(corre(N, 5, { k: 0.35, peligro: 0 }), [T.llega[0]]);
  assert.deepEqual(corre(N, 8, { k: 0.4, peligro: 0.5 }), [T.mal[0]]);
  assert.deepEqual(corre(N, 5, { k: 0.4, peligro: 0.1 }), [T.vuelve]);
  assert.deepEqual(corre(N, 5, { k: 1, peligro: 0, fin: 'gana' }), [T.gana[0]]);
  assert.deepEqual(corre(new Narrador('caperucita', 2), 9, { k: 0.5, peligro: 0.9, fin: 'pierde' }), [T.pierde]);
});
