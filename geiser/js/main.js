// Arranque, menús, partidas y controles de Géiser. Los menús se dibujan dentro de las pantallas.
import { Logic } from './logic.js';
import { Bot } from './bot.js';
import { Scene, TW, TOP } from './scene.js';
import { text, para, word, panel, button, tile, wrap, DARK, hex } from './pixel.js';
import { WORLDS, POWERS, RIVALS, JOURNEY } from './worlds.js';
import { wake, fx, play, setTension, pauseMusic, sound } from './audio.js';

const $ = (id) => document.getElementById(id), INKY = { col: '#403020' };
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------ guardado
const KEY = 'geiser-1';
const save = { stage: 0, free: true, power: 'brio', world: 'laguna', mode: 'fin', rival: 'tenaza', best: {}, home: 0, fx: true, music: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* sin guardado */ }
if (!WORLDS[save.world]) save.world = 'laguna';
Object.assign(sound, { fx: save.fx, music: save.music });
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* sin guardado */ } };

// ------------------------------------------------------------ partida
const scene = new Scene($('view'), $('touch'));
let L, demo = null, game = null, foe = null, foeBot = null, state = 'menu', helpBot = null, hint = null, idle = 0, cursor = null, endT = 0, wasReady = false, alarmT = 0, readyT = 0, tipText = '', tipT = 0, fade = 0;
let page = null, focus = 0, down = null, showFocus = false;   // página de menú abierta

function attract() {
  L = new Logic({ world: WORLDS[JOURNEY[Math.min(save.stage, JOURNEY.length - 1)].world], power: 'brio' }); demo = new Bot(L, 0.8);
  game = foe = foeBot = hint = cursor = null; state = 'menu'; tipText = ''; scene.reset(); scene.setWorld(L.world); play(L.world.key);
}

/** cfg: { world, goal, n, time, rival, text, tip, stage } */
function start(cfg) {
  const world = WORLDS[cfg.world];
  L = new Logic({ world, free: save.free, power: save.power });
  helpBot = new Bot(L); foe = cfg.goal === 'rival' ? new Logic({ world, power: 'brio' }) : null; foeBot = foe && new Bot(foe, RIVALS[cfg.rival].think);
  demo = null; game = cfg; state = 'play'; hint = cursor = null; idle = 0; wasReady = false; keyHeld = false; readyT = 1.5; page = null; fade = 1;
  setFast(false); tip(cfg.tip || '', 8); scene.reset(); scene.setWorld(world); play(world.key); pauseMusic(false); say(cfg.text || '');
}
function tip(s, t = 5) { tipText = s; tipT = t; }
function say(s) { $('live').textContent = s; }

function progress() {
  const g = game, s = L.stats, left = g.time ? clock(g.time - L.t) : clock(L.t);
  if (g.goal === 'rival') return { text: `Contra ${RIVALS[g.rival].name}`, k: null, right: clock(L.t), done: foe.over };
  if (g.goal === 'fin') return { text: `Nivel ${L.level} · ${s.launched} devueltas`, k: (s.launched % 45) / 45, right: clock(L.t) };
  if (g.goal === 'reloj') return { text: `${s.launched} devueltas`, k: L.t / g.time, right: left, done: L.t >= g.time };
  if (g.goal === 'survive') return { text: 'Aguanta sin rebosar', k: L.t / g.n, right: clock(g.n - L.t), done: L.t >= g.n };
  const v = { launch: s.launched, boost: s.boosts, chain: s.chain, raft: s.raft }[g.goal], of = `${Math.min(v, g.n)} de ${g.n}`;
  return { text: { launch: `${of} devueltas`, boost: `${of} empujones`, chain: `Mejor cadena: ${of}`, raft: `Mayor grupo: ${of}` }[g.goal], k: v / g.n, right: left, done: v >= g.n, fail: g.time && L.t >= g.time };
}

