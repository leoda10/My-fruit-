// Arranque, menús, partidas y controles de Géiser. Los menús se dibujan dentro de las pantallas.
import { Logic } from './logic.js';
import { Bot } from './bot.js';
import { Scene, TW, TOP } from './scene.js';
import { text, para, word, panel, button, tile, wrap, DARK } from './pixel.js';
import { paper, stars, lock, villain } from './art.js';
import { Shelf, spineRect } from './shelf.js';
import { WORLDS, BOOKS, POWERS, RIVALS, LEVELS, JOURNEY, chapter } from './worlds.js';
import { wake, fx, play, preload, stopMusic, finale, setTension, pauseMusic, volume, sound, status, VOLUMEN } from './audio.js';

const $ = (id) => document.getElementById(id), INKY = { col: '#403020' };
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------ guardado
const KEY = 'geiser-2', LV = Object.keys(LEVELS);
const save = { stars: [], level: 'dificil', free: true, power: 'brio', book: BOOKS[0], best: {}, home: 0, fx: 'medio', music: 'medio' };
try { const { free = true, power = 'brio' } = JSON.parse(localStorage.getItem('geiser-1')) || {}; Object.assign(save, { free, power }, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* sin guardado */ }
if (!WORLDS[save.book]) save.book = BOOKS[0];
if (!LEVELS[save.level]) save.level = 'dificil';
if (!POWERS[save.power]) save.power = 'brio';
for (const k of ['fx', 'music']) if (!(save[k] in VOLUMEN)) save[k] = save[k] === false ? 'no' : 'medio';   // antes solo había sí o no
Object.assign(sound, { fx: save.fx, music: save.music });
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* sin guardado */ } };
const starsOf = (i) => save.stars[i] || 0, openTo = (i) => i === 0 || starsOf(i) > 0 || starsOf(i - 1) > 0;   // un capítulo se abre al superar el anterior
const next = () => { const i = JOURNEY.findIndex((_, i) => !starsOf(i)); return i < 0 ? JOURNEY.length - 1 : i; };

// ------------------------------------------------------------ partida
const scene = new Scene($('view'), $('touch'));
let L, game = null, foe = null, foeBot = null, state = 'menu', helpBot = null, hint = null, idle = 0, cursor = null, endT = 0, wasReady = false, alarmT = 0, readyT = 0, talk = [], sting = 0, fade = 0;
const shelf = new Shelf(); shelf.info = (id) => { const i = BOOKS.indexOf(id) * 3; return { open: openTo(i), stars: [0, 1, 2].filter((k) => starsOf(i + k)).length }; };
let page = null, focus = 0, down = null, showFocus = false;   // página de menú abierta

/** Sale de la partida y deja el libro elegido sobre la mesa. */
function idleAt(id) {
  L = new Logic({ world: WORLDS[id] }); game = foe = foeBot = hint = cursor = null; state = 'menu'; talk = []; scene.reset(); scene.setWorld(L.world); setTension(0);
}

/** cfg: { world, goal, n, time, rival, text, tip, stage } */
function start(cfg) {
  const world = WORLDS[cfg.world], level = LEVELS[save.level], V = RIVALS[world.villain];
  L = new Logic({ world, free: save.free, power: save.power, level, trick: V.trick });
  helpBot = new Bot(L); foe = cfg.goal === 'rival' ? new Logic({ world, power: 'brio', level }) : null; foeBot = foe && new Bot(foe, level.think);
  game = cfg; state = 'play'; hint = cursor = null; idle = sting = 0; wasReady = false; keyHeld = false; readyT = 1.5; page = null; fade = 1; fx('page');
  setFast(false); talk = []; if (cfg.goal === 'rival' || !(cfg.stage % 3)) speak('foe', V.line, 5); if (cfg.tip) speak('nilo', cfg.tip, 7);
  scene.reset(); scene.setWorld(world); play(world.id); setTension(0); say(cfg.text || '');
}
function speak(who, s, t = 3) { talk.push({ who, s, t }); }
/** Interrumpe lo que se esté diciendo. */
function shout(who, s, t = 2) { talk = [{ who, s, t }, ...talk.filter((x) => x.who === 'nilo' && x.s === game?.tip)]; }
const villainOf = () => RIVALS[WORLDS[game.world].villain];
function say(s) { $('live').textContent = s; }

