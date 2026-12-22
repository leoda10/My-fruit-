// Arranque, menús, partidas y controles de Géiser. Los menús se dibujan dentro de las pantallas.
import { Logic } from './logic.js';
import { Bot } from './bot.js';
import { precarga } from './compania.js';
import { Scene, TW, TOP } from './scene.js';
import { text, para, word, panel, button, tile, wrap, DARK } from './pixel.js';
import { paper, stars, retrato } from './art.js';
import { Shelf } from './shelf.js';
import { WORLDS, BOOKS, RIVALS, LEVELS, JOURNEY, chapter } from './worlds.js';
import { Narrador, CUENTOS } from './cuentos.js';
import { wake, fx, play, preload, stopMusic, finale, setTension, setMagic, pauseMusic, volume, sound, status, VOLUMEN } from './audio.js';
import { CREDITOS, AUTOR } from './creditos.js';
import { TEMAS } from './partitura.js';

const $ = (id) => document.getElementById(id), INKY = { col: '#403020' };
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------ guardado
const KEY = 'geiser-2', LV = Object.keys(LEVELS);
const save = { stars: [], level: 'dificil', free: true, book: BOOKS[0], best: {}, home: 0, fx: 'medio', music: 'medio' };
try { const { free = true } = JSON.parse(localStorage.getItem('geiser-1')) || {}; Object.assign(save, { free }, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* sin guardado */ }
if (!WORLDS[save.book]) save.book = BOOKS[0];
if (!LEVELS[save.level]) save.level = 'dificil';
for (const k of ['fx', 'music']) if (!(save[k] in VOLUMEN)) save[k] = save[k] === false ? 'no' : 'medio';   // antes solo había sí o no
Object.assign(sound, { fx: save.fx, music: save.music });
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* sin guardado */ } };
const starsOf = (i) => save.stars[i] || 0;   // todos los capítulos están abiertos; las estrellas solo cuentan lo superado
const next = () => { const i = JOURNEY.findIndex((_, i) => !starsOf(i)); return i < 0 ? JOURNEY.length - 1 : i; };

// ------------------------------------------------------------ partida
const scene = new Scene($('view'), $('touch'));
let L, game = null, foe = null, foeBot = null, state = 'menu', helpBot = null, hint = null, idle = 0, cursor = null, endT = 0, alarmT = 0, readyT = 0, narra = null, sting = 0, fade = 0;
const shelf = new Shelf(); shelf.info = (id) => [0, 1, 2].filter((k) => starsOf(BOOKS.indexOf(id) * 3 + k)).length; shelf.pon(save.book);
let page = null, focus = 0, down = null, showFocus = false;   // página de menú abierta

/** Sale de la partida y deja el libro elegido sobre la mesa. */
function idleAt(id) {
  L = new Logic({ world: WORLDS[id] }); game = foe = foeBot = hint = cursor = null; state = 'menu'; narra = null; scene.reset(); scene.setWorld(L.world); setTension(0);
}

/** cfg: { world, goal, n, time, rival, text, tip, stage } */
function start(cfg) {
  const world = WORLDS[cfg.world], level = LEVELS[save.level], V = RIVALS[world.villain];
  L = new Logic({ world, free: save.free, level, trick: V.trick });
  helpBot = new Bot(L); foe = cfg.goal === 'rival' ? new Logic({ world, level }) : null; foeBot = foe && new Bot(foe, level.think);
  game = cfg; state = 'play'; hint = cursor = null; idle = sting = 0; keyHeld = false; readyT = 1.5; page = null; fade = 1; fx('page');
  setFast(false); game.avance = 0; game.dicho = {}; narra = new Narrador(world.id, chOf(cfg)); if (cfg.goal === 'rival') narra.di(V.line, 4, 'foe'); if (cfg.tip) narra.di(cfg.tip, 5.5, 'pista');
  scene.reset(); scene.setWorld(world); play(world.id); setTension(0); say(cfg.text || '');
}
const chOf = (g) => (g.stage === undefined ? null : g.stage % 3);   // capítulo del cuento; null en las páginas sueltas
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

