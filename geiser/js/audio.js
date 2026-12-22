// Música: grabaciones de orquestas de verdad (musica/grabaciones.py dice cuáles) y efectos con instrumentos que siguen su acorde y su pulso.
// Cada cuento tiene el tema de la calma y, cuando el pozo sube, el tema de su villano. El cambio entra justo en un pulso.
import { PRE, TEMAS, PASO, TOQUES } from './partitura.js';
export const VOLUMEN = { no: 0, bajo: 0.38, medio: 0.7, alto: 1.2 };
export const sound = { fx: 'medio', music: 'medio' };
const RATE = 32000;   // frecuencia a la que se guardan las grabaciones

let ctx = null, out, bus, jingleBus, fxBus, meter, timer = 0, noise = null;
const files = new Map();   // nombre -> promesa de AudioBuffer
let song = null, cur = null, tense = 0, magic = false, paused = null, jingle = null, notes = null, chord = [2, 0], ticket = 0, busy = false;
let memoria = {};   // por dónde iba cada tema del cuento, para retomarlo

// ------------------------------------------------------------ grabaciones
function load(name) {
  if (!files.has(name)) files.set(name, (async () => {
    const r = await fetch(new URL(`../audio/${name}.mp3`, import.meta.url)); if (!r.ok) throw new Error(name); const data = await r.arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    return new Promise((ok, no) => new O(2, 1, RATE).decodeAudioData(data, ok, no));
  })().catch(() => { files.delete(name); return null; }));
  return files.get(name);
}
const nombre = (id, v) => (v === 'magia' ? 'magia' : id + v), tema = (id, v) => (v === 'magia' ? TEMAS.magia[0] : TEMAS[id][v]);
/** Va bajando un tema antes de que haga falta y suelta los que ya no suenan. */
export function preload(id) {
  if (sound.music === 'no' || !TEMAS[id]) return; load(id + 0);
  for (const k of files.keys()) { const n = k.slice(0, -1); if (TEMAS[n] && n !== id && n !== song && n !== 'biblioteca') files.delete(k); }
}