function progress() {
  const g = game, s = L.stats, left = g.time ? clock(g.time - L.t) : clock(L.t);
  if (g.goal === 'rival') return { text: RIVALS[g.rival].name, k: null, right: clock(L.t), done: foe.over };
  if (g.goal === 'fin') return { text: `Nivel ${L.level} · ${s.launched} devueltos`, k: (s.launched / 40 + L.t / 60) % 1, right: clock(L.t) };
  if (g.goal === 'reloj') return { text: `${s.launched} devueltos`, k: L.t / g.time, right: left, done: L.t >= g.time };
  if (g.goal === 'survive') return { text: 'Aguanta sin rebosar', k: L.t / g.n, right: clock(g.n - L.t), done: L.t >= g.n };
  const v = { launch: s.launched, boost: s.boosts, chain: s.chain, raft: s.raft }[g.goal], of = `${Math.min(v, g.n)} de ${g.n}`;
  return { text: { launch: `${of} devueltos`, boost: `${of} empujones`, chain: `Mejor cadena: ${of}`, raft: `Mayor grupo: ${of}` }[g.goal], k: v / g.n, right: left, done: v >= g.n, fail: g.time && L.t >= g.time };
}

function events(l, mine) {
  for (const e of l.drain()) {
    if (e.type === 'finish' && foe && e.foam) (mine ? foe : L).receive(e.foam);
    if (!mine) { if (e.type === 'finish' && e.foam > 3) { fx('foam'); scene.foeFeel('alegre'); if (sting <= 0) { sting = 9; shout('foe', villainOf().hit); } scene.pop('¡Espuma!', TW / 2, TOP + 24, 22, ['#ffffff', '#a8d8e0', '#305868']); } continue; }
    scene.onEvent(e, l);
    if (state === 'menu') continue;
    if (e.type === 'ignite') { idle = 0; hint = null; }
    if (e.type === 'warn') { const V = Object.values(RIVALS).find((v) => v.trick === e.trick); sting = 6; shout('foe', villainOf().hit, 2.4); scene.pop(V?.cry || RIVALS.polilla.cry, TW / 2, TOP + 30, 26, ['#ffe0a0', '#f03050', '#500818']); }
    if (e.type === 'finish' && e.sent >= 18) { scene.foeFeel('susto'); if (sting <= 0) { sting = 9; shout('foe', villainOf().hurt); } }
    fx(e.type === 'dye' ? 'special' : e.type, e.boosts || e.blocks?.length || 1);
  }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; fade = Math.max(0, fade - dt * 4);
  let p = null;
  if (state === 'play') {
    if (readyT > 0) { const b = readyT; readyT -= dt; if (b > 0.5 && readyT <= 0.5) fx('ready'); } else {
      if (held.on && L.held) L.drag(...held.at);
      L.update(dt); events(L, true);
      if (foe) { foe.update(dt); foeBot.update(dt); events(foe, false); }
      idle += dt;
    }
    // cuanto más lleno el pozo, más rápida y tensa la música
    setTension(Math.max(L.pressure, L.rush > 0 ? 0.75 : 0, L.ink > 0 ? 0.5 : 0)); sting -= dt;
    if ((alarmT -= dt) < 0 && L.alarm > 0) { fx('alarm'); alarmT = 1 - L.alarm * 0.6; }
    if (talk[0] && (talk[0].t -= dt) < 0) talk.shift();
    // en las dos primeras etapas, si no pasa nada en un rato, se enseña una jugada
    if (game.stage < 2 && save.level !== 'pesadilla' && idle > 3.5 && !L.held) { if (!hint || !hint.S.cols[hint.c]?.[hint.i] || Math.floor(idle * 2) !== hint.k) { hint = helpBot.best(); if (hint) hint.k = Math.floor(idle * 2); } } else hint = null;
    const ready = L.meter >= 1 && !L.active; $('power').classList.toggle('lit', ready); if (ready && !wasReady) fx('ready'); wasReady = ready;
  } else if (state === 'end' && (endT -= dt) < 0) { state = 'result'; open(result); }
  if (page?.shelf) shelf.update(dt, page.door);
  if (game) { p = progress(); if (state === 'play') { if (L.over || p.fail) finish(false); else if (p.done) finish(true); } }
  scene.draw(state === 'pause' ? 0 : dt, L, {
    board: !!game, dim: !!page && !!game, menu: !!page, hall: page?.hall, nh: page?.nh, nx: page?.nx, hud: game && state !== 'result' ? p : null, foe, who: game || page?.who ? L.world.villain : null, talk: state === 'result' || page?.talk === false ? null : talk[0], hint, fade,
    cursor: cursor && { c: cursor.c, y: L.held ? L.yOf(L.held) : cursor.y }, ready: state === 'play' && readyT > 0 && fade < 0.5 ? (readyT > 0.5 ? '¿Listo?' : '¡Ya!') : '',
    view: page?.view, touch: page ? drawPage : null,
  });
}

