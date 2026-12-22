// Orquesta de bolsillo: instrumentos sintetizados una vez (cuerda pulsada, celesta, maderas, órgano…) y
// tocados como muestras, con sala y filtro suave. La música crece y se acelera con la tensión del pozo.
import { SONGS, parse } from './music.js';
export const sound = { fx: true, music: true };
const TAU = Math.PI * 2, SR = 22050, hz = (n) => 440 * 2 ** ((n - 69) / 12);

// ------------------------------------------------------------ instrumentos
// parciales: [múltiplo, volumen, segundos de caída]; o cuerda pulsada (Karplus-Strong)
const add = (len, atk, parts, { vib = 0, breath = 0, rel = 0.08 } = {}) => (d, f, sr) => {
  const n = d.length, V = new Float32Array(vib ? n : 0); for (let i = 0; i < V.length; i++) V[i] = vib * Math.min(1, (i / sr) * 2.5) * Math.sin((TAU * 5.2 * i) / sr);
  for (const [m, a, dec] of parts) { const w = (TAU * f * m) / sr, k = dec ? Math.exp(-1 / (dec * sr)) : 1; if (f * m > 9000) continue; if (vib) { for (let i = 0, e = a; i < n; i++, e *= k) d[i] += e * Math.sin(w * i + V[i] * m); continue; }
    const c = 2 * Math.cos(w); let y0 = 0, y1 = -Math.sin(w), y2; for (let i = 0, e = a; i < n; i++, e *= k) { d[i] += e * y0; y2 = c * y0 - y1; y1 = y0; y0 = y2; } }   // seno por recurrencia: mucho más barato
  let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (breath) { lp += 0.12 * (Math.random() * 2 - 1 - lp); d[i] += lp * breath; } d[i] *= Math.min(1, t / atk) * Math.min(1, (len - t) / rel); }
};
const string = (soft, damp) => (d, f, sr) => {
  const n = Math.max(2, Math.round(sr / f + 0.5)), b = new Float32Array(n); let l = 0;
  for (let i = 0; i < n; i++) { l += soft * (Math.random() * 2 - 1 - l); b[i] = l; } const avg = b.reduce((a, x) => a + x, 0) / n; for (let i = 0; i < n; i++) b[i] -= avg;
  for (let i = 0, p = 0; i < d.length; i++) { const q = (p + 1) % n; d[i] = b[p] * Math.min(1, (d.length - i) / 800); b[p] = damp * 0.5 * (b[p] + b[q]); p = q; }
  return sr / (n - 0.5) / f;   // cuánto se desvía de la nota pedida
};
const bow = (k, bright) => Array.from({ length: 8 }, (_, i) => [[(i + 1) * 0.9985, bright ** i / (i + 1) ** 0.6], [(i + 1) * 1.0015, bright ** i / (i + 1) ** 0.6]]).flat().map(([m, a]) => [m, a * k]);
const INST = { // [segundos, volumen, fábrica]
  pizz: [1.1, 0.95, string(0.32, 0.988)], arpa: [2.4, 0.8, string(0.24, 0.9975)], laud: [1.5, 0.8, string(0.5, 0.993)], bajo: [1.5, 1.0, string(0.12, 0.995)],
  celesta: [1.6, 0.6, add(1.6, 0.003, [[1, 1, 0.55], [2, 0.12, 0.4], [4, 0.28, 0.22], [8, 0.05, 0.08]])], glock: [1.4, 0.35, add(1.4, 0.002, [[1, 1, 0.5], [2.76, 0.25, 0.16], [5.4, 0.07, 0.06]])],
  flauta: [1.6, 0.6, add(1.6, 0.05, [[1, 1], [2, 0.22], [3, 0.06]], { vib: 0.05, breath: 0.1 })], clarinete: [1.6, 0.55, add(1.6, 0.03, [[1, 1], [3, 0.34], [5, 0.12], [7, 0.05]], { breath: 0.03 })],
  oboe: [2.4, 0.42, add(2.4, 0.045, [[1, 0.7], [2, 0.8], [3, 0.45], [4, 0.2], [5, 0.1], [6, 0.05]], { vib: 0.045 })], fagot: [1.2, 0.5, add(1.2, 0.03, [[1, 0.6], [2, 0.9], [3, 0.5], [4, 0.24], [5, 0.1]])],
  acordeon: [1.6, 0.34, add(1.6, 0.035, [[1, 0.8], [1.005, 0.7], [2, 0.5], [2.01, 0.4], [3, 0.28], [4, 0.18], [5, 0.08]])], trompeta: [1.2, 0.36, add(1.2, 0.022, [[1, 0.8], [2, 0.8], [3, 0.6], [4, 0.36], [5, 0.2], [6, 0.1]], { vib: 0.02 })],
  organo: [2.2, 0.36, add(2.2, 0.018, [[0.5, 0.45], [1, 0.9], [1.003, 0.4], [2, 0.55], [3, 0.16], [4, 0.28], [6, 0.06]])], cuerda: [3.2, 0.2, add(3.2, 0.14, bow(0.6, 0.74), { rel: 0.4 })], tremolo: [0.34, 0.24, add(0.34, 0.02, bow(0.6, 0.8), { rel: 0.12 })],
};
const HITS = {
  timbal: (t, r) => Math.sin(TAU * 74 * t + 5 * (1 - Math.exp(-t * 22))) * Math.exp(-t * 5.5) + r * 0.12 * Math.exp(-t * 60), bombo: (t, r) => Math.sin(TAU * 46 * t + 7 * (1 - Math.exp(-t * 30))) * Math.exp(-t * 9),
  caja: (t, r) => r * 0.42 * Math.exp(-t * 24) + Math.sin(TAU * 190 * t) * 0.3 * Math.exp(-t * 30), escoba: (t, r) => r * 0.3 * Math.exp(-t * 34), bloque: (t) => (Math.sin(TAU * 820 * t) + 0.4 * Math.sin(TAU * 1310 * t)) * Math.exp(-t * 60) * 0.5,
};