// ------------------------------------------------------------ música
/** Por qué segundo del tema va. */
const donde = (x = cur, t = ctx.currentTime) => { const d = tema(x.id, x.v).dura; return (((x.pos + t - x.at) % d) + d) % d; };
/** El próximo pulso a partir de `margen` segundos: [cuánto falta, qué segundo del tema es]. */
function pulso(margen) { const T = tema(cur.id, cur.v), p = donde() + margen; let g = T.pulsos.find((q) => q >= p); if (g === undefined) g = T.dura + T.pulsos[0]; return [g - p + margen, g % T.dura]; }
/** Hace sonar la versión v desde el segundo `pos`, empezando en el instante `at`. */
function begin(id, v, buf, pos, at, rise) {
  const T = tema(id, v), s = ctx.createBufferSource(), g = ctx.createGain(), early = Math.max(0, Math.min(PRE - 0.05, rise * 0.6, at - ctx.currentTime));
  s.buffer = buf; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + T.dura; s.connect(g).connect(bus);
  g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, at - early); g.gain.linearRampToValueAtTime(1, at - early + rise); s.start(at - early, PRE + pos - early);
  cur = { id, v, at, pos, s, g };
}
function end(x, at, fall) { if (!x) return; const p = x.g.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setValueAtTime(p.value, Math.max(t, at)); p.linearRampToValueAtTime(0, Math.max(t, at) + fall); x.s.stop(Math.max(t, at) + fall + 0.05); }
/** Qué versión pide el pozo. Entra a esa tensión y no se va hasta que baja un buen trecho. */
function want() { if (magic) return 'magia'; let v = 0; TEMAS[cur.id].forEach((T, i) => { if (T && tense > T.entra - (cur.v >= i ? 0.17 : 0)) v = i; }); return v; }
async function pump() {
  if (!cur || paused || busy || ctx.state !== 'running') return; const v = want(); if (v === cur.v) return; const urge = v === 'magia' || cur.v === 'magia', sube = urge || v > cur.v; if (!urge && ctx.currentTime - cur.at < (sube ? 2.5 : 9)) return;
  busy = true; const old = cur, buf = await load(nombre(cur.id, v)); busy = false; if (!buf || cur !== old || paused || want() !== v) return;
  const [falta] = pulso(0.12); if (falta > 1.1 && !urge) return; const at = ctx.currentTime + (urge ? Math.min(falta, 0.35) : falta), T = tema(old.id, v), sigue = memoria[v] ?? 0, desde = v === 'magia' ? 0 : T.frases.reduce((a, b) => (Math.abs(b - sigue) < Math.abs(a - sigue) ? b : a), 0);
  memoria[old.v] = donde(old, at) % tema(old.id, old.v).dura; begin(old.id, v, buf, desde, at, sube ? 0.16 : 0.9); end(old, at - 0.05, sube ? 0.4 : 1.2);
  if (sube && !urge) { const n = 40 + ((T.acordes[0][1] - 40) % 12 + 12) % 12; for (let i = 0; i < 5; i++) note('timbal', n, 0.1 + i * 0.09, Math.max(0, falta - (4 - i) * 0.075), i < 4 ? 0.3 : 1.2); }   // redoble que trae al villano
}
async function start(id, v = 0, from = 0, rise = 1.4) {
  const mine = ++ticket; if (!ctx || sound.music === 'no') return; const buf = await load(nombre(id, v)); if (!buf || mine !== ticket || song !== id || paused || cur) return;
  begin(id, v, buf, from, ctx.currentTime + 0.12, rise); TEMAS[id].forEach((T, k) => T && load(id + k)); if (id !== 'biblioteca') load('magia');
}
/** Pone un tema (si ya suena, lo deja seguir). */
export function play(id) { if (song === id && !paused) return; hush(0.3); if (song !== id) stopMusic(0.8); song = id; paused = null; tense = 0; magic = false; memoria = {}; preload(id); if (!cur) start(id); }
/** Apaga la música del todo. */
export function stopMusic(fall = 0.6) { ticket++; song = paused = null; magic = false; if (cur) { end(cur, 0, fall); cur = null; } }
export function pauseMusic(on) {
  if (on && song && !paused) { paused = cur ? { v: cur.v, pos: donde() } : { v: 0, pos: 0 }; ticket++; if (cur) { end(cur, 0, 0.25); cur = null; } } else if (!on && paused) { const p = paused; paused = null; start(song, p.v, p.pos, 0.5); }
}
/** 0 = pozo tranquilo, 1 = a punto de rebosar. */
export function setTension(x) { tense = x; }
/** El rato de magia tiene su propio tema; al acabar, vuelve el del cuento por donde iba. */
export function setMagic(on) { magic = on; }

/** Se llama al cambiar el volumen en los ajustes. */
export function volume() {
  if (!ctx) return; const t = ctx.currentTime, m = VOLUMEN[sound.music], f = VOLUMEN[sound.fx];
  bus.gain.setTargetAtTime(m, t, 0.05); fxBus.gain.setTargetAtTime(f * 0.6, t, 0.05); jingleBus.gain.setTargetAtTime(Math.max(m, f), t, 0.05);
  if (!m && cur) { ticket++; end(cur, 0, 0.2); cur = null; } else if (m && song && !cur && !paused) start(song);
}

// ------------------------------------------------------------ remates
function hush(fall) { if (jingle) { end(jingle, 0, fall); jingle = null; } }
/** Fin del nivel: la música se apaga, suena un remate corto y después, silencio. */
export async function finale(win) {
  stopMusic(0.45); if (!ctx || (sound.music === 'no' && sound.fx === 'no')) return; hush(0.1); const mine = ticket, buf = await load(win ? 'gana' : 'pierde'); if (!buf || mine !== ticket) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g).connect(jingleBus); s.start(ctx.currentTime + 0.3); jingle = { s, g }; s.onended = () => { if (jingle?.s === s) jingle = null; };
}

