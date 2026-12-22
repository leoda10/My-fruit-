// El librero en 3D. Un motor mínimo de cajas con textura (WebGL) que dibuja a 192×256, como la consola:
// sin suavizado, con luz por caras, color de 5 bits y tramado. Los libros se ven de canto, con su nombre en el lomo;
// el elegido sale de la balda, gira para enseñar la tapa y se abre.
//
// Coordenadas: x a la derecha, y hacia abajo (los píxeles de la pantalla) y z hacia quien mira. En z = 0, donde están
// los lomos, un punto de textura es exactamente un píxel: por eso los nombres se leen nítidos aunque la cámara se mueva.
import { canvas, dither, mix, hex, text, wrap, bake, loose, DARK } from './pixel.js';
import { land, villain, lock } from './art.js';
import { WORLDS, BOOKS, KINDS } from './worlds.js';

const W = 192, H = 256, D = 360, DEEP = -80, TOP = 26, MID = 122, LOW = 221, BOARD = 6, BIG = 154;   // BIG: alto de la tapa ya de frente
const ease = (k) => k * k * (3 - 2 * k), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), part = (k, a, b) => ease(clamp((k - a) / (b - a)));
// libro: [x, grosor, alto, fondo, líneas del lomo]
const SHELF = {
  caperucita: [12, 28, 88, 62, ['Caperucita', 'Roja']], isla: [41, 30, 90, 64, ['La isla', 'del tesoro']], alicia: [92, 36, 92, 66, ['Alicia en el', 'País de las', 'Maravillas']], leguas: [129, 32, 87, 64, ['20.000', 'leguas']],
  nieves: [35, 34, 91, 64, ['La Reina', 'de las', 'Nieves']], noches: [70, 34, 86, 62, ['Las mil', 'y una', 'noches']], oz: [105, 28, 89, 62, ['El mago', 'de Oz']], polilla: [150, 32, 92, 66, ['El libro', 'sin nombre']],
};
export const spineRect = (id) => { const [x, t, h] = SHELF[id], y = BOOKS.indexOf(id) < 4 ? MID : LOW; return { x, y: y - h, w: t, h }; };
// relleno: [balda, x, grosor, alto, color] y adornos planos: [balda, x, ancho, alto, nombre, z]
const FILL = [[0, 162, 9, 78, '#7a4a88'], [0, 171, 8, 84, '#3c7058'], [1, 12, 10, 80, '#8a5a30'], [1, 23, 9, 74, '#304878'], [1, 134, 8, 82, '#803848']];
const TOYS = [[0, 72, 19, 40, 'reloj', -14]];

