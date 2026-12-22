// El muñeco: un esqueleto con cuerpo de persona que se dibuja fotograma a fotograma, como en la animación clásica.
// Tiene huesos (cadera, columna, cuello, codos, rodillas), ropa y pelo que llegan un poco tarde, y una cara que actúa.
// Todo mira hacia la derecha, en tres cuartos. Los pies van en y = 96; un adulto mide unas 100 unidades.
import { mix } from './pixel.js';
import { P, E, TAU, cel, line, fill, dot } from './trazo.js';

const { cos, sin, hypot, max, min, sqrt, PI, atan2, abs } = Math, lerp = (a, b, k) => a + (b - a) * k;
const inks = new Map();
/** Tinta del color de cada prenda, muy oscura: el contorno no es negro, como en los dibujos pintados a mano. */
export const tinta = (c) => { const k = c[2]; if (!inks.has(k)) inks.set(k, mix(k, '#1c0a1c', 0.66)); return inks.get(k); };
/** Pinta una forma con su contorno, su luz y su sombra. */
export const C = (g, p, c, d = 2.4, lw = 2.3) => { if (p.linea) { g.strokeStyle = tinta(c); g.lineWidth = lw; g.stroke(p.linea); lw = 0; } cel(g, typeof p === 'string' ? P(p) : p, c, d, tinta(c), lw); };
export const Z = (g, s, c = '#2a1420', w = 1.3) => line(g, s, c, w);

// ------------------------------------------------------------ formas blandas
/** Curva que pasa por todos los puntos. */
export function curva(p, n = 6) {
  const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } o.push(p[p.length - 1]); return o;
}
const enlaza = (q, l) => l.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
/** Contorno cerrado y suave por esos puntos. */
export function blando(p, n = 5) { const m = p.length, l = curva([p[m - 1], ...p, p[0], p[1]], n).slice(n, n * (m + 1)), q = new Path2D(); enlaza(q, l); q.closePath(); return q; }
/** Tubo de grosor variable: brazos, piernas, trenzas, colas, tentáculos. */
export function tubo(p, w, n = 6, abierto = false) {
  const c = curva(p, n), L = [], R = [], m = c.length - 1; c.forEach((v, i) => { const a = c[max(0, i - 1)], b = c[min(m, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, k = (i / m) * (w.length - 1), j = Math.floor(k), h = lerp(w[j], w[min(j + 1, w.length - 1)], k - j) / 2; L.push([v[0] - (dy / l) * h, v[1] + (dx / l) * h]); R.push([v[0] + (dy / l) * h, v[1] - (dx / l) * h]); });
  const q = new Path2D(), e = c[m], f = c[m - 1], s = c[0], u = c[1], tip = (a, b, h) => { const l = hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + ((a[0] - b[0]) / l) * h, a[1] + ((a[1] - b[1]) / l) * h]; }, E1 = tip(e, f, w[w.length - 1] * 0.62), S1 = tip(s, u, w[0] * 0.4); enlaza(q, L); q.quadraticCurveTo(...E1, ...R[m]); for (let i = m - 1; i >= 0; i--) q.lineTo(...R[i]); q.quadraticCurveTo(...S1, ...L[0]); q.closePath();
  if (abierto) { const z = (q.linea = new Path2D()); enlaza(z, L.slice(1)); z.quadraticCurveTo(...E1, ...R[m]); for (let i = m - 1; i >= 1; i--) z.lineTo(...R[i]); }   // sin raya donde se une al cuerpo
  return q;
}
/** Dos huesos que llegan hasta B; pref dice hacia dónde se dobla el codo o la rodilla. */
function dobla(A, B, l1, l2, pref) {
  let dx = B[0] - A[0], dy = B[1] - A[1], d = hypot(dx, dy) || 0.01; const m = (l1 + l2) * 0.995; if (d > m) { dx *= m / d; dy *= m / d; d = m; } const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(0, l1 * l1 - a * a)), x = A[0] + (dx * a) / d, y = A[1] + (dy * a) / d, nx = (-dy / d) * h, ny = (dx / d) * h, s = nx * pref[0] + ny * pref[1] >= 0 ? 1 : -1; return [[x + nx * s, y + ny * s], [A[0] + dx, A[1] + dy]];
}

// ------------------------------------------------------------ la cara (el radio de la cabeza vale 10)
export const CRANEO = { nina: 'M-10.2 -1C-10.2 -7.5 -5.5 -10.6 0 -10.6C5 -10.6 8.600 -7.2 8.800 -2.6C8.700 -1.400 8.200 -0.600 8.500 0.8C9 3.2 7.600 5.8 5.600 7.6C4.200 8.900 2.400 9.500 0.600 9.200C-2 8.800 -4.200 8 -5.400 7C-8.400 6 -10.200 3 -10.200 -1Z', dama: 'M-9.6 -1C-9.6 -7.5 -5 -10.4 0 -10.4C4.8 -10.4 7.900 -7.400 8.200 -3C8.300 -1.400 7.700 -0.300 8 1C8.500 4.400 7.200 8.200 4.600 10.400C3 11.600 1 11.400 -1 10.200C-3 9.200 -4.600 8 -5.400 7C-8.400 5.600 -9.600 3 -9.600 -1Z',
  senor: 'M-9.8 -1C-9.8 -7.5 -5 -10.4 0 -10.4C5 -10.4 8 -7.4 8.2 -3.4C8.3 -1.8 7.700 -0.700 8 0.600L8.600 6C8.800 9.400 6.800 12 4 12.400C0.600 12.800 -3.600 10.800 -5.400 8C-8.400 6 -9.800 3 -9.800 -1Z' };
