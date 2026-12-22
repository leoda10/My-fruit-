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
  lightsoff: () => { tone(620, 0.12, 'square', 0.8, 0.04); tone(260, 0.5, 'sine', 0.5, 0.06, 0.1); },
  spark: () => { tone(1800, 0.06, 'square', 0.6, 0.03); tone(900, 0.3, 'sine', 1.6, 0.05, 0.05); },
  pop: () => tone(520 + Math.random() * 500, 0.08, 'sine', 2.4, 0.06),
  blow: () => { for (let i = 0; i < 6; i++) tone(180 + Math.random() * 90, 0.08, 'sawtooth', 0.7, 0.02, i * 0.05); },
  // Frutiderrumbe
  fMove: () => tone(300, 0.035, 'square', 1.1, 0.02),
  fTurn: () => tone(520, 0.06, 'square', 1.35, 0.03),
  fLock: () => { tone(170, 0.09, 'triangle', 0.6, 0.09); },
  fDrop: () => { tone(120, 0.16, 'sine', 0.45, 0.14); tone(90, 0.08, 'square', 0.6, 0.04); },
  fSeed: () => [440, 660, 990, 1320].forEach((f, i) => tone(f, 0.14, 'sawtooth', 1.3, 0.03, i * 0.05)),
  fLevel: () => [659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.13, 'square', 1, 0.04, i * 0.09)),
  zap: () => { for (let i = 0; i < 9; i++) tone(i % 2 ? 1500 : 190, 0.05, 'sawtooth', 0.6, 0.035, i * 0.07); },
  crash: () => { for (let i = 0; i < 16; i++) tone(70 + Math.random() * 130, 0.14, i % 3 ? 'triangle' : 'square', 0.5, 0.07, i * 0.07 + Math.random() * 0.05); },
  bones: () => { for (let i = 0; i < 5; i++) tone(900 + Math.random() * 500, 0.025, 'square', 0.8, 0.025, i * 0.06); },
  bone: () => tone(700 + Math.random() * 900, 0.045, 'triangle', 0.85, 0.06),
  skull: () => { tone(330, 0.09, 'triangle', 0.7, 0.1); tone(990, 0.03, 'square', 0.8, 0.02); },
  lose: () => [392, 370, 349, 294, 196].forEach((f, i) => tone(f, i === 4 ? 0.7 : 0.2, 'triangle', i === 4 ? 0.8 : 1, 0.08, i * 0.2)),
  // melodía de fiesta original (no es la canción de cumpleaños)
  fanfare: () => {
    const N = { C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, D6: 1175, E6: 1319 };
    const song = [['G5', 0, 1], ['C6', 1, 1], ['E6', 2, 1], ['D6', 3, 2], ['C6', 5, 1], ['A5', 6, 1], ['B5', 7, 1],
      ['C6', 8, 2], ['G5', 10, 1], ['E5', 11, 1], ['F5', 12, 1], ['A5', 13, 1], ['G5', 14, 1], ['E6', 15, 3]];
    const beat = 0.15;
    for (const [n, at, len] of song) tone(N[n], beat * len * 0.95, 'square', 1, 0.035, at * beat);
    [[262, 0], [349, 4], [392, 8], [262, 12]].forEach(([f, at]) => tone(f, beat * 3.6, 'triangle', 1, 0.06, at * beat));
  },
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
  /** Una nota suelta (para la música de los minijuegos). */
  note(freq, dur, type, vol) { try { tone(freq, dur, type, 1, vol); } catch { /* audio bloqueado */ } },
  /** Jugo: una burbujita ascendente, más aguda en cada combo. */
  juice(chain = 1, count = 1) {
    const base = 392 * Math.pow(1.122, Math.min(chain - 1, 8) * 2);
    [1, 1.26, 1.5, 2, 2.52].slice(0, 2 + count).forEach((k, i) => { try { tone(base * k, 0.13, 'square', 1.05, 0.04, i * 0.06); } catch { /* */ } });
  },
  play(name) { try { SOUNDS[name]?.(); } catch { /* audio bloqueado */ } },
};