// ------------------------------------------------------------ texturas
function wood(w, h, a, b, seed = 0) {
  const [c, g] = canvas(w, h); dither(g, 0, 0, w, h, [a, mix(a, b, 0.6)], 5);
  for (let i = 0; i < h; i += 3) { const y = (i * 7 + seed) % h, x = (i * 53 + seed * 17) % w, n = 12 + ((i * 31 + seed) % 40); g.fillStyle = hex(i % 2 ? mix(a, '#ffffff', 0.12) : mix(b, '#000000', 0.12)); g.fillRect(x, y, n, 1); g.fillRect(x - w, y, n, 1); }
  return c;
}
const MOTIF = [[[0, 1], [1, 0], [2, 1], [1, 2]], [[0, 2], [1, 1], [2, 0], [3, 1], [4, 2]], [[0, 0], [1, 1], [2, 2], [3, 1]], [[0, 1], [1, 0], [2, 0], [3, 1], [4, 2], [5, 2]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], [[0, 2], [0, 1], [1, 0], [2, 1], [2, 2]], [[0, 0], [1, 0], [0, 1], [3, 2]], [[0, 0], [2, 2], [2, 0], [0, 2], [1, 1]]];
/** Lomo de piel con nervios dorados, dibujo del cuento y título de abajo arriba. */
function spine(id) {
  const [, t, h, , lines] = SHELF[id], [a, b] = WORLDS[id].cover, [c, g] = canvas(t, h), n = BOOKS.indexOf(id), gold = '#f8d868', low = '#a87020';
  for (let x = 0; x < t; x++) { const k = 1 - Math.abs((x + 0.5) / t * 2 - 0.86) ** 1.6, q = mix(b, a, clamp(k * 1.1)); g.fillStyle = hex(q); g.fillRect(x, 0, 1, h); g.fillStyle = hex(mix(q, k > 0.6 ? '#ffffff' : '#000000', 0.14)); for (let y = x % 2; y < h; y += k > 0.8 ? 2 : 4) g.fillRect(x, y, 1, 1); }
  const band = (y) => { g.fillStyle = hex(mix(a, '#ffffff', 0.35)); g.fillRect(1, y - 1, t - 2, 1); g.fillStyle = gold; g.fillRect(1, y, t - 2, 1); g.fillStyle = low; g.fillRect(1, y + 1, t - 2, 1); g.fillStyle = hex(mix(b, '#000000', 0.45)); g.fillRect(1, y + 2, t - 2, 1); };
  band(2); band(h - 23); band(h - 4); g.fillStyle = '#c89838'; for (const y of [h - 19, h - 14, h - 9]) for (const [i, j] of MOTIF[n]) { g.fillRect(1 + i, y + j, 1, 1); g.fillRect(t - 2 - i, y + j, 1, 1); }
  g.drawImage(loose(KINDS[WORLDS[id].icon], id), Math.round(t / 2 - 9), h - 21);
  g.save(); g.translate(0, h - 25); g.rotate(-Math.PI / 2); const room = h - 25 - 5, gap = lines.length > 2 ? 10 : 12, y0 = Math.round(t / 2 - (lines.length * gap) / 2 + (gap - 8) / 2) + 1;
  lines.forEach((s, i) => text(g, s, room / 2, y0 + i * gap, { col: '#fff4b8', low: '#ffd860', out: hex(mix(b, '#000000', 0.55)), at: 'c' })); g.restore();
  g.fillStyle = hex(mix(b, '#000000', 0.5)); g.fillRect(0, 0, 1, h); g.fillRect(t - 1, 0, 1, h); g.fillRect(0, 0, t, 1);
  return c;
}
/** Tapa: título dorado sobre piel y una ventana con el lugar y el villano del cuento. */
function front(id, w, h) {
  const S = WORLDS[id], [a, b] = S.cover, [c, g] = canvas(w, h), gold = '#f8d868', low = '#a87020', dark = hex(mix(b, '#000000', 0.5)), n = BOOKS.indexOf(id), L = wrap(S.name, w - 22);
  dither(g, 0, 0, w, h, [mix(a, '#ffffff', 0.12), a, b], 7); g.fillStyle = dark; g.fillRect(0, 0, 1, h); g.fillRect(5, 0, 2, h); g.fillStyle = hex(mix(a, '#ffffff', 0.3)); g.fillRect(7, 0, 1, h);
  const box = (x, y, W, H, col) => { g.fillStyle = col; g.fillRect(x, y, W, 1); g.fillRect(x, y + H - 1, W, 1); g.fillRect(x, y, 1, H); g.fillRect(x + W - 1, y, 1, H); };
  box(11, 4, w - 15, h - 7, low); box(10, 3, w - 15, h - 7, gold); box(12, 5, w - 19, h - 11, low); for (const [x, y] of [[10, 3], [w - 11, 3], [10, h - 10], [w - 11, h - 10]]) { g.fillStyle = dark; g.fillRect(x - 1, y - 1, 8, 8); g.fillStyle = gold; g.fillRect(x, y, 6, 6); g.fillStyle = low; g.fillRect(x + 2, y + 2, 2, 2); }
  let y = 11; for (const s of L) { text(g, s, (w + 6) / 2, y, { col: '#fff4b8', low: '#ffd860', out: dark, at: 'c' }); y += 11; }
  g.fillStyle = gold; for (let x = 20; x < w - 16; x += 8) for (const [i, j] of MOTIF[n]) g.fillRect(x + i, y + 2 + j, 1, 1); y += 9;
  const X = 16, Wd = w - 26, Hd = h - y - 24, hz = Math.round(Hd * 0.62), [q, z] = canvas(Wd, Hd); dither(z, 0, 0, Wd, hz, S.sky, 6); dither(z, 0, hz, Wd, Hd - hz, S.sea, 5); const l = land(S.decor); z.drawImage(l, Math.round(Wd / 2 - l.width / 2 - 14), hz - l.height + 6);
  const vh = Math.min(86, Hd - 4); z.drawImage(villain(vh, S.villain, 'calma', false), Math.round(Wd - vh + 8), Hd - vh + 6); z.fillStyle = '#ffffff'; for (let x = 0; x < Wd; x += 9) z.fillRect(x + ((n * 3) % 5), hz + 4 + ((x * 7) % 11), 5, 1);
  z.clearRect(0, 0, 3, 1); z.clearRect(0, 0, 1, 3); z.clearRect(Wd - 3, 0, 3, 1); z.clearRect(Wd - 1, 0, 1, 3); box(X - 2, y - 2, Wd + 4, Hd + 4, gold); box(X - 1, y - 1, Wd + 2, Hd + 2, dark); g.drawImage(q, X, y); text(g, S.by, (w + 6) / 2, h - 18, { col: '#ffe8a0', out: dark, at: 'c' });
  return c;
}
function leather(w, h, a, b) { const [c, g] = canvas(w, h); dither(g, 0, 0, w, h, [a, b], 6); g.fillStyle = '#d8a848'; g.fillRect(4, 4, w - 8, 1); g.fillRect(4, h - 5, w - 8, 1); g.fillRect(4, 4, 1, h - 8); g.fillRect(w - 5, 4, 1, h - 8); return c; }
function plain(w, h, a) { const [c, g] = canvas(w, h); for (let x = 0; x < w; x++) { g.fillStyle = hex(mix(mix(a, '#000000', 0.4), a, 1 - Math.abs(x / w * 2 - 0.9))); g.fillRect(x, 0, 1, h); } g.fillStyle = '#d0a048'; for (const y of [4, 6, h - 14, h - 5]) g.fillRect(1, y, w - 2, 1); g.fillStyle = hex(mix(a, '#ffffff', 0.3)); g.fillRect(2, 14, w - 4, h - 36); g.fillStyle = hex(mix(a, '#000000', 0.35)); for (let y = 18; y < h - 26; y += 4) g.fillRect(3, y, w - 6, 2); return c; }
/** Guarda: el papel estampado del reverso de la tapa. */
function lining(id, w, h) { const [c, g] = canvas(w, h), S = WORLDS[id], n = BOOKS.indexOf(id); dither(g, 0, 0, w, h, [mix(S.sky[1], S.cover[0], 0.35), mix(S.sky[1], S.cover[0], 0.55)], 4); g.fillStyle = hex(mix(S.cover[0], '#ffffff', 0.1)); for (let y = 5, r = 0; y < h - 6; y += 8, r++) for (let x = 5 + (r % 2) * 5; x < w - 6; x += 10) for (const [i, j] of MOTIF[n]) g.fillRect(x + i, y + j, 1, 1); g.fillStyle = hex(S.cover[0]); for (const [x, y, a, b] of [[0, 0, w, 2], [0, h - 2, w, 2], [0, 0, 2, h], [w - 2, 0, 2, h]]) g.fillRect(x, y, a, b); return c; }
function pages(w, h) { const [c, g] = canvas(w, h); for (let x = 0; x < w; x++) { g.fillStyle = x % 3 ? (x % 2 ? '#f8e8c0' : '#e8d0a0') : '#c8a878'; g.fillRect(x, 0, 1, h); } return c; }
function sheet(id, w, h) {
  const [c, g] = canvas(w, h), S = WORLDS[id]; dither(g, 0, 0, w, h, ['#fff8e0', '#f0dcb0'], 4); g.fillStyle = '#c8a878'; g.fillRect(4, 4, w - 8, 1); g.fillRect(4, h - 5, w - 8, 1);
  g.drawImage(loose(KINDS[S.icon], id), Math.round(w / 2 - 18), 18, 36, 36); let y = 66; for (const s of wrap(S.name, w - 16)) { text(g, s, w / 2, y, { col: '#a01830', at: 'c' }); y += 11; }
  g.fillStyle = '#b89870'; for (y += 8; y < h - 12; y += 5) g.fillRect(10, y, w - 20 - ((y * 7) % 13), 1); return c;
}
const V = (g, d, c, lw) => { const p = new Path2D(d); if (lw) { g.lineWidth = lw; g.strokeStyle = c; g.stroke(p); } else { g.fillStyle = c; g.fill(p); } };
/** Hoja de la puerta: madera oscura con vidriera de ondas y pomo de latón. */
function door(w, h, right) {
  return bake(w, h, (g) => {
    if (right) { g.translate(w, 0); g.scale(-1, 1); }
    g.fillStyle = '#58301c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#643820' : '#4c2818'; g.fillRect((i * 37) % w, (i * 61) % h, 1, 60); }
    V(g, `M3 3H${w - 2}V${h - 3}H3Z`, '#8a5430', 2);
    const T = h * 0.6; V(g, `M12 ${T}V46Q12 14 ${w - 9} 14V${T}Z`, '#2c1408'); V(g, `M15 ${T - 3}V47Q15 18 ${w - 12} 18V${T - 3}Z`, '#183858');
    g.save(); g.beginPath(); g.clip(new Path2D(`M15 ${T - 3}V47Q15 18 ${w - 12} 18V${T - 3}Z`)); const C = ['#1c5878', '#207890', '#38a0a8', '#68c0b8'];
    for (let i = 0; i < 9; i++) V(g, `M0 ${T - i * 13}Q24 ${T - 16 - i * 13} 48 ${T - i * 13}T96 ${T - i * 13}V${T + 6}H0Z`, C[(8 - i) % 4]);
    V(g, `M${w - 12} 30A22 22 0 0 0 ${w - 12} 74Z`, '#ffe8a0'); V(g, `M${w - 12} 36A16 16 0 0 0 ${w - 12} 68Z`, '#fff8d8'); for (const [x, y, s] of [[34, 92, 1], [56, 108, 0.8], [30, 116, 0.7]]) V(g, `M${x} ${y}q${9 * s} ${-7 * s} ${17 * s} 0l${6 * s} ${-5 * s}v${10 * s}l${-6 * s} ${-5 * s}q${-8 * s} ${7 * s} ${-17 * s} 0Z`, '#ffb050');
    g.restore(); for (let i = 0; i < 5; i++) V(g, `M15 ${T - 14 - i * 20}Q50 ${T - 28 - i * 20} ${w - 12} ${T - 14 - i * 20}`, '#2c1408', 1.4); V(g, `M50 20V${T - 3}`, '#2c1408', 1.6);
    V(g, `M12 ${T + 10}H${w - 9}V${h - 12}H12Z`, '#3c2010'); V(g, `M16 ${T + 14}H${w - 13}V${h - 16}H16Z`, '#744426'); V(g, `M${w / 2} ${T + 20}L${w - 24} ${(T + h) / 2}L${w / 2} ${h - 22}L24 ${(T + h) / 2}Z`, '#905c34');
    g.fillStyle = '#ffd858'; g.beginPath(); g.arc(w - 6, h * 0.63, 3.2, 0, 7); g.fill(); V(g, `M${w - 8} ${h * 0.55}V${h * 0.71}`, '#b87820', 1.4);
  });
}
const toy = () => bake(19, 40, (g) => {   // reloj de arena
  V(g, 'M2 3H17V7H2ZM2 34H17V38H2Z', '#a86830'); V(g, 'M3 6V35M16 6V35', '#784418', 1.6); V(g, 'M5 7H14Q14 16 10.6 20Q14 24 14 34H5Q5 24 8.4 20Q5 16 5 7Z', '#b8e8f0'); V(g, 'M6 12H13Q12 17 9.5 19.6Q7 17 6 12ZM5.6 33Q6 27 9.5 26Q13 27 13.4 33Z', '#ffc848'); V(g, 'M9.5 19V27', '#ffc848', 0.8);
}, DARK);