function ojo(g, x, y, rx, ry, p, f, lejos) {
  const o = p.ojo, col = tinta(f.piel), up = o > 1.6; if (o < 0.25 || up) { Z(g, up ? `M${x - rx} ${y + ry * 0.3}Q${x} ${y - ry * 1.1} ${x + rx} ${y + ry * 0.3}` : `M${x - rx} ${y}Q${x} ${y + ry * 0.7} ${x + rx} ${y}`, col, 1.5); return; }
  const h = ry * min(1.18, o), w = E(x, y, rx, h); g.fillStyle = '#fffdf6'; g.fill(w); g.save(); g.clip(w); const X = x + p.ix * rx * 0.42 + rx * 0.1, Y = y + p.iy * ry * 0.4 + ry * 0.06, s = o > 1.05 ? 0.72 : 1; dot(g, X, Y, rx * 0.74 * s, ry * 0.76 * s, f.iris || '#5a3418'); dot(g, X, Y + ry * 0.04, rx * 0.44 * s, ry * 0.5 * s, '#180c18'); g.restore();
  dot(g, X - rx * 0.26, Y - ry * 0.32, rx * 0.26, ry * 0.2, '#ffffff'); if (o < 0.8) { g.save(); g.clip(E(x, y, rx * 1.1, ry * 1.1)); g.fillStyle = f.piel[1]; g.fillRect(x - 4, y - ry * 1.3, 8, ry * 1.3 - h * 0.45); g.restore(); }
  const t = y - (o < 0.8 ? h * 0.5 : h * 0.98); Z(g, `M${x - rx * 1.1} ${lerp(t, y, 0.42)}Q${x - rx * 0.3} ${t - ry * 0.18} ${x + rx * 1.05} ${lerp(t, y, 0.3)}`, col, f.lash ? 1.7 : 1.3); if (f.lash) Z(g, lejos ? `M${x + rx * 0.9} ${lerp(t, y, 0.3)}l1.2 -1` : `M${x - rx} ${lerp(t, y, 0.42)}l-1.5 -0.9`, col, 1.2);
}
/** f: { piel, iris, ceja, lash, nariz, tipo, ojo (tamaño), rubor, labio } */
export function cara(g, f, p) {
  const T = p.g * 1.9, N = p.n * 1.7, k = f.ojo || 1, tp = f.tipo || 'nina', low = tp === 'nina' ? 0 : 1, ey = (low ? -0.3 : 0.9) + N, x1 = 0.8 + T, x2 = 6 + T * 0.75, rx = 1.95 * k * (low ? 1 : 1.12), ry = 2.75 * k * (low ? 1 : 1.14);
  if (f.rubor !== null) { dot(g, x1 - 1.6, ey + 4, 2.1, 1.3, f.rubor || '#f89c88'); dot(g, min(7.6, x2 + 0.8), ey + 3.7, 1.2, 1.2, f.rubor || '#f89c88'); }
  ojo(g, x2, ey, rx * 0.78, ry * 0.95, p, f, true); ojo(g, x1, ey, rx, ry, p, f, false);
  const by = ey - ry * (low ? 1.42 : 1.36) - p.cy * 1.5 - (p.ojo > 1.05 && p.ojo < 1.6 ? 0.7 : 0), w = f.grueso || (low ? 1.3 : 1.1), c = p.ce; Z(g, `M${x1 - 2.6} ${by + c * 1.5 + 0.5}Q${x1} ${by - 0.9} ${x1 + 2} ${by - c * 1.6 + 0.2}`, f.ceja || '#6c4018', w); Z(g, `M${x2 - 1.5} ${by - c * 1.6 + 0.2}Q${x2} ${by - 0.9} ${x2 + 1.7} ${by + c * 1.5 + 0.4}`, f.ceja || '#6c4018', w);
  const nx = 4.7 + T * 1.15, ny = (low ? 2.6 : 3.2) + N * 0.9, nc = mix(f.piel[2], '#6c2820', 0.25); if (f.nariz === 'gorda') { C(g, E(nx + 0.4, ny + 0.2, 2.6, 2.2), [f.piel[0], mix(f.piel[1], '#f07858', 0.35), f.piel[2]], 1.2, 1.4); } else if (f.nariz === 'gancho') C(g, `M${nx - 1} ${ny - 3.6}Q${nx + 5} ${ny - 2} ${nx + 6.4} ${ny + 3.4}Q${nx + 2.6} ${ny + 1.4} ${nx - 1} ${ny + 1.4}Z`, f.piel, 1.4, 1.4); else if (f.nariz) Z(g, `M${nx - 0.4} ${ny - 3}Q${nx + 2.2} ${ny + 0.2} ${nx + 1.6} ${ny + 0.9}Q${nx + 0.6} ${ny + 1.7} ${nx - 0.8} ${ny + 1.1}`, nc, 1.2); else Z(g, `M${nx - 0.6} ${ny + 0.5}Q${nx + 1} ${ny + 1} ${nx + 0.9} ${ny - 0.3}`, nc, 1.2);
  if (!f.sinBoca) boca(g, 4 + T * 1.1, (low ? 6.9 : 5.7) + N * 0.7, p.bo, f);
}
export function boca(g, x, y, b, f = {}) {
  const c = f.labio || '#8c2c34', D = '#701828', w = f.ancha || 1; g.save(); g.translate(x, y); g.scale(w, 1);
  if (b === 'abierta' || b === 'risa') { const q = P(b === 'risa' ? 'M-3.8 -1.6Q0.4 -0.6 4 -2.4Q4.600 3.6 0.4 3.8Q-3.6 3.6 -3.8 -1.6Z' : 'M-2.6 -0.900Q0.4 0 3 -1.600Q3.2 2.6 0.4 2.8Q-2.4 2.6 -2.6 -0.900Z'); g.fillStyle = D; g.fill(q); g.save(); g.clip(q); dot(g, 0.6, b === 'risa' ? 3.6 : 2.7, 2.2, 1.5, '#f07880'); g.fillStyle = '#ffffff'; g.fillRect(-5, -3, 10, b === 'risa' ? 2.6 : 2.4); g.restore(); g.strokeStyle = tinta(f.piel || ['', '', D]); g.lineWidth = 1; g.stroke(q); }
  else if (b === 'o' || b === 'grito') { const k = b === 'o' ? 1 : 1.7; dot(g, 0.3, 0.6, 1.4 * k, 1.8 * k, D); dot(g, 0.3, 0.6 + k * 0.9, 0.9 * k, 0.7 * k, '#e86878'); } else if (b === 'dientes') { const q = P('M-2.8 -1Q0.2 -1.8 3.2 -1.4Q3.6 1.2 2.6 1.8Q0 2.2 -2.4 1.6Q-3.2 0.4 -2.8 -1Z'); g.fillStyle = '#ffffff'; g.fill(q); g.strokeStyle = D; g.lineWidth = 1; g.stroke(q); Z(g, 'M-2.8 0.300H3.200M-0.9 -1.400V1.900M1.2 -1.500V1.900', D, 0.6); }
  else if (b === 'triste') Z(g, 'M-2.2 1.2Q0.3 -1.2 2.6 0.8', c, 1.3); else if (b === 'mueca') { Z(g, 'M-2.8 0.7Q0.6 1.7 3.4 -1.5', c, 1.4); Z(g, 'M3 -2.200l1.2 0.900', c, 1.1); } else if (b === 'recta') Z(g, 'M-1.800 0.2H2.2', c, 1.3); else Z(g, 'M-2.2 -0.4Q0.4 1.8 2.8 -0.900', c, 1.3); g.restore();
}