export class Orchestra {
  constructor(ctx) {
    this.ctx = ctx; this.buf = new Map();
    const out = ctx.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 4; out.connect(ctx.destination);
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 6200; soft.Q.value = 0.4; soft.connect(out);
    this.music = ctx.createGain(); this.music.gain.value = 0.55; this.trim = ctx.createGain(); this.music.connect(this.trim); this.trim.connect(soft); this.fx = ctx.createGain(); this.fx.gain.value = 0.6; this.fx.connect(soft);
    const room = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.5), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += 0.28 * (Math.random() * 2 - 1 - l); d[i] = l * Math.exp((-i / n) * 5.5) * Math.min(1, i / 300); } }
    room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.32; this.trim.connect(room); this.fx.connect(room); room.connect(wet).connect(soft);
    this.tense = 0; this.chord = { root: 38, tones: [0, 3, 7] };
  }
  sample(name, n) {
    const [len, vol, make] = INST[name], base = Math.round(n / 5) * 5, key = name + base;
    if (!this.buf.has(key)) { const b = this.ctx.createBuffer(1, Math.ceil(len * SR), SR), d = b.getChannelData(0), off = make(d, hz(base), SR) || 1; let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); for (let i = 0; i < d.length; i++) d[i] *= vol / (m || 1); this.buf.set(key, [b, off]); }
    const [b, off] = this.buf.get(key); return [b, 2 ** ((n - base) / 12) / off];
  }
  note(name, n, at, dur, vol, bus = this.music, pan = 0) {
    if (this.dry) { this.dry.set(name + Math.round(n / 5), [name, n]); return; }
    const [b, rate] = this.sample(name, n), s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    s.buffer = b; s.playbackRate.value = rate; p.pan.value = pan; const end = Math.min(at + dur, at + b.duration / rate);
    g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, Math.max(at, end - 0.01)); g.gain.setTargetAtTime(0, end, 0.05);
    s.connect(g).connect(p).connect(bus); s.start(at); s.stop(end + 0.4);
  }
  hit(name, at, vol, bus = this.music, rate = 1) {
    if (this.dry) return;
    if (!this.buf.has(name)) { const sr = this.ctx.sampleRate, b = this.ctx.createBuffer(1, Math.ceil(sr * 0.7), sr), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l += 0.5 * (Math.random() * 2 - 1 - l); d[i] = HITS[name](i / sr, l * 2) * 0.8; } this.buf.set(name, b); }
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.buf.get(name); s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(bus); s.start(at);
  }

  load(id) { this.song = SONGS[id]; this.trim.gain.value = this.song.vol; Object.assign(this, parse(this.song)); this.byStep = new Map(); for (const n of this.notes) this.byStep.set(n.at, n); this.step = 0; this.bar = (this.song.beats || 4) * 4; this.up = 0;
    // ensayo mudo: apunta qué muestras hará falta para poder prepararlas poco a poco, sin tirones
    this.dry = new Map(); const x = this.tense; this.first = 0;
    for (const t of this.song.calm ? [0] : [0, 0.8, 1]) { this.tense = t; for (let i = 0; i < this.steps; i++) this.play(0); this.first ||= this.dry.size; }
    this.queue = [...this.dry.values()]; this.dry = null; this.tense = x; this.step = this.up = this.done = 0;
  }
  /** Prepara muestras durante unos milisegundos. Devuelve si ya se puede empezar a tocar. */
  warm(ms = 8) { const end = performance.now() + ms; while (this.done < this.queue.length && performance.now() < end) this.sample(...this.queue[this.done++]); return this.done >= this.first; }
  /** Cuánto dura una semicorchea ahora mismo. Con mucha tensión, hasta un 60 % más rápido. */
  get tick() { const x = this.song.calm ? 0 : this.tense; return 15 / (this.song.bpm * (1 + x * 0.32 + Math.max(0, x - 0.7) * 0.95)); }

  /** Toca el paso actual en el instante t. Las capas entran a medida que sube la tensión. */
  play(t) {
    const S = this.song, i = this.step, x = S.calm ? 0 : this.tense, d = this.tick, in4 = i % 4, bar = i % this.bar, { root, tones } = (this.chord = this.beats[Math.floor(i / 4) % this.beats.length]);
    if (bar === 0) this.up = x > 0.82 ? 1 : 0;   // en apuros, todo sube medio tono
    const u = this.up, low = root + u, mid = tones.map((k) => low + 12 + k), st = S.style, n = this.byStep.get(i);
    if (n) {
      const long = n.len * d * (S.lead === 'pizz' || S.lead === 'celesta' ? 1.6 : 0.92);
      this.note(S.lead, n.n + u, t, Math.max(0.09, long), 0.62 + (in4 === 0 ? 0.08 : 0), this.music, -0.12);
      if (x > 0.3) this.note(S.color, n.n + u + (S.color === 'glock' ? 12 : 0), t, Math.max(0.09, n.len * d * 0.9), 0.2 + x * 0.22, this.music, 0.3);
      if (x > 0.62 && n.n > 56) this.note('tremolo', n.n + u - 12, t, Math.min(0.3, n.len * d), 0.3 + x * 0.3, this.music, 0.15);
    }
    // acompañamiento según el carácter de la pieza
    const bass = (k, v = 0.6, len = 3) => this.note('bajo', low + k, t, d * len, v), chord = (v, inst = 'pizz', len = 1.5) => mid.slice(0, 3).forEach((k, j) => this.note(inst, k + 12, t, d * len, v, this.music, 0.1 + j * 0.12));
    if (st === 'vals') { if (bar === 0) bass(0, 0.5, 11); if (bar === 4) mid.forEach((k) => this.note('arpa', k + 12, t, d * 8, 0.26, this.music, 0.2)); if (bar === 0 && i % 24 === 0) mid.slice(0, 3).forEach((k) => this.note('cuerda', k + 12, t, d * 23, 0.12)); } else if (st === 'arpegio') { if (in4 === 0 && bar % 8 === 0) bass(0, 0.6, 7); if (i % 2 === 0) { const a = [0, 1, 2, 1][(i / 2) % 4]; this.note('arpa', mid[a] + 12, t, d * 4, 0.3, this.music, 0.25); } if (bar === 0) mid.slice(0, 3).forEach((k) => this.note('cuerda', k + 12, t, d * 15, 0.16 + x * 0.16)); } else if (st === 'organo') { if (bar === 0) { this.note('organo', low, t, d * 14, 0.5); mid.slice(0, 3).forEach((k) => this.note('cuerda', k + 12, t, d * 15, 0.12 + x * 0.16)); } if (x > 0.25 && in4 === 0) bass(bar % 8 ? 7 : 0, 0.5); } else if (st === 'galope') { if (in4 === 0) bass(bar % 8 ? 7 : 0, 0.62, 2); if (in4 === 2 || (in4 === 3 && x > 0.2)) chord(0.2); } else if (st === 'marcha') { if (in4 === 0) bass(bar % 8 ? 7 : 0, 0.6, 2); if (in4 === 2) chord(0.24, 'laud'); if (x > 0.2 && in4 === 0) this.hit('escoba', t, 0.2); } else { if (in4 === 0) bass(bar % 8 ? (st === 'polca' ? -5 : 7) : 0, 0.62, 2); if (in4 === 2) chord(0.22); }
    // percusión y urgencia
    if (!S.calm) {
      if (st !== 'arpegio' && st !== 'organo' && in4 === 2) this.hit('escoba', t, 0.13 + x * 0.12);
      if (x > 0.35 && bar % 8 === 0) this.hit('bombo', t, 0.3 + x * 0.25);
      if (x > 0.45 && bar % 8 === 4) this.hit('caja', t, 0.16 + x * 0.16);
      if (x > 0.6 && i % 2 === 0) this.note('tremolo', low + 12 + (Math.floor(i / 2) % 4 === 3 ? 1 : 0), t, d * 1.8, 0.34, this.music, -0.3);
      if (x > 0.72) { if (in4 === 0) this.hit('timbal', t, 0.42, this.music, bar % 8 ? 1.33 : 1); if (in4 === 3) this.hit('timbal', t, 0.24, this.music, 1.33); }
      if (x > 0.84) { this.hit('caja', t, in4 === 0 ? 0.2 : 0.09); if (bar % 8 === 6) this.note('trompeta', low + 24 + tones[2], t, d * 1.6, 0.34, this.music, 0.35); }
    }
    this.step = (i + 1) % this.steps;
    return d;
  }

  /** Efectos afinados con el acorde que suena, para que nunca choquen con la música. */
  effect(name, n = 1) {
    const t = this.ctx.currentTime + 0.005, F = this.fx, { root, tones } = this.chord, k = (j) => root + 24 + tones[((j % tones.length) + tones.length) % tones.length] + 12 * Math.floor(j / tones.length), run = (inst, list, gap, v, len = 0.4) => list.forEach((j, i) => this.note(inst, k(j), t + i * gap, len, v, F));
    ({ grab: () => this.hit('bloque', t, 0.22, F, 1.3), swap: () => this.hit('bloque', t, 0.16, F, 0.95 + Math.random() * 0.12), stuck: () => this.hit('bloque', t, 0.3, F, 0.55), land: () => this.hit('bombo', t, 0.1, F, 1.7),
      ignite: () => { run('pizz', [0, 1, 2, 3].map((j) => j + Math.min(6, n - 1)), 0.045, 0.6); if (n > 1) this.note('glock', k(3 + Math.min(6, n)) + 12, t + 0.16, 0.7, 0.4, F); this.hit('escoba', t, 0.4, F, 0.5); this.hit('bombo', t, 0.35, F, 1.2); },
      launch: () => run('celesta', Array.from({ length: Math.min(4, n) }, (_, i) => 3 + i), 0.04, 0.2, 0.3), touchdown: () => this.hit('timbal', t, 0.3, F, 0.8), special: () => run('arpa', [0, 1, 2, 3, 4, 5], 0.035, 0.5), power: () => { run('arpa', [0, 1, 2, 3, 4, 5, 6, 7], 0.045, 0.55, 0.9); this.hit('timbal', t, 0.4, F); },
      ready: () => run('glock', [3, 5, 6], 0.09, 0.45, 0.6), alarm: () => { this.hit('timbal', t, 0.5, F, 1.5); this.hit('timbal', t + 0.13, 0.34, F, 1.5); }, foam: () => { this.hit('escoba', t, 0.5, F, 0.35); this.note('fagot', k(0) - 12, t, 0.25, 0.5, F); }, ui: () => { this.hit('bloque', t, 0.24, F, 1.1); this.note('arpa', k(3), t, 0.3, 0.3, F); }, page: () => { this.hit('escoba', t, 0.55, F, 0.3); this.hit('escoba', t + 0.09, 0.35, F, 0.45); },
      warn: () => { this.note('fagot', k(0) - 12, t, 0.2, 0.7, F); this.note('fagot', k(0) - 11, t + 0.2, 0.2, 0.7, F); this.note('fagot', k(0) - 12, t + 0.4, 0.35, 0.7, F); }, trick: () => { this.hit('timbal', t, 0.7, F, 0.8); this.hit('caja', t, 0.4, F, 0.7); run('trompeta', [2, 1, 0], 0.07, 0.4, 0.2); },
      win: () => { run('trompeta', [0, 1, 2, 3], 0.13, 0.5, 0.3); [3, 4, 5].forEach((j) => this.note('trompeta', k(j), t + 0.56, 0.9, 0.34, F)); this.hit('timbal', t + 0.56, 0.6, F); }, lose: () => { [0, -1, -2, -3].forEach((j, i) => this.note('fagot', 50 + j, t + i * 0.26, i === 3 ? 0.9 : 0.24, 0.7, F)); this.hit('timbal', t + 0.78, 0.5, F, 0.7); } })[name]?.();
  }
}