/** Cómo va el cuento: avance de 0 a 1 (nunca baja), peligro y final. */
function obra(p) {
  const g = game, k = g.goal === 'rival' ? Math.min(0.95, L.stats.launched / 150 + foe.pressure * 0.4) : g.goal === 'fin' ? L.stats.launched / 200 : p.k, prisa = g.time && g.goal !== 'reloj' && g.time - L.t < 20 && k < 0.85 ? 0.5 : 0;
  g.avance = Math.max(g.avance, Math.min(1, k)); return { ch: chOf(g), k: g.avance, peligro: state === 'end' || state === 'result' ? 0 : Math.max(L.pressure, prisa), fin: g.win === undefined ? null : g.win || (g.goal === 'fin' && g.avance >= 1) ? 'gana' : 'pierde' };
}
/** El libro sobre la mesa: enseña hasta dónde se ha leído. */
const leido = (id) => { const i = BOOKS.indexOf(id) * 3, n = [0, 1, 2].filter((k) => starsOf(i + k)).length; return { menu: true, ch: null, amigos: Math.min(4, n * 2), final: n > 2, k: n / 3, peligro: 0 }; };

const AVISO = { cohete: '¡Un cohete! Tócalo dos veces y se lleva su columna.', globo: 'El pez globo: tócalo dos veces y levanta tres columnas.', pulpo: 'El pulpo: tócalo dos veces y tiñe un tipo de ficha.' };
function events(l, mine) {
  for (const e of l.drain()) {
    if (e.type === 'finish' && foe && e.foam) (mine ? foe : L).receive(e.foam);
    if (!mine) { if (e.type === 'finish' && e.foam > 3) { fx('foam'); scene.gesto('alegre'); if (sting <= 0) { sting = 9; narra.di(villainOf().hit, 2, 'foe', true); } scene.pop('¡Espuma!', TW / 2, TOP + 24, 22, ['#ffffff', '#a8d8e0', '#305868']); } continue; }
    scene.onEvent(e, l);
    if (state === 'menu') continue;
    if (e.type === 'ignite') { idle = 0; hint = null; }
    if (e.type === 'land' && AVISO[e.b.special] && !game.dicho[e.b.special]) { game.dicho[e.b.special] = 1; narra.di(AVISO[e.b.special], 4, 'pista', true); }
    if (e.type === 'arm') narra.di('¡Otra vez! Tócala de nuevo.', 1.2, 'pista', true);
    if (e.type === 'power') { say('Magia'); narra.di('¡Magia! Todo va lento y cada trío sale disparado.', 3.5, 'pista', true); }
    if (e.type === 'warn') { const V = Object.values(RIVALS).find((v) => v.trick === e.trick); sting = 6; narra.di(villainOf().hit, 2.4, 'foe', true); scene.pop(V?.cry || RIVALS.polilla.cry, TW / 2, TOP + 30, 26, ['#ffe0a0', '#f03050', '#500818']); }
    if (e.type === 'finish' && e.sent >= 18) { scene.gesto('susto'); if (sting <= 0) { sting = 9; narra.di(villainOf().hurt, 2, 'foe', true); } }
    fx(e.type === 'dye' ? 'special' : e.type, e.boosts || e.blocks?.length || 1);
  }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; fade = Math.max(0, fade - dt * 4);
  let p = null, o = null;
  if (state === 'play') {
    if (readyT > 0) { const b = readyT; readyT -= dt; if (b > 0.5 && readyT <= 0.5) fx('ready'); } else {
      if (held.on && L.held) L.drag(...held.at);
      L.update(dt); events(L, true);
      if (foe) { foe.update(dt); foeBot.update(dt); events(foe, false); }
      idle += dt;
    }
    // cuanto más lleno el pozo, más rápida y tensa la música
    setTension(Math.max(L.pressure, L.rush > 0 ? 0.75 : 0, L.ink > 0 ? 0.5 : 0)); setMagic(!!L.active); sting -= dt;
    if ((alarmT -= dt) < 0 && L.alarm > 0) { fx('alarm'); alarmT = 1 - L.alarm * 0.6; }
    // en las dos primeras etapas, si no pasa nada en un rato, se enseña una jugada
    if (game.stage < 2 && save.level !== 'pesadilla' && idle > 3.5 && !L.held) { if (!hint || !hint.S.cols[hint.c]?.[hint.i] || Math.floor(idle * 2) !== hint.k) { hint = helpBot.best(); if (hint) hint.k = Math.floor(idle * 2); } } else hint = null;
  } else if (state === 'end' && (endT -= dt) < 0) { state = 'result'; open(result); }
  if (page?.shelf) shelf.update(dt, page.door);
  if (game) { p = progress(); if (state === 'play') { if (L.over || p.fail) finish(false); else if (p.done) finish(true); } o = obra(p); if (state !== 'pause') { const s = scene.teatro.frase; if (s && game.win === undefined && (!narra.dice || narra.dice.quien === 'cuento')) narra.di(s, 2, 'cuento', true); narra.update(dt, o); } }
  scene.draw(state === 'pause' ? 0 : dt, L, {
    board: !!game, dim: !!page && !!game, menu: !!page, cuento: page?.cuento || (game ? L.world.id : 'biblioteca'), obra: page?.obra || o || {}, hud: game && state !== 'result' ? p : null, foe: state === 'result' ? null : foe, dice: page && state !== 'result' ? page.dice && { s: page.dice } : narra?.dice, hint, fade,
    cursor: cursor && { c: cursor.c, y: L.held ? L.yOf(L.held) : cursor.y }, ready: state === 'play' && readyT > 0 && fade < 0.5 ? (readyT > 0.5 ? '¿Listo?' : '¡Ya!') : '',
    base: page?.base, view: page?.view, touch: page ? drawPage : null,
  });
}

