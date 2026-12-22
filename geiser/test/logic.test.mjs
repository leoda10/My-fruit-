// node --test geiser/test/logic.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Logic, TRICKS } from '../js/logic.js';
import { Bot } from '../js/bot.js';
import { WORLDS, JOURNEY, RIVALS, KINDS, LEVELS, BOOKS, chapter } from '../js/worlds.js';

const seeded = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
/** Pozo con las columnas dadas (abajo primero) y sin lluvia. */
function board(cols, world = WORLDS.caperucita, opts = {}) {
  const L = new Logic({ world, rng: seeded(7), ...opts });
  L.ground.cols = L.ground.cols.map((_, c) => [...(cols[c] || '')].map((k) => { const b = L.block(c, KINDS[+k]); b.s = L.ground; return b; }));
  L.spawnT = 1e9;
  return L;
}
const run = (L, s) => { for (let t = 0; t < s && !L.over; t += 1 / 60) L.step(1 / 60); };
const count = (L) => L.all().reduce((n, S) => n + L.size(S), 0) + L.loose.length;

test('el pozo empieza vacío y enseguida llueven las primeras filas', () => {
  for (const [k, world] of Object.entries(WORLDS)) for (const level of Object.values(LEVELS)) {
    const L = new Logic({ world, level, rng: seeded(5) }), n = Math.round(world.W * level.first);
    assert.equal(count(L), 0, k); run(L, 0.5 + n * 0.21 + 0.3); assert.ok(count(L) + L.stats.launched >= n, k); assert.equal(L.over, false);
  }
});

test('un trío en columna levanta lo de encima y sale del pozo', () => {
  const L = board(['0010', '1', '2']);
  L.grab(0.5, 2.5); L.drag(0.5, 3.5);
  assert.equal(L.rafts.length, 1);
  assert.equal(L.size(L.rafts[0]), 4);
  assert.equal(L.held !== null, true);
  run(L, 6);
  assert.equal(L.stats.launched, 4);
  assert.equal(count(L), 2);
});

test('un trío en fila levanta las tres columnas', () => {
  const L = board(['01', '02', '10']);
  L.grab(2.5, 1.5); L.drag(2.5, 0.5);
  assert.deepEqual(L.rafts[0].cols.map((c) => c.length), [2, 2, 2, 0, 0, 0, 0]);
});

test('modo vertical: el bloque no cambia de columna; modo libre: sí', () => {
  for (const free of [false, true]) {
    const L = board(['0', '1'], WORLDS.caperucita, { free });
    const b = L.grab(0.5, 0.5);
    L.drag(1.5, 0.5);
    assert.equal(b.c, free ? 1 : 0);
  }
});

test('modo libre: hacia una columna más baja, el bloque cae encima', () => {
  const L = board(['012', '3']);
  const b = L.grab(0.5, 2.5);
  L.drag(1.5, 2.5);
  assert.deepEqual([b.c, L.ground.cols[0].length, L.ground.cols[1].length], [1, 2, 2]);
});

test('el segundo empujón en el aire suma cadena y velocidad', () => {
  const L = board(['000' + '1121'], WORLDS.leguas);
  L.check(L.ground);
  run(L, 0.4);
  const R = L.rafts[0], v = R.v, y = R.y;
  L.grab(0.5, y + 5.5); L.drag(0.5, y + 6.5);
  assert.equal(R.boosts, 2);
  assert.ok(R.v > v);
  assert.equal(L.stats.boosts, 1);
});

test('un grupo pesado vuelve a caer y su espuma se convierte en criaturas', () => {
  const L = board(['0123123', '0231231', '0312312'], WORLDS.leguas);
  L.check(L.ground);
  run(L, 0.2);
  assert.equal(L.rafts.length, 1);
  run(L, 8);
  assert.equal(L.rafts.length, 0);
  assert.equal(L.stats.launched + count(L), 21);
  assert.ok(L.ground.cols.flat().every((b) => !b.foam));
});

test('una columna llena acaba la partida, y se salva si se vacía a tiempo', () => {
  const L = board(['12312312312']);
  run(L, WORLDS.caperucita.grace - 0.5);
  assert.equal(L.over, false);
  L.ground.cols[0].pop();
  run(L, 0.1);
  assert.equal(L.full[0], 0);
  const M = board(['12312312312']);
  run(M, WORLDS.caperucita.grace + 0.5);
  assert.equal(M.over, true);
});

