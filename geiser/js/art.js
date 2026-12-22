// Piezas sueltas de las pantallas: fondo marino, papel, estrellas y retratos. Los personajes están en reparto.js.
import { bake, dither, DARK, fotograma } from './pixel.js';
import { P, cel, line, dot, fill } from './trazo.js';
import { CAST } from './reparto.js';

const store = new Map();
const keep = (key, f) => { if (!store.has(key)) store.set(key, f()); return store.get(key); };
/** Personaje de cuerpo entero en n×n. */
export const retrato = (id, n, acto) => keep('r' + id + n + acto, () => { const c = document.createElement('canvas'), k = n / 122; c.width = c.height = n; const [im, x, y] = fotograma(Math.ceil(n * 1.3), Math.ceil(n * 1.3), (g) => { g.scale(k, k); g.translate(26, 38); CAST[id](g, acto, acto === 'alegre' ? 0.44 : 0.1); }); c.getContext('2d').drawImage(im, x - Math.round(15 * k), y - Math.round(14 * k)); return c; });

/** Decorado submarino, detrás del pozo. r: azar con semilla. */
export function seabed(kind, w, h, r) {
  return bake(w, h, (g) => {
    [10, 34, 58, 84, 108, 134, 158, 184].forEach((x, i) => {
      const k = h * r(0.3, 0.62);
      g.save(); g.translate(x + r(-6, 6), h);
      if (kind === 'bosque' || kind === 'isla') { const n = kind === 'bosque' ? 1.35 : 0.75; for (const d of [-7, 2, 9]) { const s = `M${d} 0C${d + 12} ${-k * n * 0.3} ${d - 14} ${-k * n * 0.6} ${d + 5} ${-k * n * (d === 2 ? 1 : 0.75)}`; line(g, s, '#083830', 8); line(g, s, i % 2 ? '#38a858' : '#1c7850', 5); line(g, s, i % 2 ? '#80d868' : '#40a060', 1.4); } } else if (kind === 'coral') {
        const c = [['#ffb090', '#f06050', '#902840'], ['#fff090', '#f0b030', '#986018'], ['#ffb8e0', '#e060a8', '#803070']][i % 3], br = (x0, y0, a, l, d) => { const x1 = x0 + Math.sin(a) * l, y1 = y0 - Math.cos(a) * l, s = `M${x0} ${y0}L${x1} ${y1}`; line(g, s, c[2], 6 + d * 2.2); if (d) { br(x1, y1, a - 0.6, l * 0.7, d - 1); br(x1, y1, a + 0.5, l * 0.72, d - 1); } line(g, s, c[1], 3 + d * 2.2); line(g, s, c[0], 1.2); }; br(0, 0, 0, k * 0.36, 2);
      } else if (kind === 'hielo') cel(g, P(`M-13 0L-3 ${-k * 1.1}L3 ${-k * 1.1}L14 0Z`), ['#ffffff', '#a8d8f0', '#5898c8'], 5, '#285888'); else if (kind === 'esmeralda') cel(g, P(`M-11 0L-9 ${-k * 0.8}L0 ${-k * 1.1}L9 ${-k * 0.8}L11 0Z`), i % 2 ? ['#d0ffc0', '#30b868', '#106040'] : ['#fff8a0', '#d8b030', '#806010'], 5, '#083828'); else if (kind === 'arcos') { cel(g, P(`M-9 0V${-k}H9V0Z`), ['#ffd0a0', '#b86850', '#602840'], 5, '#301028'); cel(g, P(`M-13 ${-k}Q-12 ${-k - 8} 0 ${-k - 18}Q12 ${-k - 8} 13 ${-k}Z`), ['#ffe890', '#d08828', '#784010'], 3, '#301028'); line(g, `M-8 ${-k * 0.3}H8M-8 ${-k * 0.62}H8`, '#ffd038', 2.4); } else if (kind === 'libros') { let y = 0; for (let j = 0; y > -k; j++) { const t = 9 + ((i + j) % 3) * 3, d = ((i * 3 + j * 5) % 7) - 3; cel(g, P(`M${-13 + d} ${y}V${y - t}H${13 + d}V${y}Z`), [['#c88098', '#703048', '#381828'], ['#7890c0', '#384878', '#182040'], ['#a8a878', '#585838', '#282818']][(i + j) % 3], 3, '#0c0814'); line(g, `M${-8 + d} ${y - 2}V${y - t + 2}M${7 + d} ${y - 2}V${y - t + 2}`, '#c8a048', 1.8); y -= t; } } else {
        const c = [['#fff0f8', '#ff98c8', '#984078'], ['#ffffd0', '#ffd850', '#a87820'], ['#d8f0ff', '#68a8f8', '#284888']][i % 3]; line(g, `M0 0Q7 ${-k * 0.5} 0 ${-k}`, '#201848', 9); line(g, `M0 0Q7 ${-k * 0.5} 0 ${-k}`, '#d8c8e8', 6); cel(g, P(`M-16 ${-k + 2}C-15 ${-k - 20} 15 ${-k - 20} 16 ${-k + 2}Q0 ${-k + 8} -16 ${-k + 2}Z`), c, 4); dot(g, -5, -k - 6, 3, 2.4, '#ffffff'); dot(g, 6, -k - 3, 2.4, 2, '#ffffff');
      }
      g.restore();
    });
  });
}

export function paper(g, x, y, w, h) { g.fillStyle = DARK; g.fillRect(x, y, w, h); dither(g, x + 1, y + 1, w - 2, h - 2, ['#fff8e0', '#f8e8c0', '#e8d0a0'], 5); g.fillStyle = '#c8a878'; g.fillRect(x + 3, y + 3, w - 6, 1); g.fillRect(x + 3, y + h - 4, w - 6, 1); g.fillRect(x + 3, y + 3, 1, h - 6); g.fillRect(x + w - 4, y + 3, 1, h - 6); }
/** Tres estrellas; n encendidas. */
export function stars(g, x, y, n, of = 3) { for (let i = 0; i < of; i++) { const on = i < n; g.drawImage(keep('s' + on, () => bake(11, 11, (q) => { q.translate(5.5, 5.9); const p = new Path2D(); for (let j = 0; j < 10; j++) { const a = (j * Math.PI) / 5 - Math.PI / 2, d = j % 2 ? 2.1 : 4.6; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } q.fillStyle = on ? '#ffd020' : '#887868'; q.fill(p); }, DARK)), x + i * 10, y); } }
