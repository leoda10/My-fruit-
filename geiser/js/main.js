// Arranque, menús, partidas y controles de Géiser.
import { Logic } from './logic.js';
import { Bot } from './bot.js';
import { Scene, stamp } from './scene.js';
import { WORLDS, POWERS, RIVALS, JOURNEY, POWER_TIME } from './worlds.js';
import { wake, fx, play, setTension, pauseMusic, sound } from './audio.js';

const $ = (id) => document.getElementById(id), menu = $('menu'), hud = $('hud');
const fmt = (n) => Math.round(n).toLocaleString('es'), clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------ guardado
const KEY = 'geiser-1';
const save = { stage: 0, free: true, power: 'brio', world: 'laguna', mode: 'fin', rival: 'tenaza', best: {}, home: 0, fx: true, music: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* sin guardado */ }
if (!WORLDS[save.world]) save.world = 'laguna';
Object.assign(sound, { fx: save.fx, music: save.music });
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* sin guardado */ } };

// ------------------------------------------------------------ partida
const scene = new Scene($('sea'));
let L, demo = null, game = null, foe = null, foeBot = null, state = 'menu', helpBot = null, hint = null, idle = 0, cursor = null, endT = 0, wasReady = false, alarmT = 0;

function layout() { scene.layout(L.world, { menu: state === 'menu', duel: !!foe }); }

function attract() {
  const ids = Object.keys(WORLDS), w = WORLDS[ids[Math.min(ids.length - 1, Math.floor((JOURNEY.findIndex((s) => s.world === JOURNEY[Math.min(save.stage, JOURNEY.length - 1)].world) / JOURNEY.length) * ids.length))]];
  L = new Logic({ world: w, power: 'brio' }); demo = new Bot(L, 0.85);
  game = foe = foeBot = hint = cursor = null; state = 'menu'; hud.hidden = true;
  layout(); play(w.key);
}

/** cfg: { world, goal, n, time, rival, text, tip, stage } */
function start(cfg) {
  const world = WORLDS[cfg.world];
  L = new Logic({ world, free: save.free, power: save.power });
  helpBot = new Bot(L);
  foe = cfg.goal === 'rival' ? new Logic({ world, power: 'brio' }) : null;
  foeBot = foe && new Bot(foe, RIVALS[cfg.rival].think);
  demo = null; game = cfg; state = 'play'; hint = cursor = null; idle = 0; endT = 0; wasReady = false; keyHeld = false;
  hud.hidden = false; menu.replaceChildren(); menu.className = '';
  $('power').querySelector('span').textContent = POWERS[save.power].name;
  setFast(false); tip(cfg.tip || '', 7);
  scene.parts = []; scene.fly = []; scene.pops = []; scene.moodT = 0;
  layout(); play(world.key); pauseMusic(false);
}

let tipT = 0;
function tip(text, s = 5) { $('tip').textContent = text; tipT = s; }

function progress() {
  const g = game, s = L.stats;
  if (g.goal === 'rival') return { text: `Contra ${RIVALS[g.rival].name}`, k: 0, done: foe.over };
  if (g.goal === 'fin') return { text: `Nivel ${L.level} · ${s.launched} devueltas`, k: (s.launched % 45) / 45 };
  if (g.goal === 'reloj') return { text: `${clock(g.time - L.t)} · ${s.launched} devueltas`, k: L.t / g.time, done: L.t >= g.time };
  if (g.goal === 'survive') return { text: `Aguanta ${clock(g.n - L.t)}`, k: L.t / g.n, done: L.t >= g.n };
  const v = { launch: s.launched, boost: s.boosts, chain: s.chain, raft: s.raft }[g.goal], of = `${Math.min(v, g.n)} de ${g.n}`, name = { launch: `${of} devueltas`, boost: `${of} empujones`, chain: `Mejor cadena: ${of}`, raft: `Mayor grupo: ${of}` }[g.goal];
  return { text: `${name}${g.time ? ` · ${clock(g.time - L.t)}` : ''}`, k: v / g.n, done: v >= g.n, fail: g.time && L.t >= g.time };
}