function finish(win) {
  L.release(); state = 'end'; endT = 1.6; game.win = win; hint = null; finale(win); setFast(false); talk = [{ who: 'foe', s: villainOf()[win ? 'lose' : 'win'], t: 99 }]; $('power').classList.remove('lit');
  setTension(0); scene.feel(win ? 'alegre' : 'susto', 99); scene.foeFeel(win ? 'susto' : 'alegre', 99);
  scene.pop(win ? '¡Bien!' : '¡Oh, no!', TW / 2, 130, 36);
  if (win && game.stage !== undefined) { game.first = !starsOf(game.stage); save.stars[game.stage] = Math.max(starsOf(game.stage), LV.indexOf(save.level) + 1); }
  const k = [game.goal, game.world, save.level].join(':');
  game.record = (game.goal === 'fin' || game.goal === 'reloj') && L.score > (save.best[k] || 0);
  if (game.record) save.best[k] = L.score;
  save.home += L.stats.launched; store();
}

// ------------------------------------------------------------ controles
const held = { on: false, id: null, at: [0, 0] }, T = $('touch');
const local = (e) => { const r = T.getBoundingClientRect(); return [(e.clientX - r.left) / scene.s, (e.clientY - r.top) / scene.s]; };
const hit = ([x, y]) => page?.items.find((b) => !b.off && x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 3);
T.addEventListener('pointerdown', (e) => {
  wake(); showFocus = false; const p = local(e);
  if (page) { down = hit(p) || null; return; }
  if (state !== 'play' || readyT > 0 || held.on) return;
  if (p[1] < 30) { usePower(); return; }
  held.on = true; held.id = e.pointerId; held.at = scene.toBoard(...p); cursor = null;
  try { T.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ }
  L.grab(...held.at);
});
T.addEventListener('pointermove', (e) => {
  if (!held.on || e.pointerId !== held.id || state !== 'play') return;
  const all = e.getCoalescedEvents?.() || []; for (const p of all.length ? all : [e]) { held.at = scene.toBoard(...local(p)); L.drag(...held.at); }
});
addEventListener('pointerup', (e) => {
  if (e.pointerId === held.id) { held.on = false; held.id = null; L.release(); }
  if (down) { const b = down; down = null; if (e.target === T && hit(local(e)) === b) press(b); }
});
addEventListener('pointercancel', (e) => { down = null; if (e.pointerId === held.id) { held.on = false; held.id = null; L.release(); } });
function press(b) { fx('ui'); b.act(); }