/** Reparte las texturas en una sola imagen. */
function atlas() {
  const [c, g] = canvas(1024, 1024), at = {}; let x = 1, y = 1, row = 0;
  const add = (k, im) => { if (x + im.width + 1 > 1024) { x = 1; y += row + 1; row = 0; } g.drawImage(im, x, y); at[k] = [x, y, im.width, im.height]; x += im.width + 1; row = Math.max(row, im.height); };
  for (const id of BOOKS) { const [, , h, d] = SHELF[id]; add('t' + id, front(id, Math.round((d * BIG) / h), BIG)); } add('di', door(96, 226, false)); add('dd', door(96, 226, true));
  for (const id of BOOKS) { const [, , h, d] = SHELF[id]; add('h' + id, sheet(id, Math.round((d * BIG) / h) - 6, BIG - 6)); }
  for (const id of BOOKS) { add('l' + id, spine(id)); add('p' + id, leather(24, 40, ...WORLDS[id].cover)); add('g' + id, lining(id, 60, 86)); } FILL.forEach(([, , t, h, a], i) => add('f' + i, plain(t, h, a)));
  add('hojas', pages(30, 60)); add('fondo', wood(192, 100, '#6a3c22', '#3c1e10', 5)); add('tabla', wood(192, 30, '#b06c38', '#8a4e24', 2)); add('canto', wood(192, BOARD, '#d08c4c', '#94582a', 9)); add('lado', wood(80, 100, '#8a5028', '#6a381a', 3)); add('poste', wood(8, 220, '#b87038', '#84481e', 4)); add('zocalo', wood(192, 40, '#a4602e', '#6c3a1a', 7));
  add('pared', (() => { const [q, z] = canvas(64, 64); dither(z, 0, 0, 64, 64, ['#203848', '#182838'], 4); z.fillStyle = '#284858'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) z.fillRect(i * 8 + (j % 2) * 4, j * 8, 2, 2); return q; })()); add('reloj', toy()); add('candado', lock());
  add('si', (() => { const [q, z] = canvas(5, 5); z.fillStyle = DARK; z.fillRect(0, 0, 5, 5); z.fillStyle = '#ffe040'; z.fillRect(1, 1, 3, 3); return q; })()); add('no', (() => { const [q, z] = canvas(5, 5); z.fillStyle = DARK; z.fillRect(0, 0, 5, 5); z.fillStyle = '#806858'; z.fillRect(1, 1, 3, 3); return q; })());
  return { c, at };
}