function events(l, mine) {
  for (const e of l.drain()) {
    if (e.type === 'finish' && foe && e.foam) (mine ? foe : L).receive(e.foam);
    if (!mine) { if (e.type === 'finish' && e.foam > 3) { fx('foam'); scene.pop('¡Espuma!', scene.x + scene.w / 2, scene.y + scene.cell, 0.6); } continue; }
    scene.onEvent(e, l);
    if (state === 'menu') continue;
    if (e.type === 'ignite') { idle = 0; hint = null; }
    fx(e.type === 'dye' ? 'special' : e.type, e.boosts || e.blocks?.length || 1);
  }
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (state === 'pause') { scene.draw(0, L, { foe, foeId: game?.rival }); return; }
  if (state === 'menu') {
    L.update(dt); demo.update(dt); events(L, true);
    if (L.over || L.t > 150) attract();
  } else if (state === 'play') {
    if (held.on && L.held) L.drag(...held.at);
    L.update(dt); events(L, true);
    if (foe) { foe.update(dt); foeBot.update(dt); events(foe, false); }
    setTension(Math.min(1, L.alarm * 1.4));
    if ((alarmT -= dt) < 0 && L.alarm > 0) { fx('alarm'); alarmT = 1 - L.alarm * 0.6; }
    if ((tipT -= dt) < 0) $('tip').textContent = '';
    // en las dos primeras etapas, si no pasa nada en un rato, se enseña una jugada
    idle += dt;
    if (game.stage < 2 && idle > 3.5 && !L.held) { if (!hint || !hint.S.cols[hint.c]?.[hint.i] || Math.floor(idle * 2) !== hint.k) { hint = helpBot.best(); if (hint) hint.k = Math.floor(idle * 2); } } else hint = null;
    const p = progress();
    if (L.over || p.fail) finish(false); else if (p.done) finish(true);
    drawHud(p);
  } else if (state === 'end') { L.t += dt; if ((endT -= dt) < 0) { state = 'result'; result(); } }
  scene.draw(dt, L, { foe, foeId: game?.rival, cursor: cursor && { c: cursor.c, y: L.held ? L.yOf(L.held) : cursor.y }, hint });
}

function drawHud(p) {
  $('score').textContent = fmt(L.score);
  $('goal').textContent = p.text;
  $('bar').hidden = game.goal === 'rival';
  $('bar').firstElementChild.style.width = Math.min(100, p.k * 100) + '%';
  const b = $('power'), ready = L.meter >= 1 && !L.active;
  b.classList.toggle('ready', ready); b.classList.toggle('live', !!L.active);
  b.firstElementChild.style.transform = `scaleX(${L.active ? L.active.left / POWER_TIME : L.meter})`;
  if (ready && !wasReady) fx('ready');
  wasReady = ready;
}

function finish(win) {
  L.release(); state = 'end'; endT = 1.1; game.win = win; hint = null; setFast(false); $('tip').textContent = '';
  setTension(0); fx(win ? 'win' : 'lose'); scene.feel(win ? 'alegre' : 'susto', 99);
  if (win && game.stage !== undefined) save.stage = Math.max(save.stage, game.stage + 1);
  const k = game.goal + ':' + game.world;
  game.record = (game.goal === 'fin' || game.goal === 'reloj') && L.score > (save.best[k] || 0);
  if (game.record) save.best[k] = L.score;
  save.home += L.stats.launched; store();
}

// ------------------------------------------------------------ controles
const held = { on: false, id: null, at: [0, 0] };
const toBoard = (e) => [(e.clientX - scene.x) / scene.cell, (scene.y + scene.h - e.clientY) / scene.cell];
const sea = $('sea');
sea.addEventListener('pointerdown', (e) => {
  wake();
  if (state !== 'play' || held.on) return;
  held.on = true; held.id = e.pointerId; held.at = toBoard(e); cursor = null;
  try { sea.setPointerCapture(e.pointerId); } catch { /* puntero ya suelto */ }
  L.grab(...held.at);
});
sea.addEventListener('pointermove', (e) => {
  if (!held.on || e.pointerId !== held.id || state !== 'play') return;
  for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { held.at = toBoard(p); L.drag(...held.at); }
});
for (const t of ['pointerup', 'pointercancel']) sea.addEventListener(t, (e) => { if (e.pointerId === held.id) { held.on = false; held.id = null; L.release(); } });

