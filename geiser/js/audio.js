// Música grabada con orquesta (musica/componer.py) y efectos con esos mismos instrumentos.
// Cada tema tiene tres versiones con los mismos compases: tranquila, tensa y desesperada. Se pasa de una a otra justo en la barra de compás.
import { PRE, FICHA, PASO, TOQUES } from './partitura.js';
export const VOLUMEN = { no: 0, bajo: 0.38, medio: 0.7, alto: 1.2 };
export const sound = { fx: 'medio', music: 'medio' };
const SUBE = [0.36, 0.6], RATE = 32000;   // tensión a la que entra cada versión · frecuencia a la que se guardan las grabaciones

let ctx = null, out, bus, jingleBus, fxBus, meter, timer = 0, noise = null;
const files = new Map();   // nombre -> promesa de AudioBuffer
let song = null, cur = null, tense = 0, paused = null, jingle = null, notes = null, chord = [2, 0], ticket = 0;

// ------------------------------------------------------------ grabaciones
function load(name) {
  if (!files.has(name)) files.set(name, (async () => {
    const r = await fetch(new URL(`../audio/${name}.mp3`, import.meta.url)); if (!r.ok) throw new Error(name); const data = await r.arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    return new Promise((ok, no) => new O(2, 1, RATE).decodeAudioData(data, ok, no));
  })().catch(() => { files.delete(name); return null; }));
  return files.get(name);
}
const levels = (id) => FICHA[id].compas.map((c, v) => (c ? v : -1)).filter((v) => v >= 0);
/** Va bajando un tema antes de que haga falta y suelta los que ya no suenan. */
export function preload(id) {
  if (sound.music === 'no' || !FICHA[id]) return; load(id + 0);
  for (const k of files.keys()) { const n = k.slice(0, -1); if (FICHA[n] && n !== id && n !== song && n !== 'biblioteca') files.delete(k); }
}

// ------------------------------------------------------------ música
const bar = (t = ctx.currentTime) => cur.bar + (t - cur.at) / FICHA[cur.id].compas[cur.v];
/** Hace sonar la versión v desde un compás, empezando en el instante `at`. */
function begin(id, v, buf, from, at, rise) {
  const f = FICHA[id], c = f.compas[v], s = ctx.createBufferSource(), g = ctx.createGain(), early = Math.min(0.06, rise); from %= f.compases;
  s.buffer = buf; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + f.compases * c; s.connect(g).connect(bus);
  g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, at - early); g.gain.linearRampToValueAtTime(1, at - early + rise); s.start(at - early, PRE + from * c - early);
  cur = { id, v, at, bar: from, s, g };
}
function end(x, at, fall) { if (!x) return; const p = x.g.gain, t = ctx.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.setValueAtTime(p.value, Math.max(t, at)); p.linearRampToValueAtTime(0, Math.max(t, at) + fall); x.s.stop(Math.max(t, at) + fall + 0.05); }
const want = () => { const v = cur.v, x = tense; return x > SUBE[1] - (v === 2 ? 0.16 : 0) ? 2 : x > SUBE[0] - (v >= 1 ? 0.15 : 0) ? 1 : 0; };
async function pump() {
  if (!cur || paused || ctx.state !== 'running') return;
  const f = FICHA[cur.id], here = bar(), v = want(); if (v === cur.v || !f.compas[v] || here < cur.bar + (v > cur.v ? 1 : 4) - 0.3) return;
  const next = Math.ceil(here + 0.02), at = cur.at + (next - cur.bar) * f.compas[cur.v]; if (at - ctx.currentTime > 0.25) return;
  const old = cur, buf = await load(cur.id + v); if (!buf || cur !== old || paused || at - ctx.currentTime < 0.02) return;
  begin(old.id, v, buf, next, at, 0.07); end(old, at - 0.05, v > old.v ? 0.12 : 0.6);
}
async function start(id, v = 0, from = 0, rise = 1.4) {
  const mine = ++ticket; if (!ctx || sound.music === 'no') return; const buf = await load(id + v); if (!buf || mine !== ticket || song !== id || paused || cur) return;
  begin(id, v, buf, from, ctx.currentTime + 0.12, rise); for (const k of levels(id)) load(id + k);
}
/** Pone un tema (si ya suena, lo deja seguir). */
export function play(id) { if (song === id && !paused) return; hush(0.3); if (song !== id) stopMusic(0.8); song = id; paused = null; tense = 0; preload(id); if (!cur) start(id); }
/** Apaga la música del todo. */
export function stopMusic(fall = 0.6) { ticket++; song = paused = null; if (cur) { end(cur, 0, fall); cur = null; } }
export function pauseMusic(on) {
  if (on && song && !paused) { paused = cur ? { v: cur.v, bar: Math.max(0, Math.floor(bar())) } : { v: 0, bar: 0 }; ticket++; if (cur) { end(cur, 0, 0.25); cur = null; } } else if (!on && paused) { const p = paused; paused = null; start(song, p.v, p.bar, 0.5); }
}
/** 0 = pozo tranquilo, 1 = a punto de rebosar. */
export function setTension(x) { tense = x; }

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
function now() { if (cur) { const f = FICHA[cur.id], b = ((bar() % f.compases) + f.compases) % f.compases; for (const [t, r, m] of f.acordes) if (t <= b + 0.02) chord = [r + (cur.v === 2 ? 1 : 0), m]; } return chord; }
const deg = (j, base = 60) => { const [r, m] = now(), T = [0, m ? 3 : 4, 7], o = Math.floor(j / 3); return base + ((r - base) % 12 + 12) % 12 + T[j - o * 3] + 12 * o; };
const run = (inst, list, gap, vol, len, base) => list.forEach((j, i) => note(inst, deg(j, base), vol, i * gap, len, (i / list.length - 0.5) * 0.5));
const seq = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i);
const FX = {
  grab: () => note('percusion', 77, 0.1, 0, 0.15), swap: () => note('percusion', 76, 0.07, 0, 0.12), stuck: () => note('percusion', 77, 0.2, 0, 0.2), land: () => note('percusion', 70, 0.05, 0, 0.1),
  ignite: (n) => { run('arpa', seq(4, Math.min(5, n - 1)), 0.05, 0.5, 0.9); if (n > 1) note('celesta', deg(3 + Math.min(4, n), 72), 0.4, 0.2, 1); air(0.12, 500, 2400, 0.35); },
  launch: (n) => run('celesta', seq(Math.min(4, n), 2), 0.06, 0.26, 0.7, 72), touchdown: () => { note('timbal', deg(0, 40), 0.26, 0, 0.7); air(0.08, 900, 300, 0.25); }, special: () => run('arpa', seq(7), 0.04, 0.42, 1),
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
export function status() { const d = new Float32Array(2048); meter?.getFloatTimeDomainData(d); return { song, version: cur?.v ?? null, compas: cur && ctx ? bar() : null, tense, paused: !!paused, remate: !!jingle, notas: !!notes, estado: ctx?.state, rms: Math.hypot(...d) / Math.sqrt(2048) }; }