function usePower() { wake(); if (state === 'play' && readyT <= 0 && !L.usePower() && !L.active) shout('nilo', 'Da empujones en el aire para llenar el frasco.', 3); }
function setFast(on) { on = on && state === 'play'; if (L) L.fast = on; $('fast').classList.toggle('on', on); }
const fast = $('fast');
fast.addEventListener('pointerdown', (e) => { wake(); try { fast.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } setFast(true); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) fast.addEventListener(t, () => setFast(false));
$('power').addEventListener('pointerdown', usePower);
$('power').addEventListener('click', (e) => { if (!e.detail) usePower(); });
$('pause').addEventListener('click', () => { wake(); if (state === 'pause') resume(); else pause(); });
addEventListener('contextmenu', (e) => e.preventDefault());

let keyHeld = false;
addEventListener('keydown', (e) => {
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === 'Escape') { if (state === 'play') pause(); else if (state === 'pause') resume(); else if (page?.back) page.back(); return; }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (page) {
    if (d) { e.preventDefault(); const l = page.items.filter((b) => !b.off), i = Math.max(0, l.indexOf(page.items[focus])), n = showFocus ? (i + (d[0] || -d[1]) + l.length) % l.length : i; focus = page.items.indexOf(l[n]); showFocus = true; say(page.items[focus].say || page.items[focus].label); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(); if (page.items[focus] && !page.items[focus].off) press(page.items[focus]); }
    return;
  }
  if (state !== 'play' || readyT > 0) return;
  if (d) {
    e.preventDefault(); wake(); cursor ??= { c: Math.floor(L.W / 2), y: 2 };
    if (L.held) { L.drag(L.held.c + 0.5 + d[0], L.yOf(L.held) + 0.5 + d[1]); if (L.held) { cursor.c = L.held.c; cursor.y = Math.round(L.yOf(L.held)); } } else { cursor.c = Math.max(0, Math.min(L.W - 1, cursor.c + d[0])); cursor.y = Math.max(0, Math.min(10, cursor.y + d[1])); }
  } else if (e.key === ' ') { e.preventDefault(); if (!keyHeld && cursor) { keyHeld = true; L.grab(cursor.c + 0.5, cursor.y + 0.5); } } else if (e.key === 'Shift') setFast(true); else if (e.key.toLowerCase() === 'z') usePower();
});
addEventListener('keyup', (e) => { if (e.key === 'Shift') setFast(false); if (e.key === ' ' && keyHeld) { keyHeld = false; if (state === 'play') L.release(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => scene.layout(L.world), 60); });

// ------------------------------------------------------------ páginas de menú
// Una página: { items: [{ x, y, w, h, label, small, skin, act, off, draw }], paint(g), view(g, alto), hall, who, nx, nh, back }
function open(make, keep = false) { page = make(); if (!keep) { focus = 0; fade = 1; fx('page'); } focus = Math.min(focus, page.items.length - 1); }
function drawPage(g) {
  page.paint?.(g);
  page.items.forEach((b, i) => {
    const on = down === b, sel = showFocus && focus === i;
    if (b.draw) b.draw(g, on, sel); else button(g, b.x, b.y, b.w, b.h, b.label, { skin: b.off ? 'grey' : b.skin, small: b.small, down: on });
    if (sel) corners(g, b.x - 2, b.y - 2, b.w + 4, b.h + 5);
  });
}
function corners(g, x, y, w, h, c = Math.floor(scene.t * 4) % 2 ? '#ffffff' : '#ffe040') { g.fillStyle = c; for (const [a, b] of [[x, y], [x + w - 7, y], [x, y + h - 2], [x + w - 7, y + h - 2]]) g.fillRect(a, b, 7, 2); for (const [a, b] of [[x, y], [x + w - 2, y], [x, y + h - 7], [x + w - 2, y + h - 7]]) g.fillRect(a, b, 2, 7); }
const head = (g, s) => { panel(g, 0, 0, TW, 22, 'wood'); text(g, s, TW / 2 + 10, 8, { out: DARK, at: 'c', low: '#ffe0a0' }); };
const back = (act) => ({ x: 4, y: 3, w: 24, h: 16, label: '<', say: 'Volver', skin: 'red', act });
const woods = (g) => { g.fillStyle = '#583018'; g.fillRect(0, 0, TW, 256); g.fillStyle = '#683c20'; for (let y = 0; y < 256; y += 16) for (let x = 0; x < TW; x++) if ((x + (y >> 4) * 40) % 96 > 1) { g.fillRect(x, y + 1, 1, 14); } g.fillStyle = '#784828'; for (let y = 5; y < 256; y += 16) for (let x = (y * 13) % 50; x < TW; x += 57) g.fillRect(x, y, 26, 1); };

// Portada: el librero, cerrado
function title() {
  shelf.sel = null; shelf.k = 0;
  return { hall: true, shelf: true, door: false, items: [{ x: 0, y: 0, w: TW, h: 256, label: 'Abrir el librero', act: goLibrary, draw() {} }], nh: scene.VH > 190 ? 116 : 74, nx: scene.VH > 190 ? 34 : 56,
    paint(g) { shelf.draw(g); if (shelf.door < 0.05 && scene.t % 1.2 < 0.85) text(g, 'Toca para abrir', TW / 2, 238, { out: DARK, at: 'c', low: '#ffe040' }); },
    view(g, h) { const c = word('Géiser', h > 190 ? 48 : 34); g.drawImage(c, (TW - c.width) / 2 | 0, h > 190 ? 34 : -5); } };
}

// Biblioteca: un librero en 3D. Los libros se ven de canto; el que se toca sale, gira y enseña la tapa.
function goLibrary() { if (shelf.door < 0.5) fx('door'); shelf.drop(); idleAt(save.book); play('biblioteca'); open(library); }
function take(id) { if (save.book !== id) { save.book = id; store(); } scene.setWorld(WORLDS[id]); shelf.pick(id); preload(id); fx('pull'); open(library, true); focus = 0; }
function drop() { shelf.drop(); fx('page'); open(library, true); focus = BOOKS.indexOf(save.book); }
function openBook() { if (shelf.opening) return; fx('open'); shelf.open(goBook); }
function library() {
  const id = shelf.want ? shelf.sel : null, W = id && WORLDS[id], out = () => (shelf.want ? drop() : open(title)), none = () => {};
  const tools = [{ x: 22, y: 233, w: 70, h: 19, label: 'Ayuda', act: () => { how.i = 0; open(how); } }, { x: 100, y: 233, w: 70, h: 19, label: 'Ajustes', skin: 'grey', act: () => open(() => options()) }].map((b) => ({ ...b, draw(g, on) { if (shelf.door > 0.6) button(g, b.x, b.y, b.w, b.h, b.label, { skin: b.skin, down: on }); } }));
  return { hall: true, shelf: true, door: true, back: out, nx: -8, items: id ? [{ x: 36, y: 38, w: 120, h: 160, label: `${W.name}: abrir`, act: openBook, draw: none }, { x: 98, y: 230, w: 80, h: 22, label: 'Abrir', skin: 'red', act: openBook }, { x: 14, y: 230, w: 80, h: 22, label: 'Dejar', skin: 'grey', act: drop }, { x: 0, y: 22, w: TW, h: 206, label: 'Dejar en su sitio', act: drop, draw: none }]
    : [...BOOKS.map((b) => ({ ...spineRect(b), label: WORLDS[b].name, act: () => take(b), draw(g, on, sel) { if (on || sel) shelf.nudge = b; } })), ...tools],
  paint(g) { shelf.draw(g); shelf.nudge = null; if (shelf.door > 0.6) head(g, id ? W.short || W.name : 'Elige un libro'); },
  view(g, h) {
    const big = h > 190, x = big ? 14 : 80, w = big ? 164 : 109, V = id && wrap(big ? `Villano: ${RIVALS[W.villain].name}` : RIVALS[W.villain].name, w - 14), l = wrap(id ? W.name : 'Biblioteca de Nilo', w - 14), n = wrap(id ? (big || h > 150 ? W.note : '') : big || h > 118 ? 'Ocho cuentos sin final. Toca un lomo para sacar el libro.' : 'Toca un lomo para sacar el libro.', w - 14); let y = big ? 14 : 4;
    paper(g, x, y, w, l.length * 11 + n.length * 11 + (V ? V.length * 11 : 11) + 27); y += 8; for (const s of l) { text(g, s, x + 8, y, { col: '#a01830' }); y += 11; } if (id) text(g, W.by, x + 8, y + 1, { col: '#806040' }); y += id ? 14 : 5; for (const s of n) { text(g, s, x + 8, y, { col: '#403020' }); y += 11; }
for (const s of V || [`Estrellas: ${JOURNEY.reduce((a, _, i) => a + starsOf(i), 0)} de ${JOURNEY.length * 3}`]) { text(g, s, x + 8, y + (id ? 1 : 6), { col: '#603890' }); y += 11; } } };
}

// Libro abierto: la ilustración en una pantalla y los capítulos en la otra
function goBook() { Object.assign(shelf, { sel: save.book, want: true, k: 1, o: 1, door: 1, opening: null }); idleAt(save.book); play(save.book); open(book); }
function book() {
  const W = WORLDS[save.book], at = BOOKS.indexOf(save.book) * 3, best = (m) => save.best[[m, save.book, save.level].join(':')];
  const free = (goal) => () => start({ world: save.book, goal, time: goal === 'reloj' ? 120 : 0 });
  return { who: true, back: goLibrary, items: [back(goLibrary),
    ...[0, 1, 2].map((k) => { const i = at + k, off = !openTo(i); return { x: 8, y: 27 + k * 39, w: 176, h: 35, off, label: `Capítulo ${k + 1}: ${chapter(i, save.level).text}`, act: () => stage(i), draw(g, on) { const y = this.y + (on ? 1 : 0), now = i === next(); panel(g, 8, y, 176, 35, off ? 'grey' : now ? 'red' : 'green'); text(g, k === 2 ? 'Duelo final' : `Capítulo ${k + 1}`, 15, y + 5, { out: DARK, col: '#fff0a0' }); wrap(chapter(i, save.level).text, 164).slice(0, 2).forEach((s, j) => text(g, s, 15, y + 19 + j * 11, { out: DARK })); if (off) g.drawImage(lock(), 166, y + 3); else stars(g, 148, y + 3, starsOf(i)); } }; }),
    { x: 8, y: 159, w: 86, h: 28, label: 'Sin fin', act: free('fin') }, { x: 98, y: 159, w: 86, h: 28, label: 'Reloj 2:00', act: free('reloj') },
    ...row(204, 'Dificultad', LV.map((k) => [k, LEVELS[k].name]), save.level, (v) => { save.level = v; store(); open(book, true); }, { col: '#806040' })],
  paint(g) { paper(g, 0, 0, TW, 256); head(g, W.short || W.name); text(g, 'Páginas sueltas', 9, 147, { col: '#806040' }); for (const [m, x] of [['fin', 90], ['reloj', 180]]) text(g, best(m) ? String(best(m)) : '-', x, 191, { col: '#a01830', at: 'r' }); text(g, 'Récord', 9, 191, { col: '#806040' }); },
  view(g, h) { const s = LEVELS[save.level].note, q = RIVALS[W.villain].line, l = wrap(q, 162); paper(g, 4, 2, 184, l.length * 11 + 13); l.forEach((s, i) => text(g, s, 14, 9 + i * 11, { col: '#a01838' })); g.fillStyle = DARK; g.fillRect(140, l.length * 11 + 14, 7, 5); g.fillStyle = '#e8d0a0'; g.fillRect(141, l.length * 11 + 13, 5, 5); if (h > 190) { const n = [...wrap(W.note, 160), ...wrap(s, 160)]; panel(g, 8, 66, 176, n.length * 11 + 9); n.forEach((s, i) => text(g, s, 15, 72 + i * 11, { out: DARK })); } } };
}
const stage = (i) => start(chapter(i, save.level));

/** Fila con flechas para elegir entre varias opciones. */
function row(y, name, list, cur, set, ink = { out: DARK, col: '#ffe868' }) {
  const i = Math.max(0, list.findIndex(([k]) => k === cur)), go = (d) => set(list[(i + d + list.length) % list.length][0]);
  return [{ x: 10, y: y + 11, w: 26, h: 22, label: '<', say: `${name}: anterior`, act: () => go(-1) }, { x: 156, y: y + 11, w: 26, h: 22, label: '>', say: `${name}: siguiente`, act: () => go(1),
    draw(g, on) { text(g, name, 12, y, ink); panel(g, 38, y + 11, 116, 23); text(g, list[i][1], 96, y + 19, { out: DARK, at: 'c' }); button(g, this.x, this.y, this.w, this.h, '>', { down: on }); } }];
}
const names = (o) => Object.entries(o).map(([k, v]) => [k, v.name]);

function options(from = 'home') {
  const re = () => { Object.assign(sound, { fx: save.fx, music: save.music }); volume(); store(); if (game) { L.free = save.free; L.power = save.power; } open(() => options(from), true); }, loud = [['no', 'Apagado'], ['bajo', 'Bajo'], ['medio', 'Medio'], ['alto', 'Alto']], set = (k) => (v) => { save[k] = v; re(); if (k === 'fx') fx('ready'); }, b = (k) => (v) => { save[k] = v === 'si'; re(); }, out = () => (from === 'pause' ? open(pauseMenu) : goLibrary());
  return { hall: from !== 'pause', talk: false, nh: 0, back: out, items: [back(out), ...row(30, 'Mover fichas', [['si', 'Todas direcciones'], ['no', 'Arriba y abajo']], save.free ? 'si' : 'no', b('free')), ...row(72, 'Poder', names(POWERS), save.power, (v) => { save.power = v; re(); }), ...row(114, 'Música', loud, save.music, set('music')), ...row(156, 'Efectos', loud, save.fx, set('fx')), { x: 36, y: 216, w: 120, h: 28, label: 'Listo', skin: 'red', act: out }],
    paint(g) { if (from !== 'pause') woods(g); head(g, 'Ajustes'); },
    view(g) { const l = [...wrap(save.free ? 'Más fácil: también cambias fichas de columna.' : 'Más reto: cada ficha se queda en su columna.', 176), ...wrap(`${POWERS[save.power].name}: ${POWERS[save.power].note}`, 176)]; panel(g, 2, 2, 188, l.length * 11 + 9); l.forEach((s, i) => text(g, s, 9, 8 + i * 11, { out: DARK })); } };
}

const HELP = [['oro', 'Junta tres iguales', 'Arrastra una ficha. Tres iguales, en fila o columna, se vuelven espuma y levantan todo lo que tienen encima.'], ['foam', 'Remata en el aire', 'Si el grupo pesa, sube un poco y se hunde. Junta otras tres dentro de él y cogerá más fuerza.'], ['lila', 'Encadena', 'Si un grupo aterriza y enciendes otro trío al momento, la cadena sigue y vale más.'], ['oro', 'No dejes que rebose', 'Una columna llena se pone roja. Vacíala antes de que se acabe el tiempo. La música te avisa.'], ['lila', 'Cuidado con el villano', 'Cada cierto tiempo hace trampa: sopla, congela, baraja o mancha de tinta. Antes siempre avisa con un grito.'], ['globo', 'Toca al pez globo', 'Se hincha y lanza tres columnas de golpe. El pulpo tiñe un tipo de ficha para igualarlo a otro.'], ['oro', 'Botones', 'Corriente: llegan más rápido. Poder: se llena con empujones. Teclado: flechas, espacio, mayúsculas y Z.']];
function how() {
  const i = how.i || 0, [k, t, s] = HELP[i], go = (d) => { how.i = (i + d + HELP.length) % HELP.length; open(how, true); };
  return { hall: true, nx: scene.VH > 190 ? 34 : 47, back: goLibrary, items: [back(goLibrary), { x: 10, y: 222, w: 40, h: 26, label: '<', say: 'Anterior', act: () => go(-1) }, { x: 142, y: 222, w: 40, h: 26, label: '>', say: 'Siguiente', act: () => go(1) }],
    paint(g) { woods(g); head(g, 'Cómo se juega'); panel(g, 56, 28, 80, 80, 'blue'); if (i === 4) g.drawImage(villain(74, WORLDS[save.book].villain, 'alegre', false), 59, 32); else g.drawImage(tile(k, scene.t % 2 < 1 ? 0 : 3), 66, 38 + Math.round(Math.sin(scene.t * 4) * 2), 60, 60); paper(g, 8, 114, 176, 100); text(g, t, 96, 123, { col: '#a01830', at: 'c' }); para(g, s, 17, 138, 158, INKY); text(g, `${i + 1} de ${HELP.length}`, 96, 232, { out: DARK, at: 'c' }); } };
}

function pause() { if (state !== 'play') return; L.release(); held.on = false; setFast(false); state = 'pause'; pauseMusic(true); page = pauseMenu(); focus = 0; }
function resume() { state = 'play'; page = null; pauseMusic(false); }
const again = () => start({ ...game });
const stack = (y, l) => l.map(([label, act, skin], i) => ({ x: 28, y: y + i * 32, w: 136, h: 27, label, act, skin }));
function pauseMenu() {
  return { back: resume, items: stack(92, [['Seguir', resume, 'red'], ['Empezar de nuevo', again], ['Ajustes', () => open(() => options('pause'))], ['Cerrar el libro', goBook, 'grey']]), paint(g) { const c = word('Pausa', 34); g.drawImage(c, (TW - c.width) / 2 | 0, 34); } };
}
function result() {
  const g0 = game, s = L.stats, i = g0.stage, more = i !== undefined && g0.win && i + 1 < JOURNEY.length, end = g0.win && i === JOURNEY.length - 1, V = villainOf();
  const title = end ? '¡Fin!' : g0.goal === 'fin' ? 'Rebosó' : g0.win ? (g0.goal === 'rival' ? '¡Victoria!' : g0.goal === 'reloj' ? '¡Tiempo!' : '¡Superado!') : g0.goal === 'rival' ? 'Derrota' : L.over ? 'Rebosó' : 'Sin tiempo';
  say(`${title} ${L.score} puntos`);
  const m = end ? `Los cuentos recuperan su final. Nilo ha devuelto ${save.home} dibujos a sus páginas.` : g0.record ? '¡Nuevo récord en este libro!' : V[g0.win ? 'lose' : 'win'];
  return { back: goBook, items: stack(156, [...(more ? [[(i + 1) % 3 ? 'Capítulo siguiente' : 'Libro siguiente', () => { save.book = JOURNEY[i + 1].world; store(); if ((i + 1) % 3) stage(i + 1); else goBook(); }, 'red']] : []), ['Otra vez', again, more ? 'blue' : 'red'], ['Cerrar el libro', goBook, 'grey']]),
    paint(g) { paper(g, 6, 40, 180, 106); text(g, `PUNTOS · ${LEVELS[save.level].name}`, 96, 50, { at: 'c', col: '#806040' }); text(g, String(L.score).padStart(7, '0'), 96, 66, { k: 2, out: DARK, at: 'c', low: '#ffd848' }); if (i !== undefined) stars(g, 81, 86, starsOf(i)); para(g, m, 18, 103, 156, { at: 'c', col: end || g0.record ? '#403020' : '#a01838' }); },
    view(g) { const c = word(title, 24); g.drawImage(c, (TW - c.width) / 2 | 0, 0); const y = 36, r = [['Devueltos', s.launched], ['Cadena', '×' + Math.max(1, s.chain)], ['Grupo', s.raft], ['Tiempo', clock(L.t)]]; panel(g, 2, y, 188, 31); r.forEach(([a, b], i) => { const x = i % 2 ? 100 : 8; text(g, a, x, y + 6 + (i >> 1) * 11, { out: DARK, col: '#88d8f8' }); text(g, b, x + 82, y + 6 + (i >> 1) * 11, { out: DARK, at: 'r' }); }); } };
}

idleAt(save.book); scene.layout(L.world); open(title); fade = 0;
requestAnimationFrame(frame);
if (location.hash === '#prueba') window.geiser = { get L() { return L; }, get foe() { return foe; }, get state() { return state; }, get page() { return page; }, get talk() { return talk; }, scene, start, stage, save, Bot, status, open: { title: () => open(title), library: goLibrary, book: goBook, how: () => open(how), options: () => open(() => options()) }, skip() { readyT = 0; } };
// el rótulo usa una letra de la web: se vuelve a hornear cuando llega
document.fonts?.load('40px "Titan One"').then(() => { word.clear(); }).catch(() => {});