// ------------------------------------------------------------ dibujo
const VS = `attribute vec3 p; attribute vec2 u; attribute float s; uniform vec3 cam; varying vec2 vu; varying float vs; varying float vz;
void main() { float w = (cam.z - p.z) / cam.z; vec2 q = cam.xy * w + (p.xy - cam.xy); gl_Position = vec4((q.x / 96.0 - w), (w - q.y / 128.0), -p.z / 500.0 * w, w); vu = u; vs = s; vz = p.z; }`;
const FS = `precision mediump float; varying vec2 vu; varying float vs; varying float vz; uniform sampler2D t; uniform float dim;
float bayer(vec2 a) { vec2 b = floor(mod(a, 2.0)), c = floor(mod(a / 2.0, 2.0)); return (4.0 * mod(b.x * 2.0 + b.y * 3.0, 4.0) + mod(c.x * 2.0 + c.y * 3.0, 4.0)) / 16.0; }
void main() { vec4 c = texture2D(t, vu); if (c.a < 0.5) discard; float k = vs * clamp(1.0 + min(vz, 0.0) / 120.0, 0.3, 1.0); if (vz < 12.0) k *= dim; gl_FragColor = vec4(floor(c.rgb * k * 31.0 + (k > 0.985 ? 0.5 : bayer(gl_FragCoord.xy))) / 31.0, 1.0); }`;

