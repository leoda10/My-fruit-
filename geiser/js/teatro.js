// El teatrillo: un libro abierto del que se levanta la escena del cuento, recortada en papel.
// Si la partida va bien amanece, brotan flores y van llegando los amigos hasta el final feliz. Si va mal, se oscurece,
// asoman las sombras y se acerca el villano. Todo se decide con tres números: capítulo, avance (0-1) y peligro (0-1).
import { Lienzo } from './gl.js';
import { canvas, bake, dither, mix, hex, loose } from './pixel.js';
import { P, E, ink, line, fill } from './trazo.js';
import { CAST } from './reparto.js';
import { DECOR, CAJA } from './decorado.js';
import { CUENTOS, amigos } from './cuentos.js';
import { WORLDS, BOOKS, KINDS } from './worlds.js';

const D = 300, FW = 112, FH = 116, FK = 1.25, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = (k) => k * k * (3 - 2 * k), near = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
const suelo = (x) => -7 * Math.sin(Math.PI * Math.min(1, Math.abs(x) / 122) ** 0.55);   // las páginas se comban hacia el lomo
const PAPEL = '#fff4d8';

// ------------------------------------------------------------ dibujos
export const figura = (id, m) => bake(FW * FK, FH * FK, (g) => { g.scale(FK, FK); g.translate(6, 16); CAST[id](g, m); }, PAPEL);
export const pieza = (id, k, i) => { const [w, h] = CAJA[k], top = h > 130 ? 17 : 1; return bake(w * 2, h * 2, (g) => { g.scale(2, 2); g.translate(h > 130 ? 3 : 0, top - 1); DECOR[id][k](g, i); }, k === 'fondo' ? null : PAPEL); };
/** Página pintada a la acuarela: el suelo del cuento se deshace en el papel. */
function pagina(cols, side) {
  const w = 240, h = 160, [c, g] = canvas(w, h); dither(g, 0, 0, w, h, ['#fff8e4', '#f8e8c4', '#ecd4a4'], 6);
  g.fillStyle = '#c8ac84'; for (let y = 112; y < 152; y += 7) for (let x = 22; x < 214;) { const n = 6 + ((x * 7 + y * 13) % 17); if (x + n < 218) g.fillRect(side ? x : w - x - n, y, n, 2); x += n + 4; }
  if (cols) { const [q, z] = canvas(w, h); dither(z, 0, 0, w, 112, [mix(cols[1], '#203050', 0.25), cols[1], cols[0]], 7); for (let i = 0; i < 90; i++) { z.fillStyle = hex(i % 2 ? mix(cols[0], '#ffffff', 0.25) : mix(cols[1], '#203050', 0.2)); z.fillRect((i * 67) % w, (i * 41) % 104, 5, 1); z.fillRect(((i * 67) % w) + 2, ((i * 41) % 104) - 2, 1, 2); }
    const im = z.getImageData(0, 0, w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = side ? x : w - 1 - x, edge = Math.min((w - 12 - X) / 26, (104 - y + Math.sin(X * 0.09) * 7 + Math.sin(X * 0.23) * 3) / 24, (y + 6) / 8); if (edge < ((x * 7 + y * 11) % 16) / 16) d[(y * w + x) * 4 + 3] = 0; } z.putImageData(im, 0, 0); g.drawImage(q, 0, 0); }
  const s = g.createLinearGradient(side ? 0 : w, 0, side ? 60 : w - 60, 0); s.addColorStop(0, 'rgba(60,30,30,.5)'); s.addColorStop(1, 'rgba(60,30,30,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); return c;
}
function cielo(id) {
  const w = 200, h = 240, [c, g] = canvas(w, h), S = DECOR[id]?.sky || ['#0c1030', '#28306c', '#806898']; dither(g, 0, 0, w, h, [mix(S[0], '#101840', 0.3), S[0], S[1], S[2]], 13);
  if (/nieves|noches|polilla|biblio/.test(id)) for (let i = 0; i < 70; i++) { g.fillStyle = i % 3 ? '#c8c8f8' : '#ffffff'; g.fillRect((i * 83) % w, (i * 47) % 150, i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
  if (id === 'nieves') for (let x = 0; x < w; x++) for (let y = 0; y < 70; y++) { const a = Math.sin(x * 0.05) * 14 + 46, k = 1 - Math.abs(y + 14 - a) / 26; if (k > 0 && k * 16 > (x * 5 + y * 3) % 23) { g.fillStyle = y % 2 ? '#80f0c0' : '#88c8f8'; g.fillRect(x, y + 10, 1, 1); } }
  if (id === 'leguas') for (let i = 0; i < 6; i++) { g.fillStyle = '#80e0e8'; for (let y = 0; y < 190; y++) for (let x = 0; x < 9 + i * 2; x++) if ((x + y) % 4 === 0 && y < 180 - i * 12) g.fillRect(10 + i * 34 + x - (y >> 2), y, 1, 1); }
  return c;
}
const sol = () => bake(100, 100, (g) => { g.translate(50, 50); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); ink(g, P(i % 2 ? 'M-5 -29L0 -46L5 -29Z' : 'M-4 -29L0 -39L4 -29Z'), ['#fff8b0', '#ffc838', '#e08820'], 2, 2, '#803010'); } ink(g, E(0, 0, 28, 28), ['#fffce0', '#ffe060', '#f0a030'], 6, 2.4, '#803010'); for (const s of [-1, 1]) line(g, `M${s * 14} -3Q${s * 9} -9 ${s * 4} -3`, '#803010', 2.6); line(g, 'M-9 8Q0 16 9 8', '#803010', 2.6); for (const s of [-1, 1]) { g.fillStyle = '#ff9860'; g.fill(E(s * 17, 6, 4, 3)); } }, PAPEL);
const luna = () => bake(76, 76, (g) => { ink(g, P('M46 4A34 34 0 1 0 72 46A27 27 0 1 1 46 4Z'), ['#ffffff', '#f0ecc8', '#a8a0c0'], 5, 2.4, '#302850'); line(g, 'M22 36Q27 32 31 36', '#302850', 2.4); line(g, 'M26 50Q33 54 38 49', '#302850', 2.2); }, PAPEL);
const nube = (i) => bake(110, 56, (g) => { const l = [[26, 34, 18], [48, 24, 21], [74, 28, 18], [90, 38, 13], [52, 38, 17]]; g.strokeStyle = '#404870'; g.lineWidth = 3; for (const [x, y, r] of l) g.stroke(E(i ? 110 - x : x, y, r)); g.stroke(P('M20 38H94V51H20Z')); fill(g, 'M20 38H94V51H20Z', '#c8d4ec'); for (const [x, y, r] of l) ink(g, E(i ? 110 - x : x, y, r), ['#ffffff', '#f0f4ff', '#c0cce8'], 3, 0); fill(g, 'M22 44H92V50H22Z', '#c0cce8'); }, PAPEL);
const punto = (cols) => { const [c, g] = canvas(8, 8), n = Math.sqrt(cols.length); cols.forEach((k, i) => { if (k) { g.fillStyle = k; g.fillRect((i % n) * (8 / n), Math.floor(i / n) * (8 / n), 8 / n, 8 / n); } }); return c; };
const _ = null, MOTA = { luz: [_, '#ffd850', '#ffd850', _, '#ffd850', '#ffffff', '#ffffff', '#ffd850', '#ffd850', '#ffffff', '#ffffff', '#ffd850', _, '#ffd850', '#ffd850', _], petalo: [_, '#ffb0c8', '#ffb0c8', _, '#ffb0c8', '#ffd8e4', '#ff90b0', '#ff90b0', _, '#ff90b0', '#e87098', _, _, _, _, _], burbuja: [_, '#e0ffff', '#e0ffff', _, '#e0ffff', '#ffffff', _, '#90d8e8', '#e0ffff', _, _, '#90d8e8', _, '#90d8e8', '#90d8e8', _], nieve: [_, '#ffffff', '#ffffff', _, '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#d0e0ff', '#d0e0ff', _, '#d0e0ff', '#d0e0ff', _], letra: ['#ffe8a0', '#ffe8a0', '#ffe8a0', '#ffe8a0', _, '#ffe8a0', '#ffe8a0', _, _, '#ffe8a0', '#ffe8a0', _, _, '#ffe8a0', '#ffe8a0', _], ceniza: ['#281c38', '#483860', '#281c38', '#181028'], lluvia: ['#a0c0f0'], c0: ['#ff5870'], c1: ['#ffd840'], c2: ['#58d0f8'], c3: ['#90e870'], c4: ['#f0a0ff'], hilo: ['#e8d8b8'], canto: ['#c09860'], hojas: ['#f4e4bc', '#f4e4bc', '#f4e4bc', '#f4e4bc', '#c8a878', '#c8a878', '#c8a878', '#c8a878', '#f8ecd0', '#f8ecd0', '#f8ecd0', '#f8ecd0', '#d0b484', '#d0b484', '#d0b484', '#d0b484'] };
const halo = () => { const [c, g] = canvas(64, 64), r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, '#b08040'); r.addColorStop(0.4, '#503818'); r.addColorStop(1, '#000000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; };
const mesa = () => { const [c, g] = canvas(240, 120); dither(g, 0, 0, 240, 120, ['#6c4028', '#8c5834'], 5); for (let i = 0; i < 150; i++) { g.fillStyle = i % 2 ? '#a06c40' : '#54301c'; g.fillRect((i * 71) % 240, (i * 29) % 120, 14 + ((i * 13) % 40), 1); } g.fillStyle = '#3c2014'; for (let y = 29; y < 120; y += 30) g.fillRect(0, y, 240, 1); return c; };
const piel = (a, b) => { const [c, g] = canvas(32, 32); dither(g, 0, 0, 32, 32, [a, b], 5); g.fillStyle = '#d8a848'; g.fillRect(2, 2, 28, 1); g.fillRect(2, 29, 28, 1); return c; };

// ------------------------------------------------------------ dónde se pone cada cual: x, z, tamaño
const DUELO = { heroe: [-18, 28, 60], amigos: [[-48, 8, 54], [8, -10, 52], [-68, -20, 54], [30, -30, 52]], final: [16, 32, 60], villano: [56, 0, 70], cerca: [34, 26, 84] };
const SITIO = { heroe: [-26, 26, 64], amigos: [[-63, 8, 56], [10, -8, 56], [-88, -18, 56], [40, -24, 56]], final: [12, 30, 62], villano: [70, -4, 76], cerca: [34, 24, 92] };
const FLOR = [[-46, 40], [-8, 44], [28, 42], [-74, 34], [54, 34], [-14, 12], [-44, -4], [24, 8], [78, 22], [-94, 14], [60, -14], [-6, -26], [-36, -30], [30, -38], [88, 38], [-100, 40]], MAL = [[-74, -34, 78], [2, -46, 74], [66, -36, 82]];

export class Teatro {
  constructor() { this.L = new Lienzo(2048, 1024); this.t = 0; this.id = null; this.p = {}; this.luz = 0; this.motas = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * 230 - 115, y: Math.random(), z: Math.random() * 130 - 70, s: 0.5 + Math.random(), i })); this.fiesta = []; this.rayo = 0; this.chorro = []; this.chispas = []; }

  // ---- preparación: los dibujos se hornean poco a poco para no dar tirones
  /** Va preparando un libro. Los dos últimos se quedan en memoria. */
  prepara(id) {
    if (this.cola?.id === id || this.L.sheets.get(id)?.listo) return; const L = this.L, s = L.sheet(id), T = CUENTOS[id], add = (k, f) => cola.push(() => s.at[k] || L.add(s, k, f())), cola = []; s.at ??= {}; cola.id = id; cola.s = s;
    for (const k of L.sheets.keys()) if (k !== id && k !== this.id && k !== 'biblioteca') L.drop(k);
    if (T) {
      const W = DECOR[id]; add('cielo', () => cielo(id)); add('p0', () => pagina(W.suelo, 0)); add('p1', () => pagina(W.suelo, 1)); add('fondo', () => pieza(id, 'fondo')); add('izq', () => pieza(id, 'izq')); add('der', () => pieza(id, 'der')); add('mal', () => pieza(id, 'mal')); add('pie', () => pieza(id, 'pie'));
      for (let i = 0; i < 3; i++) add('flor' + i, () => pieza(id, 'flor', i)); add('nube0', () => nube(0)); add('nube1', () => nube(1)); add('halo', halo); this.menudo(add, id);
      const quien = [T.heroe, T.villano, ...T.amigos, T.final]; for (const m of ['calma', 'alegre', 'susto']) for (const q of quien) if (!(m === 'susto' && q === T.final)) add(q + m, () => figura(q, m)); KINDS.forEach((c, i) => WORLDS[id].mix[i] && add('k' + c, () => loose(c, id))); add('sol', sol); add('luna', luna);
    } else {
      add('cielo', () => cielo(id)); add('p0', () => pagina(null, 0)); add('p1', () => pagina(null, 1)); add('luna', luna); add('halo', halo); this.menudo(add, id); for (const b of BOOKS) add('i' + b, () => loose(KINDS[WORLDS[b].icon], b)); for (const m of ['calma', 'alegre']) for (const b of BOOKS) add(CUENTOS[b].heroe + m, () => figura(CUENTOS[b].heroe, m));
    }
    cola.push(() => { s.listo = true; }); this.cola = cola;
  }
  menudo(add) { for (const [k, v] of Object.entries(MOTA)) add('m' + k, () => punto(v)); add('piel', () => piel('#7c3828', '#481c18')); add('mesa', mesa); }
  hornea(ms) { const c = this.cola; if (!c) return; const t = performance.now(); do c.shift()(); while (c.length && performance.now() - t < ms); if (!c.length) this.cola = null; }
  /** Pone un cuento en escena. */
  set(id) { if (this.id === id) return; this.id = id; this.prepara(id); this.p = {}; this.luz = 0; this.fiesta = []; this.chorro = []; this.hechos = 0; this.nuevo = 0; }

  // ---- lo que pasa
  /** o: { ch: 0-2 o null, k: avance, peligro, fin: 'gana' | 'pierde' | null, duelo, menu, humor, villano } */
  update(dt, o) {
    this.t += dt; this.o = o; this.hornea(this.L.sheets.get(this.id)?.at.p1 ? 5 : 14); const T = CUENTOS[this.id], win = o.fin === 'gana', lose = o.fin === 'pierde', danger = lose ? 1 : win ? 0 : o.peligro || 0, k = win ? 1 : o.k || 0; this.nuevo = Math.max(0, this.nuevo - dt);
    const mal = clamp((danger - 0.3) / 0.36), luz = lose ? -1 : mal > 0 ? -mal : win ? 1 : k * 0.75; this.luz = near(this.luz, luz, dt, luz < this.luz ? 2.2 : 1.4); this.mal = mal;
    if (!T) { this.surge(dt); for (const b of BOOKS) this.pop('h' + b, 1, dt, 0.25 + BOOKS.indexOf(b) * 0.09); return; }
    // cuántos amigos han llegado ya
    const n = o.amigos ?? (win ? (o.ch === null ? 4 : Math.min(4, o.ch * 2 + 2)) : Math.min(4, amigos(o.ch ?? null, k)));
    if (n > this.hechos && !o.menu) this.nuevo = 2.4; this.hechos = n; this.n = n;
    const fuera = lose ? 4 : mal > 0.85 ? 2 : mal > 0.45 ? 1 : 0;   // con mucho peligro, los últimos en llegar se esconden
    this.pop('fondo', 1, dt, 0.05); this.pop('izq', 1, dt, 0.22); this.pop('der', 1, dt, 0.3); this.pop('pie', 1, dt, 0.4); this.pop('heroe', 1, dt, 0.5); T.amigos.forEach((_, i) => this.pop('a' + i, i < n - fuera, dt, o.menu ? 0.6 + i * 0.12 : 0)); this.pop('final', !!(o.final || (win && (o.ch === 2 || o.ch === null))), dt, win ? 0.7 : 0.9); this.pop('villano', !(win && o.ch === 2), dt, 0.75);
    const f = lose ? 0 : Math.round(k * FLOR.length * (1 - mal)); FLOR.forEach((_, i) => this.pop('f' + i, i < f, dt)); MAL.forEach((_, i) => this.pop('m' + i, lose || mal > [0.12, 0.42, 0.72][i], dt, lose ? i * 0.15 : 0));
    this.cerca = near(this.cerca || 0, lose ? 1 : mal * 0.85, dt, 1.6); this.lejos = near(this.lejos || 0, win ? 1 : k * (1 - mal) * 0.7, dt, 1.6);
    if (win && this.fiesta.length < 90 && Math.random() < dt * 60) this.fiesta.push({ x: Math.random() * 220 - 110, y: -170, z: Math.random() * 90 - 40, v: 24 + Math.random() * 30, c: Math.floor(Math.random() * 5), a: Math.random() * 6 }); this.fiesta = this.fiesta.filter((q) => (q.y += q.v * dt) < 0);
    this.vuela(dt); this.rayo = Math.max(0, this.rayo - dt * 4); if (mal > 0.7 && !still && Math.random() < dt * 0.35) this.rayo = 1;
  }
  /** Una pieza que se levanta o se dobla, con rebote. */
  pop(k, on, dt, wait = 0) { const q = (this.p[k] ??= { k: 0, v: 0, w: wait }); if (on && q.w > 0) { q.w -= dt; return; } const to = on ? 1 : 0; q.v += ((to - q.k) * 120 - q.v * 11) * dt; q.k += q.v * dt; if (still) q.k = to; if (!on) q.k = Math.max(0, q.k); if (Math.abs(q.k - to) < 0.002 && Math.abs(q.v) < 0.02) q.k = to; }
  /** Los dibujos lanzados suben desde el pozo y vuelven a la página. */
  lanza(kinds) { for (const c of kinds) if (this.chorro.length < 34) this.chorro.push({ c, x: Math.random() * 130 - 65, y: 16, z: 58, vx: Math.random() * 40 - 20, vz: -34 - Math.random() * 34, vy: -(112 + Math.random() * 60), a: Math.random() * 6 }); }
  surge(dt) { if (this.chorro.length < 26 && Math.random() < dt * 9) this.chorro.push({ x: (Math.random() - 0.5) * 12, y: -4, z: -50, vx: (Math.random() - 0.5) * 74, vz: Math.random() * 6, vy: -(96 + Math.random() * 62), b: Math.floor(Math.random() * 8), a: Math.random() * 6 }); this.vuela(dt); }
  vuela(dt) { this.chorro = this.chorro.filter((q) => { q.vy += 92 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 4 || q.vy < 0) return true; if (q.c) for (let i = 0; i < 4; i++) this.chispas.push({ x: q.x, y: 0, z: q.z, vx: Math.random() * 50 - 25, vy: -Math.random() * 50 - 10, t: 0.6 }); return false; }); this.chispas = this.chispas.filter((q) => { q.vy += 90 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return (q.t -= dt) > 0; }); }

  // ---- dibujo
  /** Recorte de pie sobre la página. k: 0 doblado, 1 de pie. */
  recorte(r, x, z, w, h, k, o = {}) {
    if (!r || k <= 0.01) return; const a = (1 - k) * 1.5, y0 = suelo(x) - (o.y || 0), sw = (o.sw || 0), c = Math.cos(a), s = Math.sin(a), q = o.r || r, yaw = o.yaw || 0, cy = Math.cos(yaw), sy = Math.sin(yaw), at = (u, v, e) => { const X = u + v * sw, Y = v * c + e * s, Z = -v * s + e * c; return [x + X * cy + Z * sy, y0 - Y, z - X * sy + Z * cy]; };
    const face = (e) => [at(-w / 2, h, e), at(w / 2, h, e), at(w / 2, 0, e), at(-w / 2, 0, e)];
    this.L.quad(...face(-1.6), q, 0.34); this.L.quad(...face(0), q, o.s ?? 1);
    if (o.sombra !== false) this.sombra.push([q, x, z, w, h * c, sw, y0]);
  }
  figura(q, m, x, z, n, k, o = {}) { const size = n * this.zoom, A = this.S.at, r = A[q + m] || A[q + 'calma']; if (r) this.recorte(r, x, z, (FW * size) / 100, (FH * size * 0.972) / 100, k, { ...o, r: [r[0], r[1], r[2], r[3] * 0.972] }); }
  dado(k, x, y, z, w, h = w, s = 1) { const r = this.S.at[k]; if (r) this.L.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], r, s, [0, 0, 1]); }

  /** Dibuja en g (coordenadas de consola, W×H). f: píxeles de 3D por píxel de consola. */
  draw(g, W, H, f) {
    const L = this.L, S = (this.S = L.sheets.get(this.id)), Q = this.o?.duelo ? DUELO : SITIO; if (!S) return; if (!L.ok) { this.plano(g, W, H); return; }
    L.resize(Math.round(W * f), Math.round(H * f)); const t = this.t, o = this.o || {}, T = CUENTOS[this.id], tall = clamp((H - 150) / 100); this.zoom = 1 + tall * 0.24; const ty = -(H / 2 - 33 - tall * 14) - (o.baja || 0), sx = (o.duelo ? 27 : 0), cam = still ? 0 : Math.sin(t * 0.42) * 26, p = (k) => this.p[k]?.k || 0; L.look([sx + cam, ty - 66 - tall * 44 + (still ? 0 : Math.sin(t * 0.31) * 7), D], [sx, ty, 0], W, H, D);
    const m = this.luz, flash = this.rayo > 0.5 ? 0.9 : 0; L.clear(0.05, 0.05, 0.1); this.sombra = [];
    const U = { mood: m, amb: [0.62 + flash, 0.61 + flash, 0.66 + flash], l1: [-46 + Math.sin(t * 2.3) * 3, -96, 130], c1: [0.62, 0.5, 0.36], l2: [0.5, -0.7, 0.8], c2: [0.16, 0.18, 0.26], bump: 0 }, A = S.at;
    // cielo, astros y nubes colgadas de hilos
    this.dado('cielo', sx * 1.4, ty * 1.0 - 34, -170, 420, H * 1.75 + 60); L.flush(S, { ...U, amb: [1, 1, 1], c1: [0, 0, 0], c2: [0, 0, 0] });
    const alto = ty * 2 - 10, techo = Math.min(-118, -H * 0.86);
    if (T) { const up = clamp((m + 0.25) / 1.25), y = techo * (0.42 + up * 0.5) + 6; if (A.sol && m > -0.3) { this.dado('mhilo', -58, y - 100, -112, 0.8, 170); this.dado('sol', -58, y, -110, 56 + Math.sin(t * 2) * 1.5); } if (A.luna && m < 0.2) { const yl = techo * (0.98 - Math.max(0, m) * 0.6); this.dado('mhilo', 62, yl - 100, -112, 0.8, 170); this.dado('luna', 62, yl, -110, 34); } } else this.dado('luna', 74, techo * 0.95, -120, 40);
    L.flush(S, { ...U, mood: 0, amb: [1, 1, 1], c1: [0, 0, 0], c2: [0, 0, 0] });
    if (T && this.id !== 'leguas') for (let i = 0; i < 4; i++) { const baja = clamp(-m * 1.4), y = techo * (1.02 - (i % 2) * 0.2) + baja * (14 + i * 5), x = [-92, 26, 96, -34][i] + Math.sin(t * 0.25 + i) * 9, s = 1 - baja * 0.62; this.dado('mhilo', x, y - 60, -92 - i * 5, 0.7, 110, 0.8); this.dado('nube' + (i % 2), x, y, -90 - i * 5, 56 + (i % 3) * 12, 29 + (i % 3) * 6, s); } L.flush(S, { ...U, mood: Math.min(0, m) });
    // el libro: tapas, canto de hojas y páginas combadas
    L.quad([-330, 12.5, -168], [330, 12.5, -168], [330, 12.5, 150], [-330, 12.5, 150], A.mesa, [0.35, 0.35, 0.8, 0.8], [0, -1, 0]); L.box(-128, 8, -84, 128, 12, 66, { all: A.piel }); L.box(-122, 0, -78, 122, 8, 60, { all: A.mhojas }); const N = 9;
    for (const s of [0, 1]) for (let i = 0; i < N; i++) { const r = A['p' + s]; if (!r) continue; const x = (j) => (j / N) * 122 * (s ? 1 : -1), a = x(s ? i : i + 1), b = x(s ? i + 1 : i), u = s ? i : N - 1 - i, nrm = (X) => { const e = 1, d = (suelo(X + e) - suelo(X - e)) / (2 * e); return [d * 0.8, -1, 0.25]; }; L.quad([a, suelo(a), -78], [b, suelo(b), -78], [b, suelo(b), 60], [a, suelo(a), 60], [r[0] + (r[2] / N) * u, r[1], r[2] / N, r[3]], 1, [nrm(a), nrm(b), nrm(b), nrm(a)]); }
    L.flush(S, { ...U, bump: 0 });
    // piezas de papel
    const h = (id2, i) => (still ? 0 : Math.sin(t * 1.6 + i * 1.7) * 0.025), salto = (hum, i) => (hum === 'alegre' && !still ? Math.abs(Math.sin(t * 5.4 + i * 0.9)) * 5 : 0), temblor = (hum, i) => (hum === 'susto' && !still ? Math.sin(t * 34 + i * 2) * 0.8 : 0);
    if (T) {
      // el fondo son dos hojas en ángulo que se abren desde el lomo
      const fo = A.fondo, kf = p('fondo'); if (fo) for (const s of [-1, 1]) { const r = [fo[0] + (s > 0 ? fo[2] / 2 : 0), fo[1], fo[2] / 2, fo[3]], ang = (1 - Math.min(1.05, kf)) * 1.4, v = 0.2, c = Math.cos(ang), y0 = suelo(20) + 1, at = (u, y) => [u, y0 - y * c, -56 + Math.abs(u) * v * -0 + Math.abs(u) * v * 0.9 - 14 - y * Math.sin(ang)]; const a = s > 0 ? 0 : -114, b = s > 0 ? 114 : 0, hh = 118 + tall * 26; L.quad(at(a, hh), at(b, hh), at(b, 0), at(a, 0), r, 0.98, [-s * 0.2, -0.1, 1]); }
      this.recorte(A.izq, -86, -22, 84, 121 + tall * 14, p('izq'), { sw: h(0, 1) * 0.5, yaw: 0.22 }); this.recorte(A.der, 88, -24, 84, 121 + tall * 14, p('der'), { sw: h(0, 2) * 0.5, yaw: -0.22 }); MAL.forEach(([x, z, n], i) => this.recorte(A.mal, x, z, n * 0.76, n, p('m' + i), { sw: h(0, i) * 1.5, s: 0.85 }));
      const susto = this.mal > 0.5 || o.fin === 'pierde', hum = o.fin === 'gana' ? 'alegre' : susto ? 'susto' : o.humor || (this.nuevo > 0 || (m > 0.55 && !o.menu) ? 'alegre' : 'calma'); FLOR.forEach(([x, z], i) => this.recorte(A['flor' + (i % 3)], x, z, 15, 18, p('f' + i), { sw: h(0, i) * 3 }));
      T.amigos.forEach((q, i) => { const [x, z, n] = Q.amigos[i]; this.figura(q, hum, x + temblor(hum, i), z, n, p('a' + i), { sw: h(q, i + 3), y: salto(hum, i + 1) }); });
      { const [a, b] = [Q.villano, Q.cerca], k = soft(clamp(this.cerca || 0)), l = this.lejos || 0, v = o.fin === 'gana' ? 'susto' : susto ? 'alegre' : o.villano || 'calma', x = a[0] + (b[0] - a[0]) * k + l * 14, z = a[1] + (b[1] - a[1]) * k - l * 22, n = a[2] + (b[2] - a[2]) * k - l * 10; this.figura(T.villano, v, x + temblor(v, 9), z, n, p('villano'), { sw: h(0, 8), y: v === 'alegre' && !still ? Math.abs(Math.sin(t * 3)) * 3 : 0 }); }
      const x = Q.heroe[0] - (this.cerca || 0) * 12; this.figura(T.heroe, hum, x + temblor(hum, 0), Q.heroe[1], Q.heroe[2], p('heroe'), { sw: h(0, 0), y: salto(hum, 0) }); this.figura(T.final, 'alegre', Q.final[0], Q.final[1], Q.final[2], p('final'), { sw: h(0, 5), y: salto('alegre', 2) }); this.recorte(A.pie, -84, 50, 62, 31, p('pie'), { sw: h(0, 6) }); this.recorte(A.pie, 88, 52, -62, 31, p('pie'), { sw: h(0, 7) });
    } else BOOKS.forEach((b, i) => { const k = (i - 3.5) / 3.5, feliz = Math.floor(t * 0.5 + i * 1.7) % 5 === 0, q = feliz ? 'alegre' : 'calma'; this.figura(CUENTOS[b].heroe, q, k * 80, -26 + Math.abs(k) * 44 - (i % 2) * 12, 48, p('h' + b), { sw: h(0, i), y: salto(q, i) }); });
    const V = L.v; L.v = []; for (const [r, x, z, w, hh, sw, y0] of this.sombra) { const n = hh * 0.62, d = n * 0.5, y = Math.min(suelo(x), y0) - 0.7 + Math.abs(y0 - suelo(x)) * 0.98; const Y = suelo(x) - 0.8; L.quad([x - w / 2 + d + sw * n, Y, z - n], [x + w / 2 + d + sw * n, Y, z - n], [x + w / 2, Y, z - 0.5], [x - w / 2, Y, z - 0.5], r, 0.4, [0, -1, 0]); void y; } L.flush(S, { mode: 1 }); L.v = V; L.flush(S, U);
    // aire: luciérnagas, nieve, burbujas; ceniza y lluvia cuando va mal; confeti en el final feliz
    const tipo = T ? DECOR[this.id].motas : 'luz', malo = m < -0.35; for (const q of this.motas) { const sube = !malo && (tipo === 'burbuja' || tipo === 'luz' || tipo === 'letra'), v = malo ? (q.i % 2 ? 1.9 : 0.4) : tipo === 'nieve' ? 0.16 : 0.09, y = (((q.y + t * v * q.s * (sube ? -1 : 1)) % 1) + 1) % 1, k = malo ? (q.i % 2 ? 'lluvia' : 'ceniza') : tipo, n = malo && q.i % 2 ? 1 : 2.6 + q.s; if (tipo === 'luz' && !malo && Math.sin(t * 2 + q.i * 2.4) < -0.2) continue; this.dado('m' + k, q.x + Math.sin(t * q.s + q.i) * 8, -y * (H + 30) + 6, q.z, n, malo && q.i % 2 ? 13 : n); }
    for (const q of this.fiesta) this.dado('mc' + q.c, q.x + Math.sin(t * 3 + q.a) * 6, q.y, q.z, 4 * Math.abs(Math.cos(t * 5 + q.a)) + 0.8, 4);
    for (const q of this.chorro) { this.dado(q.c ? 'k' + q.c : 'i' + BOOKS[q.b], q.x, q.y, q.z, 15); this.dado('mluz', q.x - q.vx * 0.07, q.y - q.vy * 0.07, q.z - 1, 2.5); } for (const q of this.chispas) this.dado('mluz', q.x, q.y, q.z, 2.4); L.flush(S, { mode: 2 });
    if (T ? m > 0.25 : true) { const a = T ? (m - 0.25) * 0.9 : 0.75 + Math.sin(t * 2) * 0.12; this.dado('halo', T ? -58 : 0, T ? techo * (0.42 + clamp((m + 0.25) / 1.25) * 0.5) : -46, T ? -100 : -46, T ? 230 : 190, T ? 190 : 210, a); L.flush(S, { mode: 3 }); }
    g.drawImage(L.c, 0, 0, W, H);
  }
  /** Sin WebGL: las mismas piezas, en plano. */
  plano(g, W, H) {
    const A = this.S.at, im = this.S.im, T = CUENTOS[this.id], o = this.o || {}, base = H - 26, put = (r, x, y, w, h) => r && g.drawImage(im, ...r, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)), p = (k) => clamp(this.p[k]?.k || 0); if (A.cielo) g.drawImage(im, ...A.cielo, 0, 0, W, H); if (!A.p0) return; g.fillStyle = '#f0dcb0'; g.fillRect(0, base - 14, W, H);
    const c = W / 2 - (o.duelo ? 22 : 0), fig = (q, m, x, n, k) => { const r = A[q + m] || A[q + 'calma']; if (k > 0.02) put(r, c + x, base + 8, (FW * n) / 100, ((FH * n) / 100) * k); }; if (!T) { BOOKS.forEach((b, i) => fig(CUENTOS[b].heroe, 'calma', (i - 3.5) * 24, 46, p('h' + b))); return; }
    put(A.fondo, c, base, 220, 108 * p('fondo')); put(A.izq, c - 88, base, 84, 118 * p('izq')); put(A.der, c + 88, base, 84, 118 * p('der')); MAL.forEach(([x], i) => put(A.mal, c + x, base, 56, 74 * p('m' + i))); const mal = this.mal > 0.5 || o.fin === 'pierde', m = o.fin === 'gana' ? 'alegre' : mal ? 'susto' : 'calma'; T.amigos.forEach((q, i) => fig(q, m, SITIO.amigos[i][0], 54, p('a' + i))); fig(T.villano, o.fin === 'gana' ? 'susto' : mal ? 'alegre' : 'calma', 70 - 34 * (this.cerca || 0), 76 + 14 * (this.cerca || 0), p('villano')); fig(T.heroe, m, -26, 62, p('heroe')); fig(T.final, 'alegre', 14, 60, p('final'));
    if (this.luz < -0.05) { g.globalAlpha = -this.luz * 0.5; g.fillStyle = '#101038'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}