// ------------------------------------------------------------ uso desde el juego
let O = null, timer = 0, nextT = 0, song = 'biblioteca', goal = 0, quiet = false;
/** Hay que llamarla desde un toque o una tecla: el navegador no deja sonar nada antes. */
export function wake() {
  try { if (!O) { O = new Orchestra(new (window.AudioContext || window.webkitAudioContext)()); O.load(song); if (quiet) O.music.gain.value = 0.15; timer = setInterval(pump, 40); } if (O.ctx.state !== 'running') O.ctx.resume(); } catch { O = null; }
}
export function fx(name, n) { if (O && sound.fx) O.effect(name, n); }
export function play(id) { if (id === song && O) return; song = id; goal = 0; if (O) { O.tense = 0; O.load(id); nextT = O.ctx.currentTime + 0.25; } }
/** 0 = calma, 1 = desesperación. Sube deprisa y baja despacio. */
export function setTension(x) { goal = x; }
export function pauseMusic(p) { quiet = p; if (O) O.music.gain.setTargetAtTime(p ? 0.15 : 0.55, O.ctx.currentTime, 0.12); }
/** Para las pruebas. */
export const status = () => O && { state: O.ctx.state, tense: O.tense, bpm: 15 / O.tick, step: O.step, song };
function pump() {
  const now = O.ctx.currentTime; O.tense += (goal - O.tense) * (goal > O.tense ? 0.05 : 0.018);
  if (!O.warm()) return;
  if (!sound.music || O.ctx.state !== 'running' || document.hidden) { nextT = 0; return; }
  if (nextT < now) nextT = now + 0.06;
  while (nextT < now + 0.15) nextT += O.play(nextT);
}
