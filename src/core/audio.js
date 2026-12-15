// Efectos de sonido sintetizados (sin archivos), estilo consola portátil.
let ctx = null;
let enabled = true;

function tone(freq, dur = 0.12, type = 'square', slide = 1, vol = 0.05, delay = 0) {
  if (!enabled || !ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const SOUNDS = {
  tap: () => tone(880, 0.08, 'square', 1.5),
  giggle: () => [0, 1, 2].forEach((i) => tone(700 + i * 160, 0.07, 'square', 1.3, 0.04, i * 0.08)),
  pick: () => tone(420, 0.18, 'sine', 2.2, 0.07),
  drop: () => tone(600, 0.2, 'triangle', 0.4),
  land: () => tone(150, 0.12, 'sine', 0.6, 0.09),
  chomp: () => tone(210, 0.07, 'square', 0.6, 0.05),
  bubble: () => tone(900 + Math.random() * 700, 0.05, 'sine', 1.8, 0.035),
  kick: () => tone(330, 0.09, 'square', 0.5, 0.06),
  happy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.1, 'square', 1, 0.04, i * 0.07)),
  serve: () => { tone(660, 0.1); tone(990, 0.14, 'square', 1, 0.05, 0.1); },
  sleep: () => tone(520, 0.6, 'sine', 0.5, 0.06),
  wake: () => tone(380, 0.35, 'sine', 2, 0.06),
  sad: () => tone(420, 0.35, 'triangle', 0.7, 0.06),
  hop: () => tone(300, 0.12, 'sine', 2, 0.05),
  magic: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'sine', 1.01, 0.045, i * 0.05)),
  unmagic: () => [1568, 1175, 988].forEach((f, i) => tone(f, 0.12, 'sine', 0.99, 0.035, i * 0.05)),
  zoom: () => tone(330, 0.25, 'sine', 2.2, 0.05),
  purr: () => tone(140 + Math.random() * 30, 0.18, 'triangle', 1.15, 0.05),
  ui: () => tone(740, 0.06, 'square', 1.2, 0.04),
};

export const audio = {
  unlock() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume();
    } catch { ctx = null; }
  },
  toggle() { enabled = !enabled; return enabled; },
  get enabled() { return enabled; },
  play(name) { try { SOUNDS[name]?.(); } catch { /* audio bloqueado */ } },
};