function events(l, mine) {
  for (const e of l.drain()) {
    if (e.type === 'finish' && foe && e.foam) (mine ? foe : L).receive(e.foam);
    if (!mine) { if (e.type === 'finish' && e.foam > 3) { fx('foam'); scene.pop('¡Espuma!', TW / 2, TOP + 24, 22, ['#ffffff', '#a8d8e0', '#305868']); } continue; }
    scene.onEvent(e, l);
    if (state === 'menu') continue;
    if (e.type === 'ignite') { idle = 0; hint = null; }
    fx(e.type === 'dye' ? 'special' : e.type, e.boosts || e.blocks?.length || 1);
  }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; fade = Math.max(0, fade - dt * 4);
  let p = null;
  if (state === 'menu') { if (page?.demo) { L.update(dt); demo.update(dt); events(L, true); if (L.over || L.t > 150) attract(); } } else if (state === 'play') {
    if (readyT > 0) { const b = readyT; readyT -= dt; if (b > 0.5 && readyT <= 0.5) fx('ready'); } else {
      if (held.on && L.held) L.drag(...held.at);
      L.update(dt); events(L, true);
      if (foe) { foe.update(dt); foeBot.update(dt); events(foe, false); }
      idle += dt;
    }
    setTension(Math.min(1, L.alarm * 1.4));
    if ((alarmT -= dt) < 0 && L.alarm > 0) { fx('alarm'); alarmT = 1 - L.alarm * 0.6; }
    if (tipText && (tipT -= dt) < 0) tipText = '';
    // en las dos primeras etapas, si no pasa nada en un rato, se enseña una jugada
    if (game.stage < 2 && idle > 3.5 && !L.held) { if (!hint || !hint.S.cols[hint.c]?.[hint.i] || Math.floor(idle * 2) !== hint.k) { hint = helpBot.best(); if (hint) hint.k = Math.floor(idle * 2); } } else hint = null;
    const ready = L.meter >= 1 && !L.active; $('power').classList.toggle('lit', ready); if (ready && !wasReady) fx('ready'); wasReady = ready;
  } else if (state === 'end' && (endT -= dt) < 0) { state = 'result'; open(result); }
  if (game) { p = progress(); if (state === 'play') { if (L.over || p.fail) finish(false); else if (p.done) finish(true); } }
  scene.draw(state === 'pause' ? 0 : dt, L, {
    board: !!game || !!page?.demo, dim: !!page && !page.demo && !!game, menu: !!page, hud: game && state !== 'result' ? p : null, foe, foeId: game?.rival, tip: tipText, hint, fade, nx: page?.nx,
    cursor: cursor && { c: cursor.c, y: L.held ? L.yOf(L.held) : cursor.y }, ready: state === 'play' && readyT > 0 && fade < 0.5 ? (readyT > 0.5 ? '¿Listo?' : '¡Ya!') : '',
    view: page?.view, touch: page ? drawPage : null,
  });
}