test('en cada mundo el chorro se porta como dice su nota', () => {
  const rise = (id, cols) => { const L = board(cols, WORLDS[id]); L.check(L.ground); const n = count(L); run(L, 10); return L.stats.launched / n; };
  const row = ['0121', '0212', '0121'], col = ['0001212'];
  assert.ok(rise('nieves', row) > rise('nieves', col));
  assert.ok(rise('noches', col) > rise('noches', row));
  assert.equal(rise('leguas', ['01212', '02121', '01212']), 0);
});

/** Dos toques seguidos en el mismo sitio. */
const twice = (L, x, y) => { L.grab(x, y); L.release(); run(L, 0.2); L.grab(x, y); L.release(); };

test('el cohete: un toque lo mueve, dos se llevan su columna entera', () => {
  const L = board(['12', '1231212', '12'], WORLDS.leguas);   // en este libro un trío normal apenas levanta
  const b = L.ground.cols[1][3]; b.special = 'cohete';
  L.grab(1.5, 3.5); assert.equal(L.held, b); L.release(); run(L, 0.1);
  assert.equal(L.rafts.length, 0, 'con un toque no despega');
  run(L, 1.5); L.grab(1.5, 3.5); L.release(); assert.equal(L.rafts.length, 0, 'dos toques muy separados tampoco');
  run(L, 0.2); L.grab(1.5, 3.5);
  assert.equal(L.rafts.length, 1); assert.equal(L.size(L.rafts[0]), 7); assert.equal(L.ground.cols[1].length, 0);
  run(L, 1.2);
  assert.equal(L.stats.launched, 7); assert.equal(L.stats.rockets, 1); assert.equal(count(L), 4);
});

test('el cohete también se lleva lo helado, y arrastrarlo no cuenta como toque', () => {
  const L = board(['12', '1212']); L.ground.cols[1][0].special = 'cohete'; L.ground.cols[1][2].ice = 5;
  L.grab(1.5, 0.5); L.drag(1.5, 1.5); L.release(); L.grab(1.5, 1.5); L.release(); assert.equal(L.rafts.length, 0);
  run(L, 0.1); L.grab(1.5, 1.5); run(L, 1.2); assert.equal(L.stats.launched, 4);
});

test('globo y pulpo, también con dos toques', () => {
  const L = board(['12', '12', '12', '1']);
  L.ground.cols[1][0].special = 'globo';
  twice(L, 1.5, 0.5);
  assert.equal(L.size(L.rafts[0]), 6);
  const M = board(['01', '02', '20', '1']);
  M.ground.cols[1][1].special = 'pulpo';
  twice(M, 1.5, 1.5);
  assert.ok(M.ground.cols.flat().every((b) => !b.special));
});

test('las especiales salen, y la primera es siempre un cohete', () => {
  for (let k = 1; k < 9; k++) { const L = new Logic({ world: WORLDS.alicia, rng: seeded(k * 977) }), seen = []; for (let t = 0; t < 90 && !seen.length; t += 1 / 60) { L.step(1 / 60); L.ground.cols.forEach((c) => c.splice(5)); seen.push(...L.loose.filter((b) => b.special).map((b) => b.special)); } assert.equal(seen[0], 'cohete'); }
});

test('la barra se llena juntando fichas y al llenarse empieza la magia sola', () => {
  const L = board(['0010', '1', '2']);
  L.grab(0.5, 2.5); L.drag(0.5, 3.5); L.release(); assert.ok(L.meter > 0.03);
  L.meter = 1; run(L, 0.1); assert.ok(L.active); assert.equal(L.meter, 0);
  run(L, 9.5); assert.ok(L.active); run(L, 1); assert.equal(L.active, null);
  assert.ok(L.drain().some((e) => e.type === 'powerEnd'));
});

test('con la magia todo va lento, cada trío sale disparado y vale más', () => {
  const heavy = ['01212', '02121', '01212'], go = (magic) => { const L = board(heavy, WORLDS.leguas); if (magic) { L.meter = 1; run(L, 0.05); } L.check(L.ground); run(L, 1.2); return L; };
  const A = go(false), B = go(true);
  assert.equal(A.stats.launched, 0); assert.equal(B.stats.launched, 15); assert.ok(B.score > A.score * 3);
  assert.equal(B.stats.boosts, 1); assert.ok(B.active.bonus > 0);
  // lo que ya flotaba también se va
  const C = board(heavy, WORLDS.leguas); C.check(C.ground); run(C, 0.3); C.meter = 1; run(C, 1.2); assert.equal(C.stats.launched, 15);
  // menos lluvia, y el villano espera
  const rain = (magic) => { const L = new Logic({ world: WORLDS.caperucita, rng: seeded(3), trick: 'canon', level: { ...LEVELS.dificil, first: 0, every: 8 } }); if (magic) L.meter = 1; run(L, 9); return L; };
  const D = rain(false), E = rain(true); assert.ok(count(E) < count(D) * 0.7); assert.equal(E.nextTrick, null); assert.ok(D.nextTrick);
});