function setFast(on) { if (L) L.fast = on; $('fast').classList.toggle('on', on); }
const fast = $('fast');
fast.addEventListener('pointerdown', (e) => { wake(); fast.setPointerCapture(e.pointerId); setFast(true); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) fast.addEventListener(t, () => setFast(false));
$('power').addEventListener('pointerdown', () => { wake(); if (state === 'play' && !L.usePower() && !L.active) tip('Encadena empujones para llenar el frasco.', 2.5); });
$('power').addEventListener('click', (e) => { if (!e.detail && state === 'play') L.usePower(); });
$('pause').addEventListener('click', pause);
addEventListener('contextmenu', (e) => e.preventDefault());

let keyHeld = false;
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (state === 'play') pause(); else if (state === 'pause') resume(); return; }
  if (state !== 'play') return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (d) {
    e.preventDefault(); wake(); cursor ??= { c: Math.floor(L.W / 2), y: 2 };
    if (L.held) { L.drag(L.held.c + 0.5 + d[0], L.yOf(L.held) + 0.5 + d[1]); if (L.held) { cursor.c = L.held.c; cursor.y = Math.round(L.yOf(L.held)); } } else { cursor.c = Math.max(0, Math.min(L.W - 1, cursor.c + d[0])); cursor.y = Math.max(0, Math.min(10, cursor.y + d[1])); }
  } else if (e.key === ' ' && !e.target.closest?.('button')) { e.preventDefault(); if (!keyHeld && cursor) { keyHeld = true; L.grab(cursor.c + 0.5, cursor.y + 0.5); } } else if (e.key === 'Shift') setFast(true);
  else if (e.key.toLowerCase() === 'z') L.usePower();
});
addEventListener('keyup', (e) => { if (e.key === 'Shift') setFast(false); if (e.key === ' ' && keyHeld) { keyHeld = false; if (state === 'play') L.release(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') pause(); });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(layout, 80); });

// ------------------------------------------------------------ menús
const X = '<button class="x" data-do="home" aria-label="Volver"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
let actions = {};
menu.addEventListener('click', (e) => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; wake(); fx('ui'); const [k, ...a] = b.dataset.do.split(' '); actions[k]?.(...a); });
function show(html, acts, dim = true) {
  menu.className = dim ? 'dim' : ''; menu.innerHTML = html; actions = { home, ...acts };
  for (const c of menu.querySelectorAll('canvas[data-k]')) { c.width = c.height = 160; stamp(c, c.dataset.k, 'r' in c.dataset); }
}

function home() {
  if (state !== 'menu') { attract(); pauseMusic(false); }
  const done = save.stage >= JOURNEY.length;
  show(`<section class="home"><header><h1>Géiser</h1><p>La resaca se ha tragado a las criaturas de la laguna. Junta tres iguales y mándalas a casa a chorros.</p></header>
    <nav class="list"><button class="go main" data-do="journey">${save.stage && !done ? 'Seguir el viaje' : 'Viaje'}<small>${done ? 'Completado' : `Etapa ${save.stage + 1} de ${JOURNEY.length}`}</small></button>
    <button class="go" data-do="setup">Partida libre<small>8 mundos y duelos</small></button>
    <div class="two"><button class="go" data-do="how">Cómo se juega</button><button class="go" data-do="options">Ajustes</button></div></nav></section>`, { journey, setup, how, options }, false);
}

function journey() {
  show(`<section class="card"><div class="top"><h2>Viaje</h2>${X}</div><div class="list">${JOURNEY.map((s, i) => `<button class="stage" style="--c1:${WORLDS[s.world].sea[i % 2]}" data-do="go ${i}" ${i > save.stage ? 'disabled' : ''}><b>${i + 1}</b><span>${s.text}<small>${WORLDS[s.world].name}</small></span>${i < save.stage ? '<em>Hecha</em>' : i === save.stage ? '<em>Jugar</em>' : ''}</button>`).join('')}</div></section>`, { go: (i) => stage(+i) });
  menu.querySelector(`[data-do="go ${Math.min(save.stage, 11)}"]`)?.scrollIntoView({ block: 'center' });
}
const stage = (i) => start({ ...JOURNEY[i], stage: i });

const pick = (name, list, cur, cls = '') => `<div class="opts ${cls}">${list.map(([k, label, css]) => `<button data-do="${name} ${k}" aria-pressed="${k === String(cur)}" ${css ? `style="--c1:${css}"` : ''}>${label}</button>`).join('')}</div>`;
const MODES = { fin: ['Sin fin', 'Cada vez llegan más rápido. ¿Hasta dónde aguantas?'], reloj: ['Contrarreloj', 'Dos minutos para sacar la mejor puntuación.'], rival: ['Duelo', 'Tus grupos mandan espuma al pozo del rival. Gana quien no rebose.'] };

function setup() {
  const set = (k) => (v) => { const y = menu.querySelector('.card').scrollTop; save[k] = v; store(); setup(); menu.querySelector('.card').scrollTop = y; }, best = save.best[save.mode + ':' + save.world];
  show(`<section class="card"><div class="top"><h2>Partida libre</h2>${X}</div>
    <fieldset><legend>Mundo</legend>${pick('world', Object.entries(WORLDS).map(([k, w]) => [k, w.name, w.sea[0]]), save.world, 'w')}<p class="note">${WORLDS[save.world].note}</p></fieldset>
    <fieldset><legend>Modo</legend>${pick('mode', Object.entries(MODES).map(([k, m]) => [k, m[0]]), save.mode)}<p class="note">${MODES[save.mode][1]}${best ? ` Tu récord: ${fmt(best)}.` : ''}</p></fieldset>
    ${save.mode === 'rival' ? `<fieldset><legend>Rival</legend>${pick('rival', Object.entries(RIVALS).map(([k, r]) => [k, r.name]), save.rival)}<p class="note">${RIVALS[save.rival].line}</p></fieldset>` : ''}
    <fieldset><legend>Poder</legend>${pick('power', Object.entries(POWERS).map(([k, p]) => [k, p.name]), save.power)}<p class="note">${POWERS[save.power].note}</p></fieldset>
    <button class="go main" style="width:100%" data-do="play">Jugar</button></section>`,
  { world: set('world'), mode: set('mode'), rival: set('rival'), power: set('power'), play: free });
}
const free = () => start({ world: save.world, goal: save.mode, time: save.mode === 'reloj' ? 120 : 0, rival: save.rival });

function options(back = 'home') {
  const again = (k, v) => { save[k] = v; Object.assign(sound, { fx: save.fx, music: save.music }); store(); options(back); }, yes = [['si', 'Sí'], ['no', 'No']];
  show(`<section class="card small"><div class="top"><h2>Ajustes</h2></div>
    <fieldset><legend>Mover criaturas</legend>${pick('free', [['si', 'En todas direcciones'], ['no', 'Solo arriba y abajo']], save.free ? 'si' : 'no')}<p class="note">${save.free ? 'Más fácil: también puedes cambiarlas de columna.' : 'Más reto: cada criatura se queda en su columna.'}</p></fieldset>
    <fieldset><legend>Poder del frasco</legend>${pick('power', Object.entries(POWERS).map(([k, p]) => [k, p.name]), save.power)}<p class="note">${POWERS[save.power].note}</p></fieldset>
    <fieldset><legend>Música</legend>${pick('music', yes, save.music ? 'si' : 'no')}</fieldset><fieldset><legend>Efectos</legend>${pick('fx', yes, save.fx ? 'si' : 'no')}</fieldset>
    <button class="go main" style="width:100%" data-do="back">Listo</button></section>`,
  { free: (v) => { again('free', v === 'si'); if (game) L.free = save.free; }, power: (v) => { again('power', v); if (game) { L.power = v; $('power').querySelector('span').textContent = POWERS[v].name; } }, music: (v) => again('music', v === 'si'), fx: (v) => again('fx', v === 'si'), back: () => (back === 'pause' ? pauseMenu() : home()) });
}

function how() {
  show(`<section class="card"><div class="top"><h2>Cómo se juega</h2>${X}</div><div class="how">
    ${[['coral', 'Junta tres iguales', 'Arrastra una criatura por el pozo. Tres iguales en fila o en columna se vuelven espuma y levantan todo lo que tienen encima.'],
    ['foam', 'Remata en el aire', 'Si el grupo pesa, sube un poco y vuelve a hundirse. Junta otras tres dentro de él mientras flota y cogerá más fuerza.'],
    ['estrella', 'Encadena', 'Si un grupo aterriza y enciendes otro trío al momento, la cadena sigue y vale más.'],
    ['erizo', 'No dejes que rebose', 'Una columna llena se pone roja. Vacíala antes de que se acabe el tiempo.'],
    ['globo', 'Toca al pez globo', 'Se hincha y lanza tres columnas de golpe.'],
    ['pulpo', 'Toca al pulpo', 'Tiñe un tipo de criatura para que sea igual que otro.']].map(([k, b, t]) => `<div><canvas data-k="${k}"></canvas><span><b>${b}</b>${t}</span></div>`).join('')}</div>
    <p>Mantén pulsado Corriente para que lleguen más rápido. Los empujones llenan el frasco de tu poder. Con teclado: flechas para moverte, espacio para agarrar, mayúsculas para Corriente y Z para el poder.</p>
    <button class="go main" style="width:100%" data-do="home">Entendido</button></section>`, {});
}

function pause() { if (state !== 'play') return; L.release(); held.on = false; setFast(false); state = 'pause'; pauseMusic(true); pauseMenu(); }
function resume() { state = 'play'; menu.replaceChildren(); menu.className = ''; pauseMusic(false); }
const again = () => (game.stage !== undefined ? stage(game.stage) : free());
function pauseMenu() {
  show(`<section class="card small"><h2>Pausa</h2><p>${game.text || `${MODES[game.goal][0]} en ${L.world.name}`}</p><div class="list"><button class="go main" data-do="resume">Seguir</button><button class="go" data-do="again">Empezar de nuevo</button><button class="go" data-do="options">Ajustes</button><button class="go" data-do="home">Salir al menú</button></div></section>`, { resume, again, options: () => options('pause') });
}

function result() {
  const g = game, s = L.stats, next = g.stage !== undefined && g.win && g.stage + 1 < JOURNEY.length, end = g.stage === JOURNEY.length - 1 && g.win;
  const title = end ? 'La laguna está en calma' : g.goal === 'fin' ? 'El pozo rebosó' : g.goal === 'reloj' ? (g.win ? 'Tiempo' : 'El pozo rebosó') : g.win ? (g.goal === 'rival' ? 'Has ganado' : 'Etapa superada') : g.goal === 'rival' ? `Gana ${RIVALS[g.rival].name}` : L.over ? 'El pozo rebosó' : 'Se acabó el tiempo';
  show(`<section class="card small"><h2>${title}</h2>${end ? `<p>Lucerna apaga su farol y el remolino se deshace. Nilo cuenta ${fmt(save.home)} criaturas de vuelta en casa.</p>` : g.record ? '<p>Es tu mejor puntuación en este mundo.</p>' : ''}<div class="big">${fmt(L.score)}</div>
    <dl><dt>Criaturas devueltas</dt><dd>${s.launched}</dd><dt>Mejor cadena</dt><dd>${s.chain}</dd><dt>Mayor grupo</dt><dd>${s.raft}</dd><dt>Tiempo</dt><dd>${clock(L.t)}</dd></dl>
    <div class="list">${next ? '<button class="go main" data-do="next">Siguiente etapa</button>' : ''}<button class="go ${next ? '' : 'main'}" data-do="again">Otra vez</button><button class="go" data-do="home">Menú</button></div></section>`, { again, next: () => stage(g.stage + 1) });
}

attract(); home();
requestAnimationFrame(frame);
document.fonts?.ready.then(() => layout());
if (location.hash === '#prueba') window.geiser = { get L() { return L; }, get foe() { return foe; }, get state() { return state; }, scene, start, save, Bot };