function finish(win) {
  L.release(); state = 'end'; endT = 1.6; game.win = win; hint = null; setFast(false); tipText = ''; $('power').classList.remove('lit');
  setTension(0); fx(win ? 'win' : 'lose'); scene.feel(win ? 'alegre' : 'susto', 99);
  scene.pop(win ? '¡Bien!' : '¡Oh, no!', TW / 2, 130, 36);
  if (win && game.stage !== undefined) save.stage = Math.max(save.stage, game.stage + 1);
  const k = game.goal + ':' + game.world;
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

function usePower() { wake(); if (state === 'play' && readyT <= 0 && !L.usePower() && !L.active) tip('Da empujones en el aire para llenar el frasco.', 3); }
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
// Una página: { items: [{ x, y, w, h, label, small, skin, act, off, draw }], paint(g), view(g, alto), demo, nx, back }
function open(make, keep = false) { page = make(); if (!keep) { focus = 0; fade = Math.max(fade, 0.7); } focus = Math.min(focus, page.items.length - 1); }
function drawPage(g) {
  page.paint?.(g);
  page.items.forEach((b, i) => {
    const on = down === b, sel = showFocus && focus === i;
    if (b.draw) b.draw(g, on, sel); else button(g, b.x, b.y, b.w, b.h, b.label, { skin: b.off ? 'grey' : b.skin, small: b.small, down: on });
    if (sel) g.drawImage(tile('pez', Math.floor(scene.t * 3) % 2 ? 3 : 0), Math.max(0, b.x - 16), b.y + b.h / 2 - 10 | 0);
  });
}
const head = (g, s) => { panel(g, 0, 0, TW, 22); text(g, s, TW / 2, 8, { out: DARK, at: 'c', col: '#ffffff', low: '#88e0ff' }); };
const back = (act = goHome) => ({ x: 4, y: 3, w: 24, h: 16, label: '<', say: 'Volver', skin: 'red', act });

function goHome() { attract(); pauseMusic(false); open(home); }
function home() {
  const done = save.stage >= JOURNEY.length, b = (y, label, act, o = {}) => ({ x: 24, y, w: 144, h: 26, label, act, ...o });
  return { demo: true, items: [
    b(116, save.stage && !done ? 'Seguir viaje' : 'Viaje', () => open(journey), { skin: 'red', small: done ? 'Completo' : `${save.stage + 1}/${JOURNEY.length}` }),
    b(147, 'Partida libre', () => open(setup), {}), b(178, 'Cómo se juega', () => { how.i = 0; open(how); }), b(209, 'Ajustes', () => open(options), { skin: 'grey' })],
  view(g, h) { const c = word('Géiser', h > 190 ? 48 : 36), y = h > 190 ? 22 : -2; g.drawImage(c, (TW - c.width) / 2 | 0, y + Math.round(Math.sin(scene.t * 2))); if (h > 190) { panel(g, 14, 94, 164, 40, 'sand'); para(g, 'Junta tres iguales y mándalas a la superficie a chorros.', 20, 101, 154, INKY); } } };
}

// Viaje: un descenso de la superficie al fondo
const spot = (i) => { const r = Math.floor(i / 3), c = i % 3; return [36 + (r % 2 ? 2 - c : c) * 60, 50 + r * 45]; };
let picked = 0;
function journey(first = true) {
  if (first) picked = Math.min(save.stage, JOURNEY.length - 1);
  const s = JOURNEY[picked], w = WORLDS[s.world]; scene.setWorld(w);
  return { back: goHome, items: [back(), ...JOURNEY.map((_, i) => { const [x, y] = spot(i); return { x: x - 13, y: y - 13, w: 26, h: 26, label: `Etapa ${i + 1}`, off: i > save.stage, act: () => { if (picked === i) stage(i); else { picked = i; open(() => journey(false), true); } },
    draw(g, on, sel) { const own = WORLDS[JOURNEY[i].world], now = i === picked, o = now && Math.floor(scene.t * 4) % 2 ? -1 : 0; button(g, x - 12, y - 12 + o, 24, 24, String(i + 1), { skin: i < save.stage ? 'gold' : i === save.stage ? 'red' : 'grey', down: on }); g.fillStyle = DARK; g.fillRect(x - 13, y + 14, 26, 5); g.fillStyle = hex(own.sea[0]); g.fillRect(x - 12, y + 15, 24, 3); if (now) { g.fillStyle = '#ffffff'; for (const [a, b, c, d] of [[-15, -15, 8, 2], [-15, -15, 2, 8], [7, -15, 8, 2], [13, -15, 2, 8], [-15, 20, 8, 2], [-15, 14, 2, 8], [7, 20, 8, 2], [13, 14, 2, 8]]) g.fillRect(x + a, y + b, c, d); } } }; }),
  { x: 36, y: 224, w: 120, h: 26, label: '¡Zambullirse!', skin: 'red', act: () => stage(picked) }],
  paint(g) { head(g, 'Viaje'); g.fillStyle = '#ffffff'; for (let i = 0; i < 11; i++) { const [a, b] = spot(i), [c, d] = spot(i + 1); for (let k = 0.2; k < 0.85; k += 0.12) { g.fillStyle = i < save.stage ? '#ffe868' : '#c0d8e0'; g.fillRect(a + (c - a) * k - 1 | 0, b + (d - b) * k - 1 | 0, 3, 3); } } },
  view(g, h) { const l = wrap(s.text, 176); panel(g, 2, 2, 188, 22 + l.length * 11); text(g, `Etapa ${picked + 1}`, 9, 8, { out: DARK, col: '#ffe868' }); text(g, w.name, 183, 8, { out: DARK, at: 'r', col: '#88e0ff' }); l.forEach((t, i) => text(g, t, 9, 21 + i * 11, { out: DARK })); if (h > 190) { const n = wrap(w.note, 152).length; panel(g, 16, 62, 164, n * 11 + 10, 'sand'); para(g, w.note, 22, 69, 152, INKY); } } };
}
const stage = (i) => start({ ...JOURNEY[i], stage: i });

const MODES = { fin: ['Sin fin', 'Cada vez llegan más rápido.'], reloj: ['Contrarreloj', 'Dos minutos para puntuar.'], rival: ['Duelo', 'Tus grupos mandan espuma al rival.'] };
/** Fila con flechas para elegir entre varias opciones. */
function row(y, name, list, cur, set) {
  const i = Math.max(0, list.findIndex(([k]) => k === cur)), go = (d) => set(list[(i + d + list.length) % list.length][0]);
  return [{ x: 10, y: y + 11, w: 26, h: 22, label: '<', say: `${name}: anterior`, act: () => go(-1) }, { x: 156, y: y + 11, w: 26, h: 22, label: '>', say: `${name}: siguiente`, act: () => go(1),
    draw(g, on) { text(g, name, 12, y, { out: DARK, col: '#ffe868' }); panel(g, 38, y + 11, 116, 23); text(g, list[i][1], 96, y + 19, { out: DARK, at: 'c' }); button(g, this.x, this.y, this.w, this.h, '>', { down: on }); } }];
}
const names = (o) => Object.entries(o).map(([k, v]) => [k, v.name || v[0]]);
function setup() {
  scene.setWorld(WORLDS[save.world]);
  const set = (k) => (v) => { save[k] = v; store(); open(setup, true); }, best = save.best[save.mode + ':' + save.world], w = WORLDS[save.world];
  const free = () => start({ world: save.world, goal: save.mode, time: save.mode === 'reloj' ? 120 : 0, rival: save.rival });
  return { back: goHome, items: [back(), ...row(30, 'Mundo', names(WORLDS), save.world, set('world')), ...row(72, 'Modo', names(MODES), save.mode, set('mode')), ...row(114, 'Poder', names(POWERS), save.power, set('power')), ...(save.mode === 'rival' ? row(156, 'Rival', names(RIVALS), save.rival, set('rival')) : []), { x: 36, y: 216, w: 120, h: 30, label: '¡Jugar!', skin: 'red', act: free }],
    paint(g) { head(g, 'Partida libre'); if (save.mode !== 'rival') { panel(g, 10, 160, 172, 34); text(g, 'Récord', 18, 173, { out: DARK, col: '#88d8f8' }); text(g, best ? String(best).padStart(7, '0') : '-------', 174, 173, { out: DARK, at: 'r', low: '#ffd848' }); } },
    view(g, h) { const l = [...wrap(w.note, 176), '', ...wrap((save.mode === 'rival' ? RIVALS[save.rival].line : MODES[save.mode][1]), 176)].filter((s, i) => s || h > 150); panel(g, 2, 2, 188, l.length * 11 + 20); text(g, w.name, 9, 8, { out: DARK, col: '#ffe868' }); l.forEach((s, i) => text(g, s, 9, 20 + i * 11, { out: DARK })); } };
}

function options(from = 'home') {
  const re = () => { Object.assign(sound, { fx: save.fx, music: save.music }); store(); if (game) { L.free = save.free; L.power = save.power; } open(() => options(from), true); }, yn = [['si', 'Sí'], ['no', 'No']], b = (k) => (v) => { save[k] = v === 'si'; re(); }, out = () => (from === 'pause' ? open(pauseMenu) : goHome());
  return { back: out, items: [back(out), ...row(30, 'Mover fichas', [['si', 'Todas direcciones'], ['no', 'Arriba y abajo']], save.free ? 'si' : 'no', b('free')), ...row(72, 'Poder', names(POWERS), save.power, (v) => { save.power = v; re(); }), ...row(114, 'Música', yn, save.music ? 'si' : 'no', b('music')), ...row(156, 'Efectos', yn, save.fx ? 'si' : 'no', b('fx')), { x: 36, y: 216, w: 120, h: 28, label: 'Listo', skin: 'red', act: out }],
    paint: (g) => head(g, 'Ajustes'),
    view(g) { const l = [...wrap(save.free ? 'Más fácil: también cambias fichas de columna.' : 'Más reto: cada ficha se queda en su columna.', 176), ...wrap(`${POWERS[save.power].name}: ${POWERS[save.power].note}`, 176)]; panel(g, 2, 2, 188, l.length * 11 + 9); l.forEach((s, i) => text(g, s, 9, 8 + i * 11, { out: DARK })); } };
}

const HELP = [['coral', 'Junta tres iguales', 'Arrastra una ficha. Tres iguales, en fila o columna, se vuelven espuma y levantan todo lo que tienen encima.'], ['foam', 'Remata en el aire', 'Si el grupo pesa, sube un poco y se hunde. Junta otras tres dentro de él y cogerá más fuerza.'], ['estrella', 'Encadena', 'Si un grupo aterriza y enciendes otro trío al momento, la cadena sigue y vale más.'], ['erizo', 'No dejes que rebose', 'Una columna llena se pone roja. Vacíala antes de que se acabe el tiempo.'], ['globo', 'Toca al pez globo', 'Se hincha y lanza tres columnas de golpe. El pulpo tiñe un tipo de ficha para igualarlo a otro.'], ['pez', 'Botones', 'Corriente: llegan más rápido. Poder: se llena con empujones. Teclado: flechas, espacio, mayúsculas y Z.']];
function how() {
  const i = how.i, [k, t, s] = HELP[i], go = (d) => { how.i = (i + d + HELP.length) % HELP.length; open(how, true); };
  return { back: goHome, items: [back(), { x: 10, y: 220, w: 40, h: 26, label: '<', say: 'Anterior', act: () => go(-1) }, { x: 142, y: 220, w: 40, h: 26, label: '>', say: 'Siguiente', act: () => go(1) }],
    paint(g) { head(g, 'Cómo se juega'); panel(g, 56, 32, 80, 80, 'blue'); g.drawImage(tile(k, scene.t % 2 < 1 ? 0 : 3), 66, 42 + Math.round(Math.sin(scene.t * 4) * 2), 60, 60); panel(g, 8, 120, 176, 92, 'sand'); text(g, t, 96, 128, { col: '#c02030', at: 'c' }); para(g, s, 16, 143, 160, INKY); text(g, `${i + 1} de ${HELP.length}`, 96, 230, { out: DARK, at: 'c' }); } };
}

function pause() { if (state !== 'play') return; L.release(); held.on = false; setFast(false); state = 'pause'; pauseMusic(true); open(pauseMenu); }
function resume() { state = 'play'; page = null; pauseMusic(false); }
const again = () => start({ ...game });
const stack = (y, l) => l.map(([label, act, skin], i) => ({ x: 28, y: y + i * 32, w: 136, h: 27, label, act, skin }));
function pauseMenu() {
  return { back: resume, items: stack(92, [['Seguir', resume, 'red'], ['Empezar de nuevo', again], ['Ajustes', () => open(() => options('pause'))], ['Salir al menú', goHome, 'grey']]), paint(g) { const c = word('Pausa', 34); g.drawImage(c, (TW - c.width) / 2 | 0, 34); } };
}
function result() {
  const g0 = game, s = L.stats, next = g0.stage !== undefined && g0.win && g0.stage + 1 < JOURNEY.length, end = g0.win && g0.stage === JOURNEY.length - 1;
  const title = end ? '¡Fin del viaje!' : g0.goal === 'fin' ? 'Rebosó' : g0.win ? (g0.goal === 'rival' ? '¡Victoria!' : g0.goal === 'reloj' ? '¡Tiempo!' : '¡Superada!') : g0.goal === 'rival' ? 'Derrota' : L.over ? 'Rebosó' : 'Sin tiempo';
  say(`${title} ${L.score} puntos`);
  const rows = [['Devueltas', s.launched], ['Mejor cadena', '×' + Math.max(1, s.chain)], ['Mayor grupo', s.raft], ['Tiempo', clock(L.t)]];
  return { back: goHome, items: stack(150, [...(next ? [['Siguiente etapa', () => stage(g0.stage + 1), 'red']] : []), ['Otra vez', again, next ? 'blue' : 'red'], ['Menú', goHome, 'grey']]),
    paint(g) { panel(g, 8, 52, 176, 86); text(g, 'PUNTOS', 96, 62, { out: DARK, at: 'c', col: '#88d8f8' }); text(g, String(L.score).padStart(7, '0'), 96, 78, { k: 2, out: DARK, at: 'c', low: '#ffd848' }); const m = end ? `Nilo cuenta ${save.home} criaturas en casa. La laguna está en calma.` : g0.record ? '¡Nuevo récord en este mundo!' : g0.win ? 'Nilo está orgulloso de ti.' : 'Nilo cree que puedes con ello.'; para(g, m, 16, 106, 160, { out: DARK, at: 'c', col: '#fff0a0' }); },
    view(g) { const c = word(title, 24); g.drawImage(c, (TW - c.width) / 2 | 0, 0); panel(g, 88, 38, 100, 53); rows.forEach(([a, b], i) => { text(g, a, 94, 44 + i * 11, { out: DARK, col: '#88d8f8' }); text(g, b, 182, 44 + i * 11, { out: DARK, at: 'r' }); }); } };
}

attract(); scene.layout(L.world); open(home);
requestAnimationFrame(frame);
if (location.hash === '#prueba') window.geiser = { get L() { return L; }, get foe() { return foe; }, get state() { return state; }, get page() { return page; }, scene, start, save, Bot, skip() { readyT = 0; } };
// el rótulo usa una letra de la web: se vuelve a hornear cuando llega
document.fonts?.load('40px "Titan One"').then(() => { word.clear(); }).catch(() => {});