test('partidas largas: no se pierden ni duplican bloques y cada uno sabe dónde está', () => {
  for (const [k, world] of Object.entries(WORLDS)) {
    const rng = seeded(k.length * 31), L = new Logic({ world, rng, level: { ...LEVELS.dificil, grace: 3, every: 6 }, trick: 'todas' }), bot = new Bot(L, 0.5, rng);
    for (let i = 0; i < 60 * 90 && !L.over; i++) {
      L.step(1 / 60); bot.update(1 / 60);
      L.fast = i % 900 < 200;
      if (i % 40 === 0) L.grab(rng() * L.W, rng() * 11);
      if (i % 7 === 0) L.drag(rng() * L.W, rng() * 11);
      if (i % 40 === 35) L.release();
      if (i % 500 === 0) L.receive(5);
      if (i % 10) continue;
      const ids = new Set();
      for (const S of L.all()) S.cols.forEach((col, c) => col.forEach((b) => { assert.equal(b.s, S, k); assert.equal(b.c, c, k); assert.ok(!ids.has(b.id)); ids.add(b.id); }));
      assert.ok(L.rafts.every((R) => Number.isFinite(R.y) && Number.isFinite(R.v)));
    }
    assert.ok(L.stats.launched > 0, k);
  }
});

test('las trampas no pierden fichas y avisan antes', () => {
  for (const kind of TRICKS) {
    const L = board(['01201', '1202', '20110', '012', '21', '1', '0120']), n = count(L);
    L.trick(kind);
    assert.equal(count(L), n, kind);
    for (const S of L.all()) S.cols.forEach((l, c) => l.forEach((b) => assert.ok(b.c === c && b.s === S, kind)));
  }
  const L = new Logic({ world: WORLDS.caperucita, level: { ...LEVELS.pesadilla, grace: 9 }, trick: 'canon', rng: seeded(3) }), seen = [];
  for (let i = 0; i < 60 * 14 && !L.over; i++) { L.step(1 / 60); seen.push(...L.drain().filter((e) => e.type === 'warn' || e.type === 'trick').map((e) => e.type)); }
  assert.deepEqual(seen.slice(0, 2), ['warn', 'trick']);
});

test('lo helado no se mueve ni hace trío hasta que se derrite', () => {
  const L = board(['0010']);
  L.ground.cols[0][3].ice = 1;
  assert.equal(L.grab(0.5, 3.5), null);
  L.grab(0.5, 2.5); L.drag(0.5, 3.5);
  assert.equal(L.rafts.length, 0);
  L.release(); run(L, 1.2);
  L.grab(0.5, 2.5); L.drag(0.5, 3.5);
  assert.equal(L.rafts.length, 1);
});

test('la presión sube al llenarse el pozo', () => {
  const p = (n) => board(Array(7).fill('0120120120120'.slice(0, n))).pressure;
  assert.ok(p(2) < p(6) && p(6) < p(9));
  const L = board(['12312312312']); run(L, 1); assert.ok(L.pressure > 0.85);
});

test('cada libro tiene tres capítulos y acaba en duelo', () => {
  assert.equal(JOURNEY.length, BOOKS.length * 3);
  BOOKS.forEach((k, i) => { const c = JOURNEY.slice(i * 3, i * 3 + 3); assert.ok(c.every((s) => s.world === k)); assert.equal(c[2].rival, WORLDS[k].villain); });
});

test('las metas crecen con la dificultad y salen en el texto', () => {
  JOURNEY.forEach((c, i) => {
    const [a, b, z] = ['facil', 'dificil', 'pesadilla'].map((l) => chapter(i, l));
    assert.ok(a.n <= b.n && b.n <= z.n);
    if (['launch', 'boost', 'raft'].includes(c.goal)) assert.ok(a.n < z.n);
    for (const x of [a, b, z]) { assert.ok(!x.text.includes('#')); if (c.goal !== 'rival') assert.ok(x.text.includes(String(x.n)), x.text); }
  });
});

test('el viaje solo usa mundos y rivales que existen', () => {
  for (const s of JOURNEY) { assert.ok(WORLDS[s.world]); if (s.rival) assert.ok(RIVALS[s.rival]); assert.ok(s.rival || s.n > 0); }
});
