// Música y efectos sintetizados. Las melodías son originales y se generan a partir de un patrón por mundo.
let ctx = null, master, music, timer = 0, beat = 0, nextT = 0, song = null, tension = 0;
export const sound = { fx: true, music: true };
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

function note(freq, at, dur, type, vol, out, slide = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, at + dur);
  g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.03);
}
let noiseBuf;
function noise(at, dur, vol, from, to, out) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + dur + 0.02);
}

/** Hay que llamarla desde un toque o una tecla: el navegador no deja sonar nada antes. */
export function wake() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
      music = ctx.createGain(); music.gain.value = 0.5; music.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}

const SCALE = [0, 2, 4, 7, 9];
const FX = {
  grab: (t) => note(520, t, 0.05, 'sine', 0.12, master, 1.3),
  swap: (t) => note(300 + Math.random() * 40, t, 0.045, 'triangle', 0.13, master, 1.2),
  land: (t) => note(130, t, 0.07, 'sine', 0.09, master, 0.6),
  ignite: (t, n) => {
    const root = 60 + SCALE[(n - 1) % 5] + 12 * Math.floor((n - 1) / 5);
    noise(t, 0.55, 0.22, 300, 1800 + n * 300, master);
    [0, 4, 7, 12].forEach((k, i) => note(hz(root + k), t + i * 0.045, 0.28, 'triangle', 0.13, master));
  },
  launch: (t, n) => { for (let i = 0; i < Math.min(5, n); i++) note(hz(79 + SCALE[Math.floor(Math.random() * 5)]), t + i * 0.035, 0.12, 'sine', 0.08, master, 1.5); },
  touchdown: (t) => { note(95, t, 0.2, 'sine', 0.3, master, 0.5); noise(t, 0.12, 0.1, 500, 160, master); },
  special: (t) => [0, 5, 9, 14].forEach((k, i) => note(hz(64 + k), t + i * 0.05, 0.16, 'square', 0.05, master)),
  power: (t) => { noise(t, 0.9, 0.18, 200, 3000, master); [0, 4, 7, 11, 14].forEach((k, i) => note(hz(67 + k), t + i * 0.07, 0.4, 'sine', 0.13, master)); },
  ready: (t) => [0, 7, 12].forEach((k, i) => note(hz(76 + k), t + i * 0.08, 0.2, 'sine', 0.1, master)),
  alarm: (t) => { note(740, t, 0.09, 'square', 0.045, master); note(740, t + 0.13, 0.09, 'square', 0.045, master); },
  foam: (t) => noise(t, 0.3, 0.16, 900, 300, master),
  ui: (t) => note(620, t, 0.07, 'triangle', 0.14, master, 1.35),
  win: (t) => [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => note(hz(65 + k), t + i * 0.11, 0.35, 'triangle', 0.17, master)),
  lose: (t) => [12, 10, 7, 3, 0].forEach((k, i) => note(hz(53 + k), t + i * 0.17, 0.4, 'triangle', 0.17, master, 0.96)),
};
export function fx(name, n = 1) { if (ctx && sound.fx) FX[name]?.(ctx.currentTime + 0.005, n); }

const CHORDS = [[0, 5, 3, 4], [0, 3, 4, 0], [5, 3, 0, 4], [0, 2, 3, 4]];
const DEG = [0, 2, 4, 5, 7, 9, 11];
const deg = (d) => DEG[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

/** key: transporte del mundo; también elige patrón y tempo. */
export function play(key) {
  let s = (key + 9) * 7919;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5; i++) rnd();
  let d = 4;
  const lead = Array.from({ length: 32 }, (_, i) => { if (rnd() < (i % 2 ? 0.62 : 0.22)) return null; d = Math.max(1, Math.min(9, d + Math.round(rnd() * 4 - 2))); return d; });
  song = { root: 60 + key, bpm: 96 + Math.round(rnd() * 22), chords: CHORDS[Math.floor(rnd() * CHORDS.length)], lead };
  beat = 0; nextT = 0;
  if (!timer) timer = setInterval(tick, 60);
}
export function setTension(x) { tension = x; }
export function pauseMusic(p) { if (music) music.gain.setTargetAtTime(p ? 0.12 : 0.5, ctx.currentTime, 0.1); }

function tick() {
  if (!ctx || !song || !sound.music || ctx.state !== 'running' || document.hidden) { nextT = 0; return; }
  if (!nextT) nextT = ctx.currentTime + 0.05;
  while (nextT < ctx.currentTime + 0.16) {
    const i = beat % 64, chord = song.chords[Math.floor(i / 8) % 4], len = 30 / (song.bpm * (1 + tension * 0.28)), t = nextT, r = song.root;
    if (i % 4 === 0 || i % 8 === 3) note(hz(r - 24 + deg(chord + (i % 8 === 3 ? 4 : 0))), t, len * 1.7, 'triangle', 0.24, music);
    if (i % 2) for (const k of [0, 2, 4]) note(hz(r - 12 + deg(chord + k)), t, len * 0.8, 'sine', 0.055, music);
    const l = song.lead[i % 32];
    if (l !== null && (i < 48 || i % 2 === 0)) { note(hz(r + deg(l)), t, len * 1.7, 'square', 0.045, music); note(hz(r + 12 + deg(l)), t + len * 0.5, len * 0.7, 'square', 0.014, music); }
    noise(t, i % 4 === 2 ? 0.09 : 0.03, i % 4 === 2 ? 0.07 : 0.03, 5000, 7000, music);
    nextT += len; beat++;
  }
}