// ------------------------------------------------------------ efectos
/** Corta «toques.mp3» en notas; busca el arranque exacto de cada una. */
async function cut() {
  const b = await load('toques'); if (!b) return; const d = b.getChannelData(0), r = b.sampleRate; notes = {};
  TOQUES.forEach(([inst, n], k) => { let i = Math.round(k * PASO * r); const stop = i + r * 0.4; while (i < stop && Math.abs(d[i]) < 0.02) i++; (notes[inst] ??= []).push({ n, at: Math.max(0, i / r - 0.004) }); }); notes.buf = b;
}
function note(inst, n, vol, wait = 0, len = 0.9, pan = 0) {
  if (!notes) return; const m = notes[inst].reduce((a, b) => (Math.abs(b.n - n) < Math.abs(a.n - n) ? b : a)), s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.005 + wait;
  s.buffer = notes.buf; s.playbackRate.value = inst === 'percusion' ? 1 : 2 ** ((n - m.n) / 12); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len); s.connect(g);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(fxBus); } else g.connect(fxBus); s.start(t, m.at, Math.min(1.45, len * s.playbackRate.value)); 
}
/** Papel, espuma y aire: ruido suave filtrado. */
function air(vol, from, to, len, wait = 0) {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + 0.005 + wait; s.buffer = noise; q.type = 'bandpass'; q.Q.value = 0.8; q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.linearRampToValueAtTime(0, t + len); s.connect(q).connect(g).connect(fxBus); s.start(t, Math.random() * 0.5, len + 0.02);
}
/** Los efectos usan el acorde que está sonando, para que nunca choquen con la música. */
function now() { if (cur) { const p = donde(); for (const [t, r, m] of tema(cur.id, cur.v).acordes) if (t <= p + 0.05) chord = [r, m]; } return chord; }
/** Y su pulso: devuelve [espera hasta el próximo cuarto de pulso, duración de ese cuarto]. Así cada jugada completa la melodía. */
function ritmo() { if (!cur) return [0, 0.06]; const T = tema(cur.id, cur.v), p = donde(); let i = T.pulsos.findIndex((q) => q > p); if (i < 0) i = 0; const b = T.pulsos[i], a = T.pulsos[i - 1] ?? b - T.pulso, d = clampa((b - a + T.dura) % T.dura || T.pulso); let q = d / 4; while (q < 0.05) q *= 2; while (q > 0.11) q /= 2; const e = q - (((p - a) % q) + q) % q; return [e > 0.09 ? 0 : e, q]; }
const clampa = (d) => Math.min(1.6, Math.max(0.2, d));
const deg = (j, base = 60) => { const [r, m] = now(), T = m === 2 ? [0, 7] : [0, m ? 3 : 4, 7], n = T.length, o = Math.floor(j / n); return base + ((r - base) % 12 + 12) % 12 + T[j - o * n] + 12 * (n === 2 && o > 2 ? 2 : o); };   // m = 2: sin tercera
const run = (inst, list, gap, vol, len, base, wait = 0) => list.forEach((j, i) => note(inst, deg(j, base), vol, wait + i * gap, len, (i / list.length - 0.5) * 0.5));
const seq = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i);
const FX = {
  grab: () => note('percusion', 77, 0.1, 0, 0.15), swap: () => note('percusion', 76, 0.07, 0, 0.12), stuck: () => note('percusion', 77, 0.2, 0, 0.2), land: () => note('percusion', 70, 0.05, 0, 0.1),
  ignite: (n) => { const [w, q] = ritmo(), c = Math.min(5, n - 1); run('arpa', seq(4, c), q, 0.5, 0.9, 60, w); note('celesta', deg(3 + c, 72), n > 1 ? 0.42 : 0.26, w + q * 4, 1.1); if (n > 1) run('glock', seq(Math.min(4, n), 2), q, 0.16, 1, 84, w + q * 4); air(0.12, 500, 2400, 0.35); },
  launch: (n) => { const [w, q] = ritmo(); run('celesta', seq(Math.min(5, 2 + (n >> 2)), 2), q, 0.26, 0.8, 72, w); }, touchdown: () => { note('timbal', deg(0, 40), 0.26, 0, 0.7); air(0.08, 900, 300, 0.25); }, special: () => run('arpa', seq(7), 0.04, 0.42, 1),
  power: () => { run('arpa', seq(10), 0.045, 0.45, 1.2, 48); run('celesta', seq(4, 3), 0.09, 0.3, 1, 72); }, powerEnd: () => run('arpa', seq(6).reverse(), 0.07, 0.34, 1.2, 60), arm: () => { note('percusion', 77, 0.3, 0, 0.2); note('glock', deg(2, 84), 0.3, 0.03, 0.8); },
  rocket: () => { note('timbal', deg(0, 40), 0.6, 0, 0.9); air(0.5, 300, 5200, 0.75); run('arpa', seq(12), 0.035, 0.45, 1, 48); run('glock', seq(4, 2), 0.09, 0.24, 1.2, 84); },
  ready: () => { note('glock', deg(1, 84), 0.26, 0, 0.9); note('glock', deg(2, 84), 0.26, 0.12, 1.1); },
  alarm: () => { note('timbal', deg(0, 40), 0.42, 0, 0.5); note('timbal', deg(0, 40), 0.28, 0.16, 0.6); }, foam: () => { air(0.3, 1800, 350, 0.5); note('fagot', deg(0, 40), 0.3, 0, 0.4); },
  ui: () => note('celesta', deg(2, 60), 0.26, 0, 0.7), page: () => { air(0.3, 1500, 4200, 0.16); air(0.22, 3600, 1300, 0.2, 0.12); }, pull: () => { air(0.22, 500, 1300, 0.3); note('arpa', deg(0, 60), 0.3, 0.12, 1); note('arpa', deg(2, 60), 0.3, 0.2, 1); },
  door: () => { air(0.16, 260, 700, 0.7); run('arpa', seq(8), 0.09, 0.3, 1.3, 48); }, open: () => { run('celesta', seq(6, 1), 0.06, 0.24, 1, 60); air(0.26, 1200, 3600, 0.3, 0.1); },
  warn: () => { const b = deg(0, 38); note('fagot', b, 0.5, 0, 0.25); note('fagot', b + 1, 0.5, 0.24, 0.25); note('fagot', b, 0.55, 0.48, 0.6); }, trick: () => { note('timbal', deg(0, 40), 0.55, 0, 0.9); note('trompa', deg(1, 48), 0.3, 0, 0.6); note('trompa', deg(1, 48) + 6, 0.24, 0, 0.6); air(0.2, 400, 1500, 0.4); },
};
export function fx(name, n = 1) { if (ctx && ctx.state === 'running' && sound.fx !== 'no') FX[name]?.(n); }

// ------------------------------------------------------------ encendido
/** El navegador no deja sonar nada hasta el primer toque o tecla. */
export function wake() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createDynamicsCompressor(); out.threshold.value = -12; out.ratio.value = 5; out.connect(ctx.destination); meter = ctx.createAnalyser(); meter.fftSize = 2048; out.connect(meter);
      [bus, fxBus, jingleBus] = [0, 0, 0].map(() => { const g = ctx.createGain(); g.gain.value = 0; g.connect(out); return g; }); volume(); cut(); load('gana'); load('pierde'); timer = setInterval(pump, 50);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  } catch { ctx = null; }
}
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

/** Solo para las pruebas. */
export function status() { const d = new Float32Array(2048); meter?.getFloatTimeDomainData(d); return { song, version: cur?.v ?? null, segundo: cur && ctx ? donde() : null, tense, magic, paused: !!paused, remate: !!jingle, notas: !!notes, estado: ctx?.state, rms: Math.hypot(...d) / Math.sqrt(2048) }; }
