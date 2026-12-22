// Trazos comunes a todos los dibujos: formas con contorno de tinta, luz, sombra y rayado de grabado.
import { DARK } from './pixel.js';

export const TAU = Math.PI * 2, P = (s) => new Path2D(s);
export const E = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
const big = (p, k) => { const q = new Path2D(); q.rect(-400, -400, 1000, 1000); q.addPath(p, new DOMMatrix([1, 0, 0, 1, k, k])); return q; };
/** Forma con contorno, luz arriba a la izquierda y sombra abajo a la derecha. col = [luz, color, sombra] */
export function cel(g, p, [l, a, b], d = 3, line = DARK, lw = 2.6, rule = 'nonzero') {
  if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(p); }
  g.save(); g.clip(p, rule); g.fillStyle = a; g.fillRect(-300, -300, 1200, 1200);
  if (rule === 'nonzero') for (const [k, c] of [[1.4, l], [-d, b]]) { g.fillStyle = c; g.fill(big(p, k), 'evenodd'); }
  g.restore();
}
/** Como cel, con el rayado de los grabados antiguos entre la luz y la sombra. */
export function ink(g, p, [l, a, b], d = 3, lw = 2.2, line = '#2a1420') {
  if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(p); }
  g.save(); g.clip(p); g.fillStyle = a; g.fillRect(-60, -60, 900, 900); g.fillStyle = l; g.fill(big(p, 1.3), 'evenodd');
  g.save(); g.clip(big(p, -d * 2.4), 'evenodd'); g.strokeStyle = b; g.lineWidth = 0.75; g.beginPath(); for (let i = -240; i < 460; i += 2.5) { g.moveTo(i, -20); g.lineTo(i + 250, 480); } g.stroke(); g.restore();
  g.fillStyle = b; g.fill(big(p, -d), 'evenodd'); g.restore();
}
export const line = (g, s, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(s)); };
export const both = (g, s, c, w, o = DARK) => { line(g, s, o, w + 3.4); line(g, s, c, w); };
export const dot = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.fill(E(x, y, rx, ry)); };
export const fill = (g, s, c) => { g.fillStyle = c; g.fill(P(s)); };