// ------------------------------------------------------------ actuación: de una pose clave a otra
const REPOSO = { x: 0, y: 0.02, s: 0, t: 0.02, c: 0, k: 0, g: 0, n: 0, ax: -0.3, ay: 0.9, bx: 0.34, by: 0.88, ma: 0, mb: 0, px: -5, py: 0, pr: 0, qx: 6, qy: 0, qr: 0, sq: 1, v: 0, u: 0, ojo: 1, ix: 0.2, iy: 0, ce: 0, cy: 0, bo: 'sonrisa' };
const suave = (k) => k * k * (3 - 2 * k);
/** claves: [[momento, cambios], …]. Lo que no se dice en una clave se queda como en la base. */
function clave(k, base, claves) {
  let i = 0; while (i < claves.length - 1 && claves[i + 1][0] <= k) i++; const [t0, a] = claves[i], [t1, b] = claves[i + 1] || [1, claves[0][1]], q = suave((k - t0) / (t1 - t0 || 1)), A = { ...base, ...a }, B = { ...base, ...b }, o = {}; for (const n in A) o[n] = typeof A[n] === 'number' && n !== 'ma' && n !== 'mb' ? lerp(A[n], B[n], q) : q < 0.5 ? A[n] : B[n]; return o;
}
const parpa = (k, a, b) => (k >= a && k < b ? 0 : 1);
export const ACTOS = {
  // respira, cambia el peso de pierna, mira alrededor y parpadea
  calma: { n: 14, fps: 8, f: (k, b) => { const w = k * TAU, r = sin(w * 2) * 0.5 + 0.5, m = sin(w); return { ...b, x: b.x + m * 1.5, y: b.y + r * 0.012, t: b.t + m * 0.025, k: b.k - m * 0.05, ay: b.ay - r * 0.02, by: b.by - r * 0.02, bx: b.bx + m * 0.02, g: b.g + (k > 0.5 && k < 0.92 ? -0.5 : 0.15), ix: k > 0.46 && k < 0.88 ? -0.7 : 0.45, ojo: b.ojo * (parpa(k, 0.44, 0.52) && parpa(k, 0.9, 0.97)), v: m * 0.25, u: r * 0.05 }; } },
  // toma impulso, salta, flota, cae y amortigua
  alegre: { n: 12, fps: 12, f: (k, b) => clave(k, { ...b, bo: 'abierta', cy: 0.6 }, [[0, {}], [0.16, { y: 0.17, t: 0.26, c: 0.15, k: 0.1, sq: 0.95, ax: -0.7, ay: 0.55, bx: -0.2, by: 0.75, ojo: 0, u: -0.2, bo: 'sonrisa' }], [0.34, { s: 8, t: -0.05, sq: 1.05, ax: -0.42, ay: -0.86, bx: 0.5, by: -0.84, ma: 1, mb: 1, pr: 0.7, qr: 0.8, u: -0.7, px: -4, qx: 4, ojo: 1.7 }], [0.5, { s: 13, y: 0.02, t: -0.1, k: -0.12, ax: -0.56, ay: -0.8, bx: 0.62, by: -0.78, ma: 1, mb: 1, px: -7, py: 6, pr: 0.9, qx: 7, qy: 2, qr: 0.4, u: 0.2, ojo: 1.7 }], [0.66, { s: 6, ax: -0.72, ay: -0.5, bx: 0.76, by: -0.48, ma: 1, mb: 1, pr: 0.4, qr: 0.4, u: 0.9, ojo: 1.7 }], [0.78, { y: 0.15, t: 0.12, sq: 0.94, ax: -0.75, ay: 0.2, bx: 0.8, by: 0.2, ma: 1, mb: 1, u: 0.6, k: 0.08 }], [0.9, { y: 0, sq: 1.02, u: -0.2 }]]) },
  // se encoge, se lleva las manos al pecho y tiembla
  susto: { n: 6, fps: 12, f: (k, b) => { const j = Math.round(k * 6) % 2 ? 1 : -1; return { ...b, x: -2 + j * 0.5, y: 0.13, t: -0.16, c: 0.32, k: 0.06 + j * 0.02, ax: 0.42, ay: 0.12 + j * 0.02, bx: 0.02, by: 0.16 - j * 0.02, ma: 1, mb: 1, px: -2, qx: 3, ojo: 1.25, ix: 0.9, iy: -0.1, ce: 1, cy: 0.9, bo: k < 0.5 ? 'triste' : 'dientes', v: j * 0.12, g: 0.1 }; } },
  // ocho dibujos: contacto, caída, paso y subida, con cada pierna
  anda: { n: 8, fps: 11, f: (k, b) => { const w = k * TAU, A = 10.5, pie = (q) => { q = ((q % 1) + 1) % 1; return q < 0.5 ? [A - q * 4 * A, 0, q < 0.08 ? -0.35 : q > 0.4 ? (q - 0.4) * 4 : 0] : [-A + (q - 0.5) * 4 * A, sin((q - 0.5) * TAU) * 6, 0.5 - (q - 0.5) * 1.8]; }, P1 = pie(k), Q1 = pie(k + 0.5); return { ...b, y: 0.045 - 0.035 * cos(w * 2 + 0.7), t: b.t + 0.09, k: b.k + sin(w * 2) * 0.03, ax: b.libreA === 0 ? b.ax : -0.06 - cos(w) * 0.5, ay: b.libreA === 0 ? b.ay : 0.86, bx: b.libreB === 0 ? b.bx : 0.06 + cos(w) * 0.5, by: b.libreB === 0 ? b.by : 0.86, px: P1[0] - 1, py: P1[1], pr: P1[2], qx: Q1[0] + 1, qy: Q1[1], qr: Q1[2], v: 0.8 + sin(w * 2) * 0.25, u: 0.15 + cos(w * 2) * 0.15 }; } },
  // saluda con la mano en alto
  saluda: { n: 10, fps: 12, f: (k, b) => { const w = sin(k * TAU * 2), e = suave(min(1, min(k, 1 - k) * 7)); return { ...b, y: b.y + abs(w) * 0.012, t: b.t - 0.04 * e, k: b.k - 0.12 * e, ax: lerp(b.ax, -0.5 + w * 0.2, e), ay: lerp(b.ay, -0.78, e), ma: e > 0.4 ? 1 : b.ma, bo: 'abierta', cy: 0.6 * e, ojo: k > 0.7 ? 1.7 : 1, x: b.x - e, v: w * 0.2, g: b.g + 0.2 }; } },
  // levanta la vista y señala al cielo
  senala: { n: 10, fps: 12, f: (k, b) => clave(k, { ...b }, [[0, {}], [0.14, { y: 0.08, t: 0.12, by: 0.5, bx: 0.1 }], [0.32, { t: -0.1, k: -0.26, n: -0.6, bx: 0.6, by: -0.8, mb: 3, iy: -0.9, bo: 'abierta', cy: 1, ax: -0.55, ay: 0.75, ma: 1, ojo: 1.1, u: 0.3 }], [0.6, { t: -0.12, k: -0.3, n: -0.65, bx: 0.64, by: -0.78, mb: 3, iy: -0.9, bo: 'abierta', cy: 1, ax: -0.6, ay: 0.7, ma: 1, ojo: 1.1, y: 0 }], [0.8, { t: -0.08, k: -0.2, n: -0.5, bx: 0.58, by: -0.7, mb: 3, iy: -0.8, bo: 'abierta', cy: 0.8, ma: 1, ojo: 1.7 }]]) },
  // se viene abajo
  pena: { n: 8, fps: 7, f: (k, b) => { const r = sin(k * TAU); return { ...b, y: 0.07 + r * 0.01, t: 0.2 + r * 0.015, c: 0.36, k: 0.24 + r * 0.03, n: 0.7, ax: 0.1, ay: 0.92, bx: 0.16, by: 0.9, ma: 0, mb: 0, ojo: k > 0.6 ? 0 : 0.6, iy: 0.7, ce: 1, bo: 'triste', v: r * 0.1 }; } },
  // ---- los malos
  // se frota las manos, se balancea y mira de reojo
  acecha: { n: 14, fps: 9, f: (k, b) => { const w = k * TAU, r = sin(w * 3); return { ...b, x: b.x + sin(w) * 2, y: b.y + 0.03 + sin(w * 2) * 0.012, t: b.t + 0.1 + sin(w) * 0.03, c: 0.12, k: b.k + 0.04 - sin(w) * 0.05, ax: b.libreA === 0 ? b.ax : 0.5 + r * 0.05, ay: b.libreA === 0 ? b.ay : 0.42 + cos(w * 3) * 0.04, bx: b.libreB === 0 ? b.bx : 0.12 - r * 0.05, by: b.libreB === 0 ? b.by : 0.5 - cos(w * 3) * 0.04, ma: b.libreA === 0 ? b.ma : 1, mb: b.libreB === 0 ? b.mb : 1, ce: -0.9, bo: 'mueca', ojo: 0.72 * parpa(k, 0.62, 0.7), ix: k < 0.5 ? 0.8 : 0.1, v: sin(w) * 0.3 }; } },
  // se ríe echando la cabeza atrás
  rie: { n: 8, fps: 12, f: (k, b) => { const r = abs(sin(k * TAU)); return { ...b, y: 0.03 + r * 0.03, t: -0.12 - r * 0.05, c: -0.1, k: -0.26 - r * 0.08, ax: b.libreA === 0 ? b.ax : -0.62, ay: b.libreA === 0 ? b.ay : 0.42 - r * 0.05, bx: b.libreB === 0 ? b.bx : 0.62, by: b.libreB === 0 ? b.by : 0.42 - r * 0.05, ma: b.libreA === 0 ? b.ma : 2, mb: b.libreB === 0 ? b.mb : 2, px: -8, qx: 8, ce: -0.8, bo: 'risa', ojo: r > 0.4 ? 1.7 : 0.8, u: r * 0.3, sq: 1 - r * 0.02 }; } },
  // coge impulso y lanza la trampa
  ataca: { n: 10, fps: 12, f: (k, b) => clave(k, { ...b, ce: -1, bo: 'risa' }, [[0, {}], [0.24, { x: -4, y: 0.12, t: -0.32, k: -0.1, ax: -0.86, ay: -0.3, bx: 0.3, by: -0.92, ma: 1, mb: 1, px: -10, qx: 5, qy: 3, bo: 'dientes', v: -0.4 }], [0.42, { x: 7, y: 0.1, t: 0.36, c: 0.1, k: -0.16, ax: 0.94, ay: 0.02, bx: 0.98, by: -0.16, ma: 1, mb: 1, px: -11, pr: 0.6, qx: 14, v: 1.2, u: 0.5, sq: 1.02, ojo: 1.15 }], [0.72, { x: 6, y: 0.11, t: 0.32, k: -0.14, ax: 0.9, ay: 0.06, bx: 0.96, by: -0.12, ma: 1, mb: 1, px: -11, pr: 0.5, qx: 13, v: 0.4, u: 0.2, ojo: 1.1 }]]) },
  // retrocede con los brazos por delante
  huye: { n: 6, fps: 12, f: (k, b) => { const j = Math.round(k * 6) % 2 ? 1 : -1; return { ...b, x: -5 + j * 0.6, y: 0.08, t: -0.3, k: -0.1 + j * 0.03, c: 0.1, ax: 0.62, ay: -0.3 + j * 0.05, bx: 0.8, by: -0.42 - j * 0.05, ma: 1, mb: 1, px: -9, qx: 6, qy: 3, qr: -0.4, ojo: 1.25, ix: 0.8, ce: 0.9, cy: 1, bo: 'grito', v: -0.7 + j * 0.1, u: 0.3 }; } },
};