export class Shelf {
  constructor() { this.t = 0; this.door = 0; this.sel = null; this.k = 0; this.o = 0; this.want = false; this.opening = null; this.info = () => ({ open: true, stars: 0 }); }
  setup() {
    this.ready = true; const { c, at } = atlas(); this.im = c; this.at = at; const [q] = canvas(1, 1); this.gc = q; q.width = W; q.height = H; this.gc = document.createElement('canvas'); this.gc.width = W; this.gc.height = H;
    const gl = this.gl = this.gc.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
    this.gc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; }); this.gc.addEventListener('webglcontextrestored', () => { this.gl = gl; this.program(); }); this.program();
  }
  program() {
    const gl = this.gl, P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); } gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [['p', 3, 0], ['u', 2, 12], ['s', 1, 20]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(P, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 24, o); }); this.cam = gl.getUniformLocation(P, 'cam'); this.dim = gl.getUniformLocation(P, 'dim');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0.06, 0.08, 0.12, 1); gl.viewport(0, 0, W, H);
  }
  // ---- lo que se puede hacer con él
  pick(id) { if (this.sel && this.sel !== id) this.back = { id: this.sel, k: this.k }; this.sel = id; this.want = true; if (this.back) this.k = 0; this.o = 0; this.opening = null; }
  drop() { this.want = false; this.opening = null; }
  open(then) { this.opening = then; }
  get still() { return this.want && this.k >= 1 && !this.opening; }
  update(dt, door) {
    this.t += dt; this.door = clamp(this.door + (door ? dt / 1.15 : -dt / 0.8)); this.k = clamp(this.k + (this.want ? dt / 0.85 : -dt / 0.6)); if (this.back && (this.back.k -= dt / 0.6) <= 0) this.back = null;
    if (!this.want) this.o = Math.max(0, this.o - dt * 3); if (this.opening && this.k >= 1) { this.o += dt / 0.75; if (this.o >= 1) { const f = this.opening; this.opening = null; this.o = 1; f(); } } if (!this.want && !this.k) this.sel = null;
  }

  // ---- geometría
  quad(a, b, c, d, r, n, inset = 0) {   // esquinas: arriba-izq, arriba-der, abajo-der, abajo-izq
    const s = clamp(0.5 + 0.5 * n[2] - 0.26 * n[1] - 0.1 * n[0], 0.2, 1.12), [x, y, w, h] = r, u0 = (x + inset) / 1024, v0 = y / 1024, u1 = (x + w) / 1024, v1 = (y + h) / 1024;
    for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]]) this.v.push(p[0], p[1], p[2], u, v, s);
  }
  /** Caja con una textura por cara; m transforma cada punto. */
  box(x0, y0, z0, x1, y1, z1, f, m = (p) => p) {
    const P = (x, y, z) => m([x, y, z]), o = m([0, 0, 0]), N = (x, y, z) => { const q = m([x, y, z]); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; }, A = this.at, k = (n) => A[f[n] ?? f.all];
    if (k('front')) this.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), k('front'), N(0, 0, 1)); if (k('back')) this.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), k('back'), N(0, 0, -1));
    if (k('right')) this.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), k('right'), N(1, 0, 0)); if (k('left')) this.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), k('left'), N(-1, 0, 0));
    if (k('top')) this.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), k('top'), N(0, -1, 0)); if (k('bottom')) this.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), k('bottom'), N(0, 1, 0));
  }
  /** Libro: lomo, dos tapas y el bloque de hojas. k: 0 en la balda, 1 de frente. o: cuánto está abierta la tapa. */
  book(id, k, o, room) {
    const [x, t, h, d] = SHELF[id], base = BOOKS.indexOf(id) < 4 ? MID : LOW, w = h / BIG, z1 = D * (1 - w), a = part(k, 0, 0.42), b = part(k, 0.3, 1), oo = ease(o), th = b * (Math.PI / 2) + (k >= 1 ? Math.sin(this.t * 1.5) * 0.13 * (1 - oo) : 0), C = Math.cos(th), S = Math.sin(th), wide = d;
    const lean = this.nudge === id ? 2 : 0, px = x + t / 2 + (96 - (wide / 2) * (1 - oo) - x - t / 2) * b, py = base + (128 + (h / 2) - 11 * w - base) * b - a * (1 - b) * 3, pz = a * 62 * (1 - b) + (z1 - t / 2 + oo * 24) * b + lean;
    const m = (p) => { const q = [px + p[0] * C - p[2] * S, py + p[1], pz + p[0] * S + p[2] * C]; return k > 0 ? q : room(q); };
    const L = 'p' + id, r = t / 2;
    this.box(-r, -h, -3, r, 0, 0, { front: 'l' + id, all: L }, m); this.box(-r, -h, -d, -r + 2, 0, -2, { all: L }, m); this.box(-r + 2, -h + 2, -d + 2, r - 2, -2, -2, { right: 'h' + id, all: 'hojas' }, m);
    const f = -oo * 2.9, c = Math.cos(f), s = Math.sin(f), hinge = (p) => { const X = p[0] - r, Z = p[2]; return m([r + X * c + Z * s, p[1], -X * s + Z * c]); };
    this.box(r - 2, -h, -d, r, 0, 0, { right: 't' + id, left: 'g' + id, all: L }, hinge);
    if (k === 0) { const i = this.info(id); if (!i.open) this.flat('candado', x + t - 12, base - 13, 13, 14, 1.2, room); else for (let j = 0; j < 3; j++) this.flat(j < i.stars ? 'si' : 'no', x + r - 9 + j * 6.5, base - 9 + 5, 5, 5, 0.8, room); }
  }
  flat(n, x, y, w, h, z, m) { this.quad(m([x, y, z]), m([x + w, y, z]), m([x + w, y + h, z]), m([x, y + h, z]), this.at[n], [0, 0, 1]); }

  draw(g) {
    if (!this.ready) this.setup(); if (!this.gl) { this.plain(g); return; }
    const gl = this.gl, e = ease(this.door), far = 1 - e, yaw = far * (0.2 + Math.sin(this.t * 0.7) * 0.12), cy = Math.cos(yaw), sy = Math.sin(yaw), back = far * -46; this.v = [];
    const room = (p) => { const x = p[0] - 96, z = p[2] + 40; return [96 + x * cy + z * sy, p[1] + far * 4, -40 - x * sy + z * cy + back]; };
    const B = (x0, y0, z0, x1, y1, z1, f) => this.box(x0, y0, z0, x1, y1, z1, f, room);
    for (let i = -2; i < 5; i++) for (let j = -1; j < 4; j++) this.flat('pared', i * 90 - 30, j * 90 - 20, 90, 90, -230, (p) => p);
    // mueble: fondo, costados, baldas, cornisa y zócalo
    for (const y of [TOP, MID + BOARD]) this.flat('fondo', 6, y, 180, y === TOP ? MID - TOP : LOW - MID - BOARD, DEEP, room);
    B(-2, TOP - 4, DEEP, 6, LOW + 8, 8, { front: 'poste', all: 'lado' }); B(186, TOP - 4, DEEP, 194, LOW + 8, 8, { front: 'poste', all: 'lado' }); B(-6, -14, DEEP, 198, TOP, 12, { front: 'zocalo', all: 'tabla' }); B(6, MID, DEEP, 186, MID + BOARD, 6, { front: 'canto', all: 'tabla' }); B(-6, LOW, DEEP, 198, LOW + 60, 10, { front: 'zocalo', all: 'tabla' });
    FILL.forEach(([r, x, t, h], i) => { const y = r ? LOW : MID; B(x, y - h, -56 - i, x + t, y, -3 - (i % 3) * 3, { front: 'f' + i, top: 'hojas', all: 'f' + i }); });
    for (const [r, x, w, h, n, z] of TOYS) if (this.at[n]) this.flat(n, x, (r ? LOW : MID) - h, w, h, z, room);
    for (const id of BOOKS) if (id !== this.sel && id !== this.back?.id) this.book(id, 0, 0, room);
    if (this.door < 1) for (const s of [0, 1]) { const f = part(this.door, 0.12, 1) * 2.1 * (s ? 1 : -1), c = Math.cos(f), n = Math.sin(f), hx = s ? 194 : -2; this.box(0, 0, 0, 98, 226, 4, { front: s ? 'dd' : 'di', back: 'lado', all: 'poste' }, (p) => { const x = s ? p[0] - 98 : p[0]; return room([hx + x * c + p[2] * n, TOP - 24 + p[1], 13 - x * n + p[2] * c]); }); }
    const split = this.v.length / 6; if (this.back) this.book(this.back.id, this.back.k, 0, room); if (this.sel) this.book(this.sel, this.k || 1e-4, this.o, room);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.DYNAMIC_DRAW); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(this.cam, 96 + Math.sin(this.t * 0.55) * 34 * e * (1 - part(this.k, 0, 0.6)), 128 + Math.sin(this.t * 0.37) * 10 * e * (1 - part(this.k, 0, 0.6)), D); gl.uniform1f(this.dim, 1 - 0.5 * part(this.k, 0.1, 0.8)); gl.drawArrays(gl.TRIANGLES, 0, split); gl.uniform1f(this.dim, 1); gl.drawArrays(gl.TRIANGLES, split, this.v.length / 6 - split);
    g.drawImage(this.gc, 0, 0);
  }
  /** Sin WebGL: el mismo librero, de frente y sin profundidad. */
  plain(g) {
    const A = this.at, put = (n, x, y, w, h) => g.drawImage(this.im, ...A[n], Math.round(x), Math.round(y), Math.round(w), Math.round(h)); put('fondo', 0, 0, W, H); put('zocalo', 0, 0, W, TOP); put('canto', 0, MID, W, BOARD); put('zocalo', 0, LOW, W, H - LOW);
    FILL.forEach(([r, x, t, h], i) => put('f' + i, x, (r ? LOW : MID) - h, t, h)); for (const id of BOOKS) if (id !== this.sel) { const r = spineRect(id); put('l' + id, r.x, r.y, r.w, r.h); }
    if (this.door < 1) { const w = 96 * (1 - ease(this.door)); put('di', 0, 0, w, H); put('dd', W - w, 0, w, H); } if (this.sel) { const [, , w, h] = A['t' + this.sel], k = ease(this.k); g.globalAlpha = 0.5 * k; g.fillStyle = '#000000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; put('t' + this.sel, 96 - (w * k) / 2, 117 - h / 2, w * k, h); }
  }
}