function finish(win) {
  L.release(); state = 'end'; endT = win ? (game.goal === 'rival' ? 4.6 : 3.2) : 2.8; game.win = win; hint = null; finale(win); setFast(false);
  setTension(0);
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
const hit = ([x, y]) => page?.items.find((b) => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 3);
T.addEventListener('pointerdown', (e) => {
  wake(); showFocus = false; const p = local(e);
  if (page) { down = hit(p) || null; if (page.shelf && page.door) tira = { id: e.pointerId, x: p[0], x0: p[0], va: false }; return; }
  if (state !== 'play' || readyT > 0 || held.on) return;
  held.on = true; held.id = e.pointerId; held.at = scene.toBoard(...p); cursor = null;
  try { T.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ }
  L.grab(...held.at);
});
T.addEventListener('pointermove', (e) => {
  if (tira && e.pointerId === tira.id) { const x = local(e)[0]; if (!tira.va && Math.abs(x - tira.x0) > 7) { tira.va = true; down = null; } if (tira.va) shelf.arrastra(x - tira.x); tira.x = x; return; }
  if (!held.on || e.pointerId !== held.id || state !== 'play') return;
  const all = e.getCoalescedEvents?.() || []; for (const p of all.length ? all : [e]) { held.at = scene.toBoard(...local(p)); L.drag(...held.at); }
});
let tira = null;   // el dedo que gira el corro de libros
const suelta = (e) => { if (tira && e.pointerId === tira.id) { if (tira.va) { const was = shelf.sel; shelf.suelta(); if (shelf.sel !== was) fx('pull'); } tira = null; } };
addEventListener('pointerup', (e) => {
  suelta(e);
  if (e.pointerId === held.id) { held.on = false; held.id = null; L.release(); }
  if (down) { const b = down; down = null; if (e.target === T && hit(local(e)) === b) press(b); }
});
addEventListener('pointercancel', (e) => { suelta(e); down = null; if (e.pointerId === held.id) { held.on = false; held.id = null; L.release(); } });
function press(b) { fx('ui'); b.act(); }

function setFast(on) { on = on && state === 'play'; if (L) L.fast = on; $('fast').classList.toggle('on', on); }
const fast = $('fast');
fast.addEventListener('pointerdown', (e) => { wake(); try { fast.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ } setFast(true); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) fast.addEventListener(t, () => setFast(false));
$('pause').addEventListener('click', () => { wake(); if (state === 'pause') resume(); else pause(); });
addEventListener('contextmenu', (e) => e.preventDefault());

let keyHeld = false;
addEventListener('keydown', (e) => {
  if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === 'Escape') { if (state === 'play') pause(); else if (state === 'pause') resume(); else if (page?.back) page.back(); return; }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (page) {
    if (d?.[0] && page.gira) { e.preventDefault(); wake(); page.gira(d[0]); return; }
    if (d) { e.preventDefault(); const n = page.items.length; if (showFocus) focus = (focus + (d[0] || -d[1]) + n) % n; showFocus = true; say(page.items[focus].say || page.items[focus].label); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wake(); if (page.items[focus]) press(page.items[focus]); }
    return;
  }
  if (state !== 'play' || readyT > 0) return;
  if (d) {
    e.preventDefault(); wake(); cursor ??= { c: Math.floor(L.W / 2), y: 2 };
    if (L.held) { L.drag(L.held.c + 0.5 + d[0], L.yOf(L.held) + 0.5 + d[1]); if (L.held) { cursor.c = L.held.c; cursor.y = Math.round(L.yOf(L.held)); } } else { cursor.c = Math.max(0, Math.min(L.W - 1, cursor.c + d[0])); cursor.y = Math.max(0, Math.min(10, cursor.y + d[1])); }
  } else if (e.key === ' ') { e.preventDefault(); if (!keyHeld && cursor) { keyHeld = true; L.grab(cursor.c + 0.5, cursor.y + 0.5); } } else if (e.key === 'Shift') setFast(true);
});
addEventListener('keyup', (e) => { if (e.key === 'Shift') setFast(false); if (e.key === ' ' && keyHeld) { keyHeld = false; if (state === 'play') L.release(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => scene.layout(L.world), 60); });

// ------------------------------------------------------------ páginas de menú
// Una página: { items: [{ x, y, w, h, label, small, skin, act, draw }], base(g, f): lo que va en 3D, paint(g), view(g, alto), cuento y obra (el teatrillo), dice, back }
function open(make, keep = false) { page = make(); if (!keep) { focus = 0; fade = 1; fx('page'); } focus = Math.min(focus, page.items.length - 1); }
function drawPage(g) {
  page.paint?.(g);
  page.items.forEach((b, i) => {
    const on = down === b, sel = showFocus && focus === i;
    if (b.draw) b.draw(g, on, sel); else button(g, b.x, b.y, b.w, b.h, b.label, { skin: b.skin, small: b.small, down: on });
    if (sel) corners(g, b.x - 2, b.y - 2, b.w + 4, b.h + 5);
  });
}
function corners(g, x, y, w, h, c = Math.floor(scene.t * 4) % 2 ? '#ffffff' : '#ffe040') { g.fillStyle = c; for (const [a, b] of [[x, y], [x + w - 7, y], [x, y + h - 2], [x + w - 7, y + h - 2]]) g.fillRect(a, b, 7, 2); for (const [a, b] of [[x, y], [x + w - 2, y], [x, y + h - 7], [x + w - 2, y + h - 7]]) g.fillRect(a, b, 2, 7); }
const head = (g, s, dx = 10) => { panel(g, 0, 0, TW, 22, 'wood'); text(g, s, TW / 2 + dx, 8, { out: DARK, at: 'c', low: '#ffe0a0' }); };
const back = (act) => ({ x: 4, y: 3, w: 24, h: 16, label: '<', say: 'Volver', skin: 'red', act });
const woods = (g) => { g.fillStyle = '#583018'; g.fillRect(0, 0, TW, 256); g.fillStyle = '#683c20'; for (let y = 0; y < 256; y += 16) for (let x = 0; x < TW; x++) if ((x + (y >> 4) * 40) % 96 > 1) { g.fillRect(x, y + 1, 1, 14); } g.fillStyle = '#784828'; for (let y = 5; y < 256; y += 16) for (let x = (y * 13) % 50; x < TW; x += 57) g.fillRect(x, y, 26, 1); };

// Portada: el librero, cerrado
function title() {
  return { obra: { baja: scene.VH > 190 ? 0 : 14 }, shelf: true, door: false, base: (g, f) => shelf.draw(g, f), items: [{ x: 0, y: 0, w: TW, h: 256, label: 'Abrir el librero', act: goLibrary, draw() {} }],
    paint(g) { if (shelf.door < 0.05 && scene.t % 1.2 < 0.85) text(g, 'Toca para abrir', TW / 2, 238, { out: DARK, at: 'c', low: '#ffe040' }); },
    view(g, h) { const c = word('Géiser', h > 190 ? 48 : 36); g.drawImage(c, (TW - c.width) / 2 | 0, h > 190 ? 24 : h > 130 ? 2 : -4); } };
}

// Biblioteca: se abren las puertas y los ocho libros flotan en corro. Flechas o arrastrar para girarlo; el de delante se abre.
function goLibrary() { if (shelf.door < 0.5) fx('door'); idleAt(save.book); if (!shelf.sal) shelf.pon(save.book); play('biblioteca'); open(library); }
shelf.elegido = (id) => { if (save.book !== id) { save.book = id; store(); } preload(id); precarga(id); const W = WORLDS[id]; say(`${W.name}, de ${W.by}`); };
function gira(d) { if (shelf.sal < 1) return; shelf.mueve(d); fx('pull'); }
function openBook() { shelf.open(goBook, () => { save.book = shelf.sel; store(); fx('open'); }); }
/** Flecha dorada a un lado del corro. */
function flecha(g, x, y, d, on) { panel(g, x, y, 22, 34, on ? 'red' : 'gold'); const X = x + 11 + d * 5 + (on ? 0 : Math.round(Math.sin(scene.t * 5)) * d); for (let i = 0; i < 11; i++) { const h = Math.ceil((i + 1) * 0.95) * 2; g.fillStyle = DARK; g.fillRect(X - d * i - (d > 0 ? 1 : 0), y + 17 - h / 2 - 1, 2, h + 2); } for (let i = 1; i < 10; i++) { const h = Math.ceil(i * 0.95) * 2; g.fillStyle = '#fffff0'; g.fillRect(X - d * i, y + 17 - h / 2, 1, h); } }
function library() {
  const out = () => open(title), sal = () => shelf.sal > 1.2 && !shelf.opening, lado = (d) => ({ x: d < 0 ? 0 : 158, y: 34, w: 34, h: 178, label: d < 0 ? 'Libro anterior' : 'Libro siguiente', act: () => gira(d), draw(g, on) { if (sal()) flecha(g, d < 0 ? 3 : TW - 25, 100, d, on); } });
  const boton = (x, w, label, skin, act) => ({ x, y: 231, w, h: 21, label, act, draw(g, on) { if (sal()) button(g, x, 231, w, 21, label, { skin, down: on }); } });
  return { shelf: true, door: true, gira, base: (g, f) => shelf.draw(g, f), back: out, get cuento() { return shelf.fijo; }, get obra() { return shelf.fijo && leido(shelf.fijo); }, get dice() { const id = shelf.fijo; return id ? `${WORLDS[id].by} · ${RIVALS[WORLDS[id].villain].name}` : shelf.sal > 0 ? 'Pasa los libros con las flechas y abre el que quieras.' : null; },
    items: [boton(66, 60, 'Abrir', 'red', openBook), lado(-1), lado(1), { x: 38, y: 34, w: 116, h: 178, label: 'Abrir este libro', act: openBook, draw() {} }, boton(5, 57, 'Ayuda', 'blue', () => { how.i = 0; open(how); }), boton(130, 57, 'Ajustes', 'grey', () => open(() => options()))],
    paint(g) { if (!sal()) return; const id = shelf.sel, W = WORLDS[id], i = BOOKS.indexOf(id); head(g, W.short || W.name, 0); BOOKS.forEach((_, k) => { const on = k === i, x = 96 + (k - 3.5) * 9; g.fillStyle = DARK; g.fillRect(x - 3, 217, 7, 7); g.fillStyle = on ? '#ffe040' : '#987048'; g.fillRect(x - 2, 218, 5, 5); if (on) { g.fillStyle = '#fffff0'; g.fillRect(x - 1, 219, 2, 2); } }); },
    view(g) { const id = shelf.fijo; scene.tira(g, id ? WORLDS[id].short || WORLDS[id].name : 'Biblioteca', id ? '' : `${JOURNEY.reduce((a, _, i) => a + starsOf(i), 0)}/${JOURNEY.length * 3}`); if (id) stars(g, 153, 3, shelf.info(id)); else stars(g, 116, 3, 1, 1); } };
}

// Libro abierto: la ilustración en una pantalla y los capítulos en la otra
function goBook() { shelf.pon(save.book, true); idleAt(save.book); play(save.book); open(book); }
function book() {
  const W = WORLDS[save.book], at = BOOKS.indexOf(save.book) * 3, best = (m) => save.best[[m, save.book, save.level].join(':')];
  const free = (goal) => () => start({ world: save.book, goal, time: goal === 'reloj' ? 120 : 0 });
  return { cuento: save.book, obra: leido(save.book), dice: W.note, back: goLibrary, items: [back(goLibrary),
    ...[0, 1, 2].map((k) => { const i = at + k; return { x: 8, y: 27 + k * 39, w: 176, h: 35, label: `Capítulo ${k + 1}: ${chapter(i, save.level).text}`, act: () => stage(i), draw(g, on) { const y = this.y + (on ? 1 : 0), now = i === next(); panel(g, 8, y, 176, 35, now ? 'red' : 'green'); text(g, k === 2 ? 'Duelo final' : `Capítulo ${k + 1}`, 15, y + 5, { out: DARK, col: '#fff0a0' }); wrap(chapter(i, save.level).text, 164).slice(0, 2).forEach((s, j) => text(g, s, 15, y + 19 + j * 11, { out: DARK })); stars(g, 148, y + 3, starsOf(i)); } }; }),
    { x: 8, y: 159, w: 86, h: 28, label: 'Sin fin', act: free('fin') }, { x: 98, y: 159, w: 86, h: 28, label: 'Reloj 2:00', act: free('reloj') },
    ...row(204, 'Dificultad', LV.map((k) => [k, LEVELS[k].name]), save.level, (v) => { save.level = v; store(); open(book, true); }, { col: '#806040' })],
  paint(g) { paper(g, 0, 0, TW, 256); head(g, W.short || W.name); text(g, 'Páginas sueltas', 9, 147, { col: '#806040' }); for (const [m, x] of [['fin', 90], ['reloj', 180]]) text(g, best(m) ? String(best(m)) : '-', x, 191, { col: '#a01830', at: 'r' }); text(g, 'Récord', 9, 191, { col: '#806040' }); },
  view(g) { scene.tira(g, 'Dificultad: ' + LEVELS[save.level].name); } };
}
const stage = (i) => start(chapter(i, save.level));

/** Fila con flechas para elegir entre varias opciones. */
function row(y, name, list, cur, set, ink = { out: DARK, col: '#ffe868' }) {
  const i = Math.max(0, list.findIndex(([k]) => k === cur)), go = (d) => set(list[(i + d + list.length) % list.length][0]);
  return [{ x: 10, y: y + 11, w: 26, h: 22, label: '<', say: `${name}: anterior`, act: () => go(-1) }, { x: 156, y: y + 11, w: 26, h: 22, label: '>', say: `${name}: siguiente`, act: () => go(1),
    draw(g, on) { text(g, name, 12, y, ink); panel(g, 38, y + 11, 116, 23); text(g, list[i][1], 96, y + 19, { out: DARK, at: 'c' }); button(g, this.x, this.y, this.w, this.h, '>', { down: on }); } }];
}

/** Las orquestas que tocan la música, cuento a cuento. */
let quien = 0;
function creditos(from) {
  const list = Object.keys(CREDITOS), id = list[quien % list.length], go = (d) => { quien = (quien + d + list.length) % list.length; open(() => creditos(from), true); if (from !== 'pause') play(TEMAS[list[quien]] && list[quien] !== 'magia' ? list[quien] : 'biblioteca'); }, out = () => { if (from !== 'pause') play('biblioteca'); open(() => options(from)); }, n = { biblioteca: 'Biblioteca', magia: 'Magia y finales' }[id] || WORLDS[id].short || WORLDS[id].name;
  return { cuento: from === 'pause' ? L.world.id : 'biblioteca', back: out, items: [back(out), { x: 10, y: 226, w: 40, h: 26, label: '<', say: 'Anterior', act: () => go(-1) }, { x: 142, y: 226, w: 40, h: 26, label: '>', say: 'Siguiente', act: () => go(1) }], view(g) { scene.tira(g, 'Quién toca'); },
    paint(g) { woods(g); head(g, 'Quién toca'); paper(g, 6, 27, 180, 194); text(g, n, 96, 34, { col: '#a01830', at: 'c' }); let y = 51; for (const [k, obra, lic] of CREDITOS[id]) { text(g, k, 14, y, { col: '#806040' }); y += 11; for (const l of wrap(obra + (lic ? ` · ${lic}` : ''), 164)) { text(g, l, 14, y, INKY); y += 10; } y += 5; } AUTOR.forEach((l, i) => text(g, l, 96, 172 + i * 11, { col: i ? '#806040' : '#285890', at: 'c' })); text(g, `${(quien % list.length) + 1} de ${list.length}`, 96, 236, { out: DARK, at: 'c' }); } };
}

function options(from = 'home') {
  const re = () => { Object.assign(sound, { fx: save.fx, music: save.music }); volume(); store(); if (game) L.free = save.free; open(() => options(from), true); }, loud = [['no', 'Apagado'], ['bajo', 'Bajo'], ['medio', 'Medio'], ['alto', 'Alto']], set = (k) => (v) => { save[k] = v; re(); if (k === 'fx') fx('ready'); }, b = (k) => (v) => { save[k] = v === 'si'; re(); }, out = () => (from === 'pause' ? open(pauseMenu) : goLibrary());
  return { cuento: from === 'pause' ? L.world.id : 'biblioteca', back: out, items: [back(out), ...row(40, 'Mover fichas', [['si', 'Todas direcciones'], ['no', 'Arriba y abajo']], save.free ? 'si' : 'no', b('free')), ...row(88, 'Música', loud, save.music, set('music')), ...row(136, 'Efectos', loud, save.fx, set('fx')), { x: 36, y: 184, w: 120, h: 24, label: 'Quién toca', skin: 'grey', act: () => open(() => creditos(from)) }, { x: 36, y: 216, w: 120, h: 28, label: 'Listo', skin: 'red', act: out }],
    paint(g) { if (from !== 'pause') woods(g); head(g, 'Ajustes'); },
    dice: `${save.free ? 'También cambias fichas de columna.' : 'Cada ficha se queda en su columna.'}`, view(g) { scene.tira(g, 'Ajustes'); } };
}

const HELP = [['oro', 'Junta tres iguales', 'Arrastra una ficha. Tres iguales, en fila o columna, se vuelven espuma y levantan todo lo que tienen encima.'], ['foam', 'Remata en el aire', 'Si el grupo pesa, sube un poco y se hunde. Junta otras tres dentro de él y cogerá más fuerza.'], ['lila', 'Encadena', 'Si un grupo aterriza y enciendes otro trío al momento, la cadena sigue y vale más.'], ['oro', 'No dejes que rebose', 'Una columna llena se pone roja. Vacíala antes de que se acabe el tiempo. La música te avisa.'], ['rosa', 'Mira el teatrillo', 'Si vas bien, llegan los amigos; si el pozo se llena, oscurece. Caperucita te mira jugar y lo vive contigo.'], ['lila', 'Cuidado con el villano', 'Cada cierto tiempo hace trampa: sopla, congela, baraja o mancha de tinta. Antes siempre avisa con un grito.'], ['barra', 'La barra mágica', 'Se llena a la izquierda juntando fichas. Llena, diez segundos de magia: todo va lento y cada trío sale disparado y vale más.'], ['cohete', 'El cohete', 'Tócalo dos veces seguidas: toda su columna vuela al cielo. Con un toque lo arrastras a la columna que quieras.'], ['globo', 'El pez globo y el pulpo', 'También con dos toques. El globo levanta tres columnas. El pulpo tiñe un tipo de ficha para igualarlo a otro.'], ['oro', 'Botones', 'Corriente: llegan más rápido. Teclado: flechas, espacio para coger y mayúsculas para la corriente.']];
const ENSAYO = [[0.1, 0], [0.35, 0], [0.7, 0], [0.3, 0.7], [0.8, 0], [0.4, 0.9], [0.5, 0], [0.6, 0], [0.7, 0], [0.8, 0]];   // avance y peligro que se enseñan en cada página
function how() {
  const i = how.i || 0, [k, t, s] = HELP[i], go = (d) => { how.i = (i + d + HELP.length) % HELP.length; open(how, true); };
  return { cuento: save.book, obra: { ch: null, k: ENSAYO[i][0], peligro: ENSAYO[i][1] }, view(g) { scene.tira(g, 'Cómo se juega', `${i + 1}/${HELP.length}`); }, back: goLibrary, items: [back(goLibrary), { x: 10, y: 222, w: 40, h: 26, label: '<', say: 'Anterior', act: () => go(-1) }, { x: 142, y: 222, w: 40, h: 26, label: '>', say: 'Siguiente', act: () => go(1) }],
    paint(g) { woods(g); head(g, 'Cómo se juega'); panel(g, 56, 28, 80, 80, 'blue'); if (i === 4) { g.drawImage(retrato(CUENTOS[save.book].heroe, 60, 'alegre'), 52, 42); g.drawImage(retrato(CUENTOS[save.book].amigos[0], 52, 'alegre'), 86, 50); } else if (i === 5) g.drawImage(retrato(WORLDS[save.book].villain, 76, 'rie'), 58, 30); else if (k === 'barra') scene.muestra(g, 90, 32); else g.drawImage(tile(k, scene.t % 2 < 1 ? 0 : 3), 66, 38 + Math.round(Math.sin(scene.t * 4) * 2), 60, 60); paper(g, 8, 114, 176, 100); text(g, t, 96, 123, { col: '#a01830', at: 'c' }); para(g, s, 17, 138, 158, INKY); text(g, `${i + 1} de ${HELP.length}`, 96, 232, { out: DARK, at: 'c' }); } };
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
  const m = end ? `Los ocho cuentos ya tienen final. Has devuelto ${save.home} dibujos a sus páginas.` : g0.record ? '¡Nuevo récord en este libro!' : `${V.name}: ${V[g0.win ? 'lose' : 'win']}`, r = [['Devueltos', s.launched], ['Cadena', '×' + Math.max(1, s.chain)], ['Grupo', s.raft], ['Tiempo', clock(L.t)]];
  return { back: goBook, items: stack(158, [...(more ? [[(i + 1) % 3 ? 'Capítulo siguiente' : 'Libro siguiente', () => { save.book = JOURNEY[i + 1].world; store(); if ((i + 1) % 3) stage(i + 1); else goBook(); }, 'red']] : []), ['Otra vez', again, more ? 'blue' : 'red'], ['Cerrar el libro', goBook, 'grey']]),
    paint(g) { paper(g, 6, 12, 180, 138); text(g, `PUNTOS · ${LEVELS[save.level].name}`, 96, 21, { at: 'c', col: '#806040' }); text(g, String(L.score).padStart(7, '0'), 96, 36, { k: 2, out: DARK, at: 'c', low: '#ffd848' }); if (i !== undefined) stars(g, 79, 57, starsOf(i)); r.forEach(([a, b], j) => { const x = j % 2 ? 101 : 17, y = 77 + (j >> 1) * 13; text(g, a, x, y, { col: '#806040' }); text(g, b, x + 74, y, { col: '#403020', at: 'r' }); }); g.fillStyle = '#c8a878'; g.fillRect(17, 103, 158, 1); para(g, m, 17, 110, 158, { at: 'c', col: end || g0.record ? '#403020' : '#a01838' }); },
    view(g, h) { const ella = scene.teatro.cine && h < TW, c = word(title, h > 190 ? 34 : ella ? 21 : 26); g.drawImage(c, ella ? 1 : (TW - c.width) / 2 | 0, h > 190 ? 8 : -3); } };
}

idleAt(save.book); scene.layout(L.world); open(title); fade = 0;
requestAnimationFrame(frame); setTimeout(() => precarga(save.book), 1200);   // el cuento por donde se iba, para que esté listo al abrirlo
if (location.hash === '#prueba') window.geiser = { get L() { return L; }, get foe() { return foe; }, get state() { return state; }, get page() { return page; }, get narra() { return narra; }, scene, start, stage, save, Bot, status, shelf, open: { title: () => open(title), library: goLibrary, book: goBook, how: () => open(how), options: () => open(() => options()) }, skip() { readyT = 0; } };
// el rótulo usa una letra de la web: se vuelve a hornear cuando llega
document.fonts?.load('40px "Titan One"').then(() => { word.clear(); }).catch(() => {});