// ------------------------------------------------------------ el cuerpo
// medidas: R cabeza · pierna · torso · brazo · hombro/cintura/cadera (medio ancho) · ab, lb: grosor de brazo y pierna
export const TALLA = { nina: { R: 13.4, pierna: 27, torso: 22.5, brazo: 22, hombro: 7.2, cintura: 5.8, cadera: 7, ab: 5, lb: 6, cuello: 2.6 }, dama: { R: 11.6, pierna: 40, torso: 29, brazo: 30, hombro: 8.4, cintura: 5.8, cadera: 8.2, ab: 4.8, lb: 6.4, cuello: 4.4 }, senor: { R: 11.8, pierna: 39, torso: 31, brazo: 31, hombro: 11, cintura: 8.6, cadera: 8.2, ab: 6, lb: 7.6, cuello: 3.4 }, ancho: { R: 12.2, pierna: 30, torso: 33, brazo: 31, hombro: 13, cintura: 14, cadera: 13, ab: 7.6, lb: 9, cuello: 2 }, abuela: { R: 12.4, pierna: 25, torso: 27, brazo: 26, hombro: 9.6, cintura: 9.6, cadera: 11, ab: 6, lb: 7, cuello: 2 } };
const MANO = 'M-1 -1.9Q1.6 -2.7 3.700 -1.7Q5.4 -0.4 4.4 1.300Q2.4 2.700 -1 1.900Z';
export function mano(g, x, y, a, f, c, k = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); const t = tinta(c); g.lineCap = 'round';
  if (f === 1) { const D = [[-0.75, 4.6], [-0.25, 5.4], [0.2, 5.2], [0.66, 4.4], [-1.6, 3.8]], tr = (w, q) => { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); for (const [b, l] of D) { g.moveTo(1.2, 0); g.lineTo(1.2 + cos(b) * l, sin(b) * l); } g.stroke(); }; tr(3.5, t); g.fillStyle = t; g.fill(E(1.4, 0, 3.4, 3.3)); tr(1.8, c[1]); g.fillStyle = c[1]; g.fill(E(1.4, 0, 2.5, 2.4)); dot(g, 1, -0.6, 1.4, 1.2, c[0]); }
  else if (f === 2 || f === 3) { if (f === 3) { Z(g, 'M2 -0.8L8 -1', t, 3.6); Z(g, 'M2 -0.8L8 -1', c[1], 1.900); } C(g, E(1.900, 0, 3, 2.9), c, 1.4, 1.9); Z(g, 'M2.4 -0.6H4.4M2.4 0.9H4.2', t, 0.7); } else { C(g, MANO, c, 1.300, 1.9); Z(g, 'M1 -2Q2.4 -0.4 2.600 0.6', t, 0.8); } g.restore();
}
const PIE = 'M-3 -3.8L2.4 -4Q3.6 -2.2 6.6 -1.8Q8.4 -0.2 7.4 0.6H-2.9Q-4 -1.4 -3 -3.8Z';
/** Dibuja a alguien. S: cómo es (medidas, colores, ropa y pelo). p: pose. */
export function persona(g, S, p) {
  const M = { ...TALLA[S.talla || 'nina'], ...S.medidas }, L1 = M.pierna * 0.5, L2 = M.pierna * 0.5, A1 = M.brazo * 0.5, A2 = M.brazo * 0.5, suelo = 96, piel = S.piel;
  g.save(); g.lineJoin = g.lineCap = 'round'; g.translate(50, suelo); g.scale(1 / sqrt(p.sq), p.sq); g.translate(-50, -suelo);
  const H = [50 + p.x, suelo - 3.8 - M.pierna * (1 - p.y) - p.s], a = p.t, b = p.t + p.c, up = (q) => [sin(q), -cos(q)], m1 = up(a), m2 = up(b), W = [H[0] + m1[0] * M.torso * 0.48, H[1] + m1[1] * M.torso * 0.48], N = [W[0] + m2[0] * M.torso * 0.52, W[1] + m2[1] * M.torso * 0.52];
  const eje = (v) => { const q = 1 - v, t = [2 * W[0] - (N[0] + H[0]) / 2, 2 * W[1] - (N[1] + H[1]) / 2]; return [q * q * N[0] + 2 * q * v * t[0] + v * v * H[0], q * q * N[1] + 2 * q * v * t[1] + v * v * H[1]]; }, ang = (v) => lerp(b, a, v), wide = (v) => (v < 0.6 ? lerp(M.hombro, M.cintura, suave(v / 0.6)) : lerp(M.cintura, M.cadera, suave((v - 0.6) / 0.4)));
  /** Punto del torso: u de lado a lado (-1 a 1), v de los hombros (0) a la cadera (1). */
  const tor = (u, v) => { const [x, y] = eje(v), q = ang(v), w = wide(v) * u; return [x + cos(q) * w, y + sin(q) * w]; }, D = (l) => 'M' + l.map((q) => q.map((n) => n.toFixed(2)).join(' ')).join('L');
  const cab = p.k + b * 0.6, base = [N[0] + m2[0] * M.cuello, N[1] + m2[1] * M.cuello], K = [base[0] + sin(cab) * M.R * 0.86 + M.R * 0.12, base[1] - cos(cab) * M.R * 0.86];
  const s1 = tor(-0.92, 0.1), s2 = tor(0.84, 0.1), h1 = [H[0] - M.cadera * 0.5, H[1]], h2 = [H[0] + M.cadera * 0.48, H[1] - 0.4], f1 = [50 + p.px, suelo - p.py - p.s - 3.4], f2 = [50 + p.qx, suelo - p.qy - p.s - 4.2];
  const [k1, e1] = dobla(h1, f1, L1, L2, [1, 0]), [k2, e2] = dobla(h2, f2, L1, L2, [1, 0]), c1 = [s1[0] + p.ax * M.brazo, s1[1] + p.ay * M.brazo], c2 = [s2[0] + p.bx * M.brazo, s2[1] + p.by * M.brazo], [j1, w1] = dobla(s1, c1, A1, A2, [-1, 0.45]), [j2, w2] = dobla(s2, c2, A1, A2, [1, 0.45]);
  const J = { M, S, p, H, W, N, K, tor, D, s1, s2, h1, h2, e1, e2, j1, j2, w1, w2, cab, eje, ang, suelo, wide };
  const cabeza = (f) => { if (!f) return; g.save(); g.translate(...K); g.rotate(cab); g.scale(M.R / 10, M.R / 10); f(g, p, J); g.restore(); };
  const pierna = (h, k, e, r, q) => { const c = S.pierna || piel, z = S.zapato; if (S.sinPiernas) return; if (S.pata && q === 1) { const W = ['#e0b070', '#a86c34', '#5c3418']; C(g, tubo([h, [lerp(h[0], k[0], 0.5), lerp(h[1], k[1], 0.5)], k], [M.lb * 1.35, M.lb * 1.2, M.lb * 1.05]), S.pantalon, 2.2); C(g, tubo([k, [lerp(k[0], e[0], 0.5), lerp(k[1], e[1], 0.5)], [e[0], e[1] + 3]], [6.4, 4, 3]), W, 1.6); return; } if (S.pantalon) C(g, tubo([h, k, e], [M.lb * 1.35, M.lb * 1.1, M.lb * (S.pernera || 0.95)]), S.pantalon, 2.2); else C(g, tubo([h, k, e], [M.lb * 1.1, M.lb, M.lb * 0.74]), c, 1.8); if (S.bota) { const m = [lerp(k[0], e[0], 0.25), lerp(k[1], e[1], 0.25)]; C(g, tubo([m, [lerp(m[0], e[0], 0.5), lerp(m[1], e[1], 0.5)], e], [M.lb * 1.15, M.lb * 0.98, M.lb * 0.85]), z, 2); } g.save(); g.translate(e[0], e[1] + 3.6); g.rotate(r * 0.9); g.scale(M.lb / 6.4, M.lb / 6.4); C(g, PIE, z, 1.8, 2.1); g.restore(); S.enPierna?.(g, J, h, k, e, q); };
  const brazo = (s, j, w, f, q) => { const c = S.manga || S.torso, an = atan2(w[1] - j[1], w[0] - j[0]), n = S.guante || piel; S.trasMano?.(g, J, w, an, q); if (S.mangaCorta) { C(g, tubo([s, j, w], [M.ab, M.ab * 0.9, M.ab * 0.72]), S.antebrazo || piel, 1.6); const u = S.mangaCorta; C(g, tubo([s, [lerp(s[0], j[0], u * 0.6), lerp(s[1], j[1], u * 0.6)], [lerp(s[0], j[0], u), lerp(s[1], j[1], u)]], [M.ab * 1.3, M.ab * 1.55, M.ab * 1.3], 6, true), c, 2); } else C(g, tubo([s, j, w], [M.ab * 1.3, M.ab * 1.12, M.ab * (S.campana || 0.98)], 6, true), c, 2); if (S.puno) C(g, tubo([[lerp(j[0], w[0], 0.86), lerp(j[1], w[1], 0.86)], w], [M.ab * 1.25, M.ab * 1.3]), S.puno, 1.2, 1.9); if (!S.sinManos) mano(g, w[0], w[1], an, f, n, M.ab / 5.4); S.enMano?.(g, J, w, an, q); };
  const capa = (o) => { // cae de los hombros y vuela cuando se mueve
    const y = lerp(N[1], suelo - p.s, o.largo), l = -p.v * o.vuelo, A = tor(-1.02, 0.06), B = tor(0.7, 0.03), k = 1 + max(0, p.u) * 0.3, mx = H[0] + l, yy = y - max(0, p.u) * 8 - abs(l) * 0.3, half = o.ancho * k; const q = new Path2D(); q.moveTo(...A); q.quadraticCurveTo(A[0] - half * 0.45 + l * 0.3, lerp(A[1], yy, 0.45), mx - half, yy); const n = 4; for (let i = 0; i < n; i++) { const x0 = mx - half + (i / n) * half * 2, x1 = mx - half + ((i + 1) / n) * half * 2; q.quadraticCurveTo((x0 + x1) / 2, yy + (i % 2 ? 1 : 4.4), x1, yy - (i === n - 1 ? 2 : 0)); } q.quadraticCurveTo(B[0] + half * 0.32 + l * 0.3, lerp(B[1], yy, 0.45), ...B); q.closePath(); C(g, q, o.c, 4); for (const u of [-0.45, 0.1]) Z(g, `M${lerp(A[0], B[0], (u + 1) / 2)} ${A[1] + 12}Q${mx + u * half * 0.8} ${lerp(A[1], yy, 0.6)} ${mx + u * half} ${yy - 1}`, o.c[2], 1.5); };
  const falda = (o) => { // de la cintura al bajo: la empujan las rodillas y la retrasa el aire
    const T = o.desde ?? 0.62, A = tor(-1, T), B = tor(1, T), y = lerp(H[1], suelo - p.s, o.largo) - max(0, p.u) * (o.vuelo || 5), l = -p.v * (o.vuelo || 5), k = 1 + max(0, p.u) * 0.22, x0 = min(H[0] - o.ancho * k + l, k1[0] - 5, e1[0] - 4), x1 = max(H[0] + o.ancho * k + l * 0.6, k2[0] + 5, k1[0] + 5, o.largo > 0.7 ? e2[0] + 3 : 0), q = new Path2D(); q.moveTo(...A); q.bezierCurveTo(A[0] - M.cadera * 0.55, H[1] + 1, x0 + 1, lerp(H[1], y, 0.6), x0, y); const n = 4; for (let i = 0; i < n; i++) { const a0 = lerp(x0, x1, i / n), a1 = lerp(x0, x1, (i + 1) / n); q.quadraticCurveTo((a0 + a1) / 2, y + (i % 2 ? 1.2 : 3.6) + 1, a1, y); } q.bezierCurveTo(x1 - 1, lerp(H[1], y, 0.6), B[0] + M.cadera * 0.5, H[1] + 1, ...B); q.closePath(); C(g, q, o.c, 3.6); J.falda = q; J.bajo = [x0, x1, y]; for (const u of o.pliegues || [0.3, 0.62]) Z(g, `M${lerp(A[0], B[0], u)} ${A[1] + 5}Q${lerp(A[0], B[0], u)} ${lerp(A[1], y, 0.5)} ${lerp(x0, x1, u)} ${y}`, o.c[2], 1.4); if (o.borde) { g.save(); g.clip(q); g.translate(0, -(o.alto || 3.4)); g.strokeStyle = o.borde; g.lineWidth = o.gordo || 1.8; const z = new Path2D(); z.moveTo(x0 - 2, y + 1); for (let i = 0; i < n; i++) { const a0 = lerp(x0, x1, i / n), a1 = lerp(x0, x1, (i + 1) / n); z.quadraticCurveTo((a0 + a1) / 2, y + (i % 2 ? 1.2 : 3.6) + 1, a1, y); } g.stroke(z); g.restore(); } o.mas?.(g, J, q); };
  // ---- de atrás hacia delante
  const alto1 = w1[1] < s1[1] - 2 || hypot(w1[0] - K[0], w1[1] - K[1]) < M.R * 1.3, alto2 = hypot(w2[0] - K[0], w2[1] - K[1]) < M.R * 1.15 && p.by < 0.4; S.fondo?.(g, J); if (S.capa) capa(S.capa); cabeza(S.pelo?.detras); if (!alto2) brazo(s2, j2, w2, p.mb, 2); pierna(h2, k2, e2, p.qr, 2); pierna(h1, k1, e1, p.pr, 1); S.sobrePiernas?.(g, J);
  if (S.falda && S.falda.debajo) falda(S.falda);
  { const pz = S.panza || 0, bu = S.busto || 0; C(g, tubo([[lerp(N[0], base[0], -0.6), lerp(N[1], base[1], -0.6)], base, [K[0] - M.R * 0.14, K[1] + M.R * 0.5]], [M.R * 0.62, M.R * 0.52, M.R * 0.56]), piel, 1.4, 2); const l = [tor(-0.62, -0.02), tor(-1.02, 0.1), tor(-1, 0.34), tor(-1, 0.62), tor(-1.02, 1), tor(0, 1.06), tor(1.02, 1), tor(1 + pz, 0.66), tor(1 + bu + pz * 0.4, 0.36), tor(0.98, 0.1), tor(0.55, -0.02)]; J.torso = blando(l); C(g, J.torso, S.torso, 3); }
  if (S.falda && !S.falda.debajo) falda(S.falda); S.ropa?.(g, J); if (!alto1) brazo(s1, j1, w1, p.ma, 1); S.cuello?.(g, J);
  cabeza((z) => { if (S.testa) { S.testa(z, p, J); return; } C(z, CRANEO[S.cara?.tipo || (S.talla === 'dama' ? 'dama' : S.talla && S.talla !== 'abuela' ? 'senor' : 'nina')], piel, 2.2, 2.1); if (!S.sinOreja) { C(z, E(-5 + p.g * 0.6, 1.800 + p.n, 1.9, 2.5), piel, 1, 1.5); } cara(z, { piel, tipo: S.talla === 'nina' || !S.talla ? 'nina' : 'senor', ...S.cara }, p); }); cabeza(S.barba); cabeza(S.pelo?.delante); cabeza(S.gorro);
  if (alto2) brazo(s2, j2, w2, p.mb, 2); if (alto1) brazo(s1, j1, w1, p.ma, 1); S.encima?.(g, J); g.restore(); return J;
}
/** Dónde cae la cara en reposo: [x, y, radio]. */
export const rostro = (S) => { const M = { ...TALLA[S.talla || 'nina'], ...S.medidas }, b = { ...REPOSO, ...S.pose }; return [50 + sin(b.t + b.c * 0.5) * M.torso + M.R * 0.3, 92.2 - M.pierna * (1 - b.y) - M.torso * cos(b.t + b.c * 0.6) - M.cuello - M.R * 0.8, M.R]; };
/** Un personaje a partir de su ficha: (g, acto, fase de 0 a 1). */
export const actor = (S) => { const f = (g, acto, k) => persona(g, S, pose(S, acto, k)); f.rostro = rostro(S); return f; };
export function pose(S, acto, k) { const b = { ...REPOSO, ...S.pose }, p = ACTOS[acto].f(k, b); return S.actua ? { ...p, ...S.actua(p, acto, k, b) } : p; }
export { fill, dot, E, P, lerp, dobla, clave, suave };
