// La biblioteca en 3D: una sala de noche con un librero de puertas de cristal, a la luz de una vela.
// Al abrirse las puertas, los libros salen de las baldas y se quedan flotando en corro. Con las flechas (o arrastrando) gira el corro;
// el que queda delante enseña la tapa y es el que se abre.
// En z = 0, donde están los lomos, una unidad es exactamente un píxel de la consola (la vista 3D se pinta al doble de fina).
import { Lienzo } from './gl.js';
import { canvas, dither, mix, hex, text, wrap, bake, DARK } from './pixel.js';
import { P, E, TAU, ink, line, fill } from './trazo.js';
import { CAST } from './reparto.js';
import { DECOR } from './decorado.js';
import { CUENTOS } from './cuentos.js';
import { figura, pieza } from './teatro.js';
import { WORLDS, BOOKS } from './worlds.js';

const W = 192, H = 256, D = 360, DEEP = -80, TOP = 26, MID = 122, LOW = 221, BOARD = 6, BIG = 154, FLOOR = 282, INK = '#241018';   // BIG: alto de la tapa ya de frente
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAL = 1.55, R = 104, ALTO = 134;   // lo que tardan en salir todos, el radio del corro y lo que mide el libro de delante
const ease = (k) => k * k * (3 - 2 * k), N = BOOKS.length, mod = (i) => ((i % N) + N) % N, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), part = (k, a, b) => ease(clamp((k - a) / (b - a)));
// libro: [x, grosor, alto, fondo, líneas del lomo]
const SHELF = {
  caperucita: [12, 28, 88, 62, ['Caperucita', 'Roja']], isla: [41, 30, 90, 64, ['La isla', 'del tesoro']], alicia: [92, 36, 92, 66, ['Alicia en el', 'País de las', 'Maravillas']], leguas: [129, 32, 87, 64, ['20.000', 'leguas']],
  nieves: [35, 34, 91, 64, ['La Reina', 'de las', 'Nieves']], noches: [70, 34, 86, 62, ['Las mil', 'y una', 'noches']], oz: [105, 28, 89, 62, ['El mago', 'de Oz']], polilla: [150, 32, 92, 66, ['El libro', 'sin nombre']],
};
const spineRect = (id) => { const [x, t, h] = SHELF[id], y = BOOKS.indexOf(id) < 4 ? MID : LOW; return { x, y: y - h, w: t, h }; };
// relleno: [balda, x, grosor, alto, color]
const FILL = [[0, 162, 9, 78, '#7a4a88'], [0, 171, 8, 84, '#3c7058'], [1, 12, 10, 80, '#8a5a30'], [1, 23, 9, 74, '#304878'], [1, 134, 8, 82, '#803848']];
const GOLD = '#ffd860', LOWG = '#a87020';

// ------------------------------------------------------------ texturas (al doble de fino que la pantalla)
function wood(w, h, a, b, seed = 0) {
  const [c, g] = canvas(w, h); dither(g, 0, 0, w, h, [a, mix(a, b, 0.6)], 5);
  for (let i = 0; i < h * 0.8; i++) { const y = (i * 7 + seed) % h, x = (i * 53 + seed * 17) % w, n = 18 + ((i * 31 + seed) % 60); g.fillStyle = hex(i % 2 ? mix(a, '#ffffff', 0.12) : mix(b, '#000000', 0.16)); g.fillRect(x, y, n, 1); g.fillRect(x - w, y, n, 1); }
  return c;
}
/** Medallón con la cara del protagonista. */
const medalla = (id, n) => bake(n, n, (g) => { const S = WORLDS[id], r = n / 2; g.fillStyle = INK; g.fill(E(r, r, r - 0.6, r - 0.6)); g.fillStyle = GOLD; g.fill(E(r, r, r - 1.6, r - 1.6)); g.fillStyle = LOWG; g.fill(E(r, r, r - 3.2, r - 3.2)); const q = E(r, r, r - 4, r - 4); g.fillStyle = hex(mix(S.sky[1], S.sky[0], 0.4)); g.fill(q); g.save(); g.clip(q); const f = CAST[CUENTOS[id].heroe], [X, Y, R] = f.rostro, k = (r - 5) / (R * 1.5); g.translate(r - X * k, r + 2 - Y * k); g.scale(k, k); f(g, 'calma', 0.06); g.restore(); });
/** Lomo de piel con nervios, filetes dorados, título de abajo arriba y medallón. */
function spine(id) {
  const [, t0, h0, , lines] = SHELF[id], [a, b] = WORLDS[id].cover, t = t0 * 2, h = h0 * 2, [c, g] = canvas(t, h), dark = hex(mix(b, '#000000', 0.55));
  dither(g, 0, 0, t, h, [mix(a, '#ffffff', 0.08), a, mix(a, b, 0.4)], 7); for (let i = 0; i < t * h * 0.05; i++) { g.fillStyle = hex(i % 2 ? mix(a, '#ffffff', 0.16) : mix(a, '#000000', 0.16)); g.fillRect((i * 37) % t, (i * 61 + (i >> 3)) % h, 1, 1); }
  const band = (y, n = 1) => { g.fillStyle = dark; g.fillRect(0, y - 1, t, 5 * n + 1); g.fillStyle = GOLD; g.fillRect(0, y, t, 1); g.fillRect(0, y + 4 * n, t, 1); g.fillStyle = '#e0a838'; for (let x = 1; x < t; x += 4) g.fillRect(x, y + 2, 2, Math.max(1, n)); };
  band(4); band(h - 10); band(h - 52); band(h - 176 > 0 ? 12 : 12); const X = t / 2; g.drawImage(medalla(id, 36), Math.round(X - 18), h - 47); g.fillStyle = GOLD; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = X + s * (21 + i * 2); if (x > 2 && x < t - 2) for (const y of [h - 29 - i * 3, h - 29 + i * 3]) g.fillRect(Math.round(x), y, 1, 1); }
  g.save(); g.translate(0, h - 55); g.rotate(-Math.PI / 2); const room = h - 55 - 20, gap = lines.length > 2 ? 19 : 23, y0 = Math.round(t / 2 - (lines.length * gap) / 2 + (gap - 16) / 2) + 1; lines.forEach((s, i) => text(g, s, room / 2, y0 + i * gap, { k: 2, col: '#fff4b8', low: GOLD, out: dark, at: 'c' })); g.restore(); return c;
}
/** Tapa: título dorado y, en la ventana, el lugar del cuento con su protagonista y el villano detrás. */
function front(id) {
  const [, , h0, d0] = SHELF[id], w = Math.round((d0 * BIG) / h0) * 2, h = BIG * 2, S = WORLDS[id], [a, b] = S.cover, [c, g] = canvas(w, h), dark = hex(mix(b, '#000000', 0.55)), T = CUENTOS[id], L = wrap(S.name, (w - 48) / 2);
  dither(g, 0, 0, w, h, [mix(a, '#ffffff', 0.12), a, b], 9); for (let i = 0; i < 1800; i++) { g.fillStyle = hex(i % 2 ? mix(a, '#ffffff', 0.12) : mix(b, '#000000', 0.1)); g.fillRect((i * 97) % w, (i * 53 + (i >> 4)) % h, 1, 1); } g.fillStyle = dark; g.fillRect(12, 0, 3, h); g.fillStyle = hex(mix(a, '#ffffff', 0.3)); g.fillRect(15, 0, 1, h);
  const box = (x, y, W1, H1, col, n = 1) => { g.fillStyle = col; g.fillRect(x, y, W1, n); g.fillRect(x, y + H1 - n, W1, n); g.fillRect(x, y, n, H1); g.fillRect(x + W1 - n, y, n, H1); }; box(22, 8, w - 30, h - 16, dark, 5); box(23, 9, w - 32, h - 18, GOLD, 2); box(27, 13, w - 40, h - 26, LOWG);
  for (const [x, y, s, z] of [[23, 9, 1, 1], [w - 10, 9, -1, 1], [23, h - 10, 1, -1], [w - 10, h - 10, -1, -1]]) { g.save(); g.translate(x, y); g.scale(s, z); g.fillStyle = dark; g.fillRect(-2, -2, 22, 22); g.fillStyle = GOLD; for (let i = 0; i < 18; i++) { g.fillRect(i, 0, 1, 2); g.fillRect(0, i, 2, 1); g.fillRect(i, 18 - i, 2, 1); } g.fillRect(5, 5, 4, 4); g.fillStyle = '#fff0a0'; g.fillRect(6, 6, 2, 2); g.restore(); }
  let y = 24; for (const s of L) { text(g, s, w / 2 + 8, y, { k: 2, col: '#fff4b8', low: GOLD, out: dark, at: 'c' }); y += 22; } y += 4;
  const X = 34, Wd = w - 54, Hd = h - y - 44, [q, z] = canvas(Wd, Hd), hz = Math.round(Hd * 0.8), Q = DECOR[id]; dither(z, 0, 0, Wd, Hd, Q.sky, 10); dither(z, 0, hz - 8, Wd, Hd - hz + 8, Q.suelo, 5); const f = pieza(id, 'fondo'); z.drawImage(f, Math.round(-f.width * 0.42), hz - f.height + 8);
  { const v = figura(T.villano, 'acecha', 1.5); z.globalAlpha = 1; z.drawImage(v, Math.round(Wd - v.width * 0.94), Hd - v.height - 12, v.width, v.height); z.globalAlpha = 0.45; z.fillStyle = '#181038'; const [m, n] = canvas(v.width, v.height); n.drawImage(v, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = '#181038'; n.fillRect(0, 0, v.width, v.height); z.drawImage(m, Math.round(Wd - v.width * 0.94), Hd - v.height - 12); z.globalAlpha = 1; } const v = figura(T.heroe, 'calma', 1.5, 0.06); z.drawImage(v, 4, Hd - v.height - 3);
  box(X - 5, y - 5, Wd + 10, Hd + 10, dark, 5); box(X - 4, y - 4, Wd + 8, Hd + 8, GOLD, 2); g.drawImage(q, X, y); text(g, S.by, w / 2 + 8, h - 33, { k: S.by.length > 13 ? 1 : 2, col: '#ffe8a0', out: dark, at: 'c' }); return c;
}
const leather = (w, h, a, b) => { const [c, g] = canvas(w, h); dither(g, 0, 0, w, h, [a, mix(a, b, 0.5)], 6); g.fillStyle = '#d8a848'; for (const [x, y, p, q] of [[5, 5, w - 10, 1], [5, h - 6, w - 10, 1], [5, 5, 1, h - 10], [w - 6, 5, 1, h - 10]]) g.fillRect(x, y, p, q); return c; };
function viejo(w, h, a) { const [c, g] = canvas(w, h), dk = hex(mix(a, '#000000', 0.45)); dither(g, 0, 0, w, h, [mix(a, '#ffffff', 0.1), a], 5); for (const y of [8, 14, h - 34, h - 12]) { g.fillStyle = dk; g.fillRect(0, y - 1, w, 4); g.fillStyle = '#d8a848'; g.fillRect(0, y, w, 1); } g.fillStyle = hex(mix(a, '#000000', 0.25)); g.fillRect(2, 26, w - 4, h - 72); g.fillStyle = '#e8c878'; for (let y = 34; y < h - 56; y += 7) g.fillRect(4 + (y % 3), y, w - 9 - ((y * 5) % 4), 2); return c; }
const pages = (w, h) => { const [c, g] = canvas(w, h); for (let x = 0; x < w; x++) { g.fillStyle = x % 3 ? (x % 2 ? '#fff0cc' : '#f0dcb0') : '#c8a878'; g.fillRect(x, 0, 1, h); } return c; };
function sheet(id) {
  const [, , h0, d0] = SHELF[id], w = Math.round((d0 * BIG) / h0), h = BIG, [c, g] = canvas(w, h), S = WORLDS[id]; dither(g, 0, 0, w, h, ['#fffae8', '#f4e4bc'], 4); g.fillStyle = '#c8a878'; for (const [x, y, p, q] of [[4, 4, w - 8, 1], [4, h - 5, w - 8, 1], [4, 4, 1, h - 8], [w - 5, 4, 1, h - 8]]) g.fillRect(x, y, p, q); g.drawImage(medalla(id, 52), Math.round(w / 2 - 26), 14); let y = 74; for (const s of wrap(S.name, w - 16)) { text(g, s, w / 2, y, { col: '#a01830', at: 'c' }); y += 11; } g.fillStyle = '#b89870'; for (y += 6; y < h - 12; y += 5) g.fillRect(10, y, w - 20 - ((y * 7) % 13), 1); return c;
}
const guarda = (id) => { const [c, g] = canvas(80, 110), S = WORLDS[id]; dither(g, 0, 0, 80, 110, [mix(S.sky[1], S.cover[0], 0.3), mix(S.sky[1], S.cover[0], 0.55)], 4); const m = hex(mix(S.cover[0], '#ffffff', 0.12)); g.fillStyle = m; for (let y = 6, r = 0; y < 106; y += 10, r++) for (let x = 6 + (r % 2) * 6; x < 74; x += 12) for (const [i, j] of [[0, 2], [1, 1], [2, 0], [3, 1], [4, 2], [2, 2], [1, 3], [3, 3], [2, 4]]) g.fillRect(x + i, y + j, 1, 1); return c; };
const V = (g, d, c, lw) => (lw ? line(g, d, c, lw) : fill(g, d, c)), WD = ['#c88850', '#8c5428', '#4c2812'], WD2 = ['#a86c3c', '#6c3c1c', '#381c0c'];
/** Puerta: marco tallado y cristales emplomados por los que se ven los libros. */
const door = (right) => bake(196, 452, (g) => {
  if (right) { g.translate(196, 0); g.scale(-1, 1); } const hole = 'M26 262V96Q26 30 172 26V262Z'; const p = P(`M0 0H196V452H0Z ${hole}`); g.save(); g.clip(p, 'evenodd'); ink(g, P('M2 2H194V450H2Z'), WD, 5, 4, INK); for (let i = 0; i < 90; i++) V(g, `M${(i * 37) % 196} ${(i * 61) % 440}v${20 + (i % 5) * 9}`, i % 2 ? '#a06434' : '#74421e', 1); g.restore();
  V(g, hole, INK, 7); V(g, hole, '#d8a048', 2.6); g.save(); g.clip(P(hole)); for (let i = -3; i < 9; i++) { for (const s of [-1, 1]) { const d = `M${26 + i * 34} ${s > 0 ? 20 : 268}L${26 + i * 34 + 124} ${s > 0 ? 268 : 20}`; V(g, d, INK, 5); V(g, d, '#b8904c', 1.8); } } for (let i = 0; i < 4; i++) for (let j = 0; j < 26; j++) if (j % 2) fill(g, `M${50 + i * 9 + j * 2.4} ${190 - j * 5 + i * 14}h2v2h-2Z`, '#d8f0ff'); g.restore();
  ink(g, P('M22 286H176V430H22Z'), WD2, 5, 3, INK); ink(g, P('M34 298H164V418H34Z'), WD, 5, 2.6, INK); g.save(); g.translate(99, 358); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); ink(g, P('M0 -10Q14 -26 0 -46Q-14 -26 0 -10Z'), ['#fff0a0', '#e0a838', '#8c5418'], 3, 2.4, INK); } ink(g, E(0, 0, 11, 11), ['#fff8c0', '#f8c850', '#a06818'], 3, 2.4, INK); g.restore();
  ink(g, P('M180 238H190V290H180Z'), ['#fff0a0', '#e0a838', '#8c5418'], 2, 2, INK); ink(g, E(185, 264, 7, 7), ['#fff8c0', '#ffd860', '#a06818'], 3, 2.2, INK);
});
/** Remate del librero: un frontón con una concha y dos volutas doradas. */
const corona = () => bake(440, 110, (g) => { ink(g, P('M4 106V82Q70 80 104 54Q140 10 220 8Q300 10 336 54Q370 80 436 82V106Z'), WD, 8, 4, INK); V(g, 'M20 94Q84 90 116 62Q148 24 220 22Q292 24 324 62Q356 90 420 94', '#e0a838', 3); g.save(); g.translate(220, 84); for (let i = -4; i <= 4; i++) { g.save(); g.rotate(i * 0.34); ink(g, P('M-6 0Q-10 -34 0 -50Q10 -34 6 0Z'), ['#fff0a0', '#e8b040', '#8c5418'], 3, 2.6, INK); g.restore(); } ink(g, E(0, 2, 13, 10), ['#fff8c0', '#f8c850', '#a06818'], 3, 2.6, INK); g.restore(); for (const s of [-1, 1]) { V(g, `M${220 + s * 64} 88Q${220 + s * 96} 92 ${220 + s * 104} 76Q${220 + s * 108} 64 ${220 + s * 96} 64Q${220 + s * 88} 66 ${220 + s * 92} 74`, INK, 8); V(g, `M${220 + s * 64} 88Q${220 + s * 96} 92 ${220 + s * 104} 76Q${220 + s * 108} 64 ${220 + s * 96} 64Q${220 + s * 88} 66 ${220 + s * 92} 74`, '#e8b040', 4); } });
const toy = () => bake(38, 80, (g) => { const G = ['#ffe8a0', '#e0a038', '#80480c']; ink(g, P('M7 14H31Q30 32 21 40Q30 48 31 68H7Q8 48 17 40Q8 32 7 14Z'), ['#ffffff', '#a8dce8', '#5890a8'], 3, 2.4, INK); fill(g, 'M10 26H28Q26 34 19 39Q12 34 10 26ZM9 67Q10 56 19 53Q28 56 29 67Z', '#ffc848'); V(g, 'M19 39V54', '#ffc848', 1.6); for (const x of [5, 33]) { V(g, `M${x} 12V70`, INK, 5); V(g, `M${x} 12V70`, '#e0a038', 2.6); } for (const y of [4, 67]) ink(g, P(`M2 ${y}H36V${y + 9}H2Z`), G, 2.4, 2.4, INK); });
const cajon = () => bake(160, 56, (g) => { ink(g, P('M2 2H158V54H2Z'), WD, 4, 3, INK); V(g, 'M12 11H148V45H12Z', INK, 3); V(g, 'M12 11H148V45H12Z', '#e0a838', 1.2); ink(g, E(80, 28, 7, 7), ['#fff8c0', '#f8c850', '#a06818'], 3, 2.4, INK); });
const vela = () => bake(56, 130, (g) => { const G = ['#ffe8a0', '#e0a038', '#80480c']; V(g, 'M28 124V96Q28 86 40 84', INK, 9); V(g, 'M28 124V96Q28 86 40 84', '#e0a038', 5); ink(g, E(28, 120, 12, 8), G, 3, 2.6, INK); ink(g, P('M12 84H44L38 96H18Z'), G, 3, 2.6, INK); ink(g, P('M18 34H38V84H18Z'), ['#fffff4', '#f8ecd0', '#c8a880'], 5, 2.6, INK); fill(g, 'M20 36q4 14 2 22q-3 4 -3 -6Z', '#ffffff'); V(g, 'M28 34V26', INK, 2.4); });
const llama = (i) => bake(24, 40, (g) => { const x = [0, 2, -2][i]; fill(g, `M12 38Q0 28 ${8 + x} 12Q${11 + x} 6 ${12 + x * 1.4} 0Q${20 + x} 14 22 24Q22 36 12 38Z`, '#ff9830'); fill(g, `M12 36Q4 28 ${10 + x} 16Q${18 + x} 24 18 29Q17 35 12 36Z`, '#ffe860'); fill(g, 'M12 36Q8 31 12 25Q16 31 12 36Z', '#ffffff'); });
const papelPared = () => { const [c, g] = canvas(96, 96); dither(g, 0, 0, 96, 96, ['#24505c', '#1c404c'], 3); for (const [x, y] of [[24, 24], [72, 72]]) { g.save(); g.translate(x, y); for (const [d, k] of [['M0 -20Q12 -8 0 4Q-12 -8 0 -20Z', '#3c7078'], ['M0 20Q16 12 14 -4Q4 2 0 20ZM0 20Q-16 12 -14 -4Q-4 2 0 20Z', '#346870'], ['M0 -4L4 2L0 8L-4 2Z', '#c8a050']]) { const q = bake(48, 48, (z) => { z.translate(24, 24); fill(z, d, k); }); g.drawImage(q, -24, -24); } g.restore(); } return c; };
const alfombra = () => bake(320, 110, (g) => { ink(g, E(160, 55, 156, 52), ['#e06868', '#a02c40', '#601428'], 4, 3, INK); for (const [a, b, c] of [[142, 45, '#f8c860'], [134, 41, '#702038'], [112, 33, '#f0d8a0'], [106, 30, '#285868'], [56, 16, '#f8c860'], [50, 13, '#a02c40']]) { g.fillStyle = c; g.fill(E(160, 55, a, b)); } for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; g.fillStyle = '#f8e0a0'; g.fill(E(160 + Math.cos(a) * 123, 55 + Math.sin(a) * 37, 4, 2.4)); } });
const suelo = () => { const c = wood(384, 160, '#7c4c30', '#4c2c1c', 3), g = c.getContext('2d'); g.fillStyle = '#301810'; for (let y = 0; y < 160; y += 20) { g.fillRect(0, y, 384, 1); for (let x = (y * 7) % 96; x < 384; x += 96) g.fillRect(x, y, 1, 20); } return c; };
const zocalo = () => bake(120, 90, (g) => { ink(g, P('M0 0H120V90H0Z'), ['#7c5038', '#583420', '#341c10'], 3, 0); ink(g, P('M10 14H110V76H10Z'), ['#8c5c40', '#684028', '#3c2014'], 4, 3, INK); V(g, 'M0 3H120', '#c08c50', 4); });
const uno = (c) => { const [q, z] = canvas(4, 4); z.fillStyle = c; z.fillRect(0, 0, 4, 4); return q; };
const halo = () => { const [c, g] = canvas(64, 64), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, '#d89848'); r.addColorStop(0.3, '#684018'); r.addColorStop(1, '#000000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c; };
const marca = (on) => bake(10, 10, (g) => ink(g, P('M5 0.6L6.5 3.7L9.700 4L7.300 6.400L8 9.600L5 8L2 9.600L2.700 6.400L0.300 4L3.500 3.700Z'), on ? ['#fffcc0', '#ffe040', '#d89018'] : ['#806860', '#584440', '#302420'], 1, 1.4, INK));

export class Shelf {
  constructor() {
    Object.assign(this, { t: 0, door: 0, sal: 0, giro: 0, v: 0, meta: 0, o: 0, opening: null, mano: false, fijo: null, quieto: 0, info: () => 0, elegido: null });
    this.polvo = Array.from({ length: 34 }, (_, i) => ({ x: Math.random() * 230 - 20, y: Math.random(), z: Math.random() * 170 - 30, s: 0.4 + Math.random(), i }));
  }
  setup() {
    this.L = new Lienzo(2048, 2048); const L = this.L, s = (this.S = L.sheet('librero')), add = (k, c) => L.add(s, k, c); add('di', door(false)); add('dd', door(true)); add('corona', corona()); add('suelo', suelo()); add('alfombra', alfombra()); add('pared', papelPared()); add('zocalo', zocalo());
    for (const id of BOOKS) { add('l' + id, spine(id)); add('p' + id, leather(48, 80, ...WORLDS[id].cover)); add('g' + id, guarda(id)); } FILL.forEach(([, , t, h, a], i) => add('f' + i, viejo(t * 2, h * 2, a)));
    add('hojas', pages(60, 60)); add('fondo', wood(360, 200, '#6a3c22', '#3c1e10', 5)); add('tabla', wood(384, 80, '#b06c38', '#8a4e24', 2)); add('lado', wood(160, 200, '#8a5028', '#6a381a', 3)); add('poste', wood(24, 400, '#c07c40', '#84481e', 4)); add('friso', (() => { const c = wood(408, 48, '#a4602e', '#6c3a1a', 7), g = c.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 10, 408, 1); g.fillRect(0, 38, 408, 1); g.fillStyle = '#e0a838'; g.fillRect(0, 11, 408, 2); g.fillRect(0, 36, 408, 2); for (let x = 8; x < 408; x += 16) { g.fillStyle = INK; g.fillRect(x - 1, 18, 10, 13); g.fillStyle = '#c88848'; g.fillRect(x, 19, 8, 11); g.fillStyle = '#e8b870'; g.fillRect(x, 19, 8, 2); } return c; })());
    add('canto', (() => { const c = wood(384, 12, '#d08c4c', '#94582a', 9), g = c.getContext('2d'); g.fillStyle = '#ffd060'; g.fillRect(0, 2, 384, 1); g.fillRect(0, 9, 384, 1); return c; })()); add('cajon', cajon()); add('reloj', toy()); add('vela', vela()); for (let i = 0; i < 3; i++) add('llama' + i, llama(i)); add('halo', halo()); add('negro', uno('#000000')); add('mota', uno('#ffe0a0')); add('si', marca(1)); add('no', marca(0)); this.ready = true;
  }
  /** Las tapas y las primeras hojas se dibujan de una en una, mientras el librero sigue cerrado. */
  tapa(id) { if (!this.ready) this.setup(); if (this.S.at['t' + id]) return false; this.L.add(this.S, 't' + id, front(id)); this.L.add(this.S, 'h' + id, sheet(id)); return true; }
  // ---- lo que se puede hacer con ellos
  /** El libro que está delante, o al que va el corro. */
  get sel() { return BOOKS[mod(this.meta)]; }
  /** Pone un libro delante, sin girar. Con ya, además con el corro ya fuera y las puertas abiertas. */
  pon(id, ya = false) { this.espera = null; this.giro = this.meta = BOOKS.indexOf(id); this.v = 0; this.opening = null; if (ya) { this.door = 1; this.sal = SAL; this.o = 1; this.fijo = id; this.quieto = 1; this.tapa(id); } }
  mueve(d) { this.espera = null; if (!this.opening) this.meta = Math.round(this.meta) + d; }
  /** Arrastrar el corro: dx en píxeles de consola. */
  arrastra(dx) { this.espera = null; if (this.opening) return; if (!this.mano) { this.mano = true; this.v = 0; } this.giro -= dx / 74; this.v = -dx / 74; }
  suelta() { if (!this.mano) return; this.mano = false; this.meta = Math.round(this.giro + clamp(this.v * 7, -1.2, 1.2)); this.v = 0; }
  open(then, empieza) { if (this.opening) return; if (!this.listo) { this.espera = [then, empieza]; return; } this.espera = null; this.giro = this.meta; this.opening = then; empieza?.(); }
  get listo() { return this.sal >= SAL && !this.mano && Math.abs(this.giro - this.meta) < 0.12; }
  update(dt, door) {
    this.t += dt; if (door || this.sal < 0.4) this.door = clamp(this.door + (door ? dt / 1.7 : -dt / 1.1)); this.sal = clamp(this.sal + (door ? (this.door > 0.72 ? dt : 0) : -dt * 1.5), 0, SAL);
    if (this.mano) this.meta = this.giro; else { this.v += ((this.meta - this.giro) * 110 - this.v * 17) * dt; this.giro += this.v * dt; if (still) this.giro = this.meta; }
    if (this.espera && this.listo) this.open(...this.espera);
    if (this.opening) { this.o += dt / 1.05; if (this.o >= 1) { const f = this.opening; this.opening = null; this.o = 1; f(); } } else this.o = Math.max(0, this.o - dt * 1.8);
    this.quieto = this.listo ? this.quieto + dt : 0; if (this.quieto > 0.3 && this.fijo !== this.sel) { this.fijo = this.sel; this.elegido?.(this.sel); } if (!this.sal) this.fijo = null;
    if (this.ready && (this.pausa = (this.pausa || 0) - dt) < 0) { this.pausa = 0.14; [0, 1, -1, 2, -2, 3, -3, 4].some((d) => this.tapa(BOOKS[mod(Math.round(this.meta) + d)])); }
  }

  // ---- geometría
  /** Superficie curva vertical (lomo o columna) entre x0 y x1; bulge: cuánto sobresale. */
  curva(x0, x1, y0, y1, z, bulge, r, m, n = 6, s = 1) {
    const c = (x0 + x1) / 2, h = (x1 - x0) / 2, o = m([0, 0, 0]), N = (u) => { const q = m([u * 0.95, 0, 1]), a = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...a); return a.map((v) => v / l); }, X = (u) => [c + u * h, z + bulge * (1 - u * u)];
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 - 1, b = ((i + 1) / n) * 2 - 1, [xa, za] = X(a), [xb, zb] = X(b), na = N(a), nb = N(b), sa = s * (1 - a * a * 0.22), sb = s * (1 - b * b * 0.22); this.L.quad(m([xa, y0, za]), m([xb, y0, zb]), m([xb, y1, zb]), m([xa, y1, za]), [r[0] + (r[2] * i) / n, r[1], r[2] / n, r[3]], [sa, sb, sb, sa], [na, nb, nb, na]); }
  }
  box(x0, y0, z0, x1, y1, z1, f, m, s) { const A = this.S.at, g = {}; for (const k in f) g[k] = f[k] && A[f[k]]; this.L.box(x0, y0, z0, x1, y1, z1, g, m, s); }
  flat(n, x, y, w, h, z, m, s = 1) { this.L.quad(m([x, y, z]), m([x + w, y, z]), m([x + w, y + h, z]), m([x, y + h, z]), this.S.at[n], s); }
  /** Libro: lomo curvo con nervios, dos tapas y el bloque de hojas. Va de su sitio en la balda (k = 0) a su puesto en el corro (k = 1). */
  book(id, room) {
    const [x, t, h, d] = SHELF[id], base = BOOKS.indexOf(id) < 4 ? MID : LOW, w = h / ALTO; let q = mod(BOOKS.indexOf(id) - this.giro); if (q > N / 2) q -= N; const cerca = Math.max(0, 1 - Math.abs(q)), o = cerca > 0.5 ? this.o : 0, oo = ease(o), k = clamp((this.sal - Math.abs(Math.round(q)) * 0.13) / 1);
    const lejos = Math.min(1, Math.abs(q)), g = (q / N) * TAU, a = part(k, 0, 0.42), b = part(k, 0.3, 1), rad = R * (1 + ease(this.o) * (cerca > 0.5 ? 0 : 0.9)), th = b * (Math.PI / 2 - g * (1 - 0.14 * Math.sin(Math.min(Math.PI, Math.abs(g)))) + Math.sin(this.t * 1.5 + q) * 0.15 * (1 - oo) * (still ? 0 : 1)), C = Math.cos(th), S = Math.sin(th);
    // su puesto: un círculo tumbado hacia atrás; los del fondo quedan más altos
    const X = 96 + Math.sin(g) * rad + (d / 2) * oo, Z = D * (1 - w) - t / 2 - (1 - Math.cos(g)) * 50 + oo * 24, Y = 128 + h / 2 - 8 * w - (1 - Math.cos(g)) * 21 + (still ? 0 : Math.sin(this.t * 1.25 + BOOKS.indexOf(id) * 1.3) * 1.5 * (1 - oo));
    const px = x + t / 2 + (X - (d / 2) * S - x - t / 2) * b, py = base + (Y - base) * b - a * (1 - b) * 3, pz = a * 62 * (1 - b) + (Z + (d / 2) * C) * b, luz = 1 - b * lejos * 0.2 - b * (1 - Math.cos(g)) * 0.2;
    const m = (p) => { const v = [px + p[0] * C - p[2] * S, py + p[1], pz + p[0] * S + p[2] * C]; return k > 0 ? v : room(v); }, L = 'p' + id, r = t / 2, A = this.S.at, sp = A['l' + id];
    this.curva(-r, r, -h, 0, -4, 4, sp, m, 6, luz); for (const y of [h - 26, h - 6.5]) this.curva(-r - 0.3, r + 0.3, -y - 1.4 - 1.4, -y + 1.2 - 1.4, -4, 5.4, [sp[0], sp[1] + sp[3] - y * 2 - 1, sp[2], 5], m, 5, 1.06 * luz);
    this.box(-r, -h, -d, -r + 2, 0, -4, { all: L }, m, luz); this.box(-r + 2, -h + 2.5, -d + 2.5, r - 2, -2, -3, { right: A['h' + id] ? 'h' + id : 'hojas', all: 'hojas' }, m, luz);
    const giro = (f, X0) => { const c = Math.cos(f), s = Math.sin(f); return (p) => { const X = p[0] - X0, Z = p[2] + 4; return m([X0 + X * c + Z * s, p[1], -4 - X * s + Z * c]); }; };
    if (o > 0 && A['h' + id]) for (let i = 0; i < 4; i++) { const f = -part(o, 0.18 + i * 0.13, 0.62 + i * 0.12) * (2.75 - i * 0.12), z = giro(f, r - 2); this.box(r - 2.2, -h + 3, -d + 3, r - 2, -3, -4, { all: 'h' + id }, z, 0.98); }
    this.box(r - 2, -h, -d, r, 0, -4, { right: A['t' + id] ? 't' + id : L, left: 'g' + id, all: L }, giro(-oo * 2.95, r), luz);
    if (k === 0) for (let j = 0; j < 3; j++) this.flat(j < this.info(id) ? 'si' : 'no', x + r - 9.5 + j * 6.5, base - 4.6, 6, 6, 2.4, room);
  }

  /** f: píxeles de 3D por píxel de consola. */
  draw(g, f = 2) {
    if (!this.ready) this.setup(); const L = this.L, A = this.S.at; if (!L.ok) { this.plain(g); return; } L.resize(W * f, H * f); L.clear(0.05, 0.08, 0.12);
    const t = this.t, e = ease(this.door), far = 1 - ease(clamp(this.door * 1.15 - 0.15)), mv = still ? 0 : 1, yaw = far * (0.16 + Math.sin(t * 0.5) * 0.1 * mv), cy = Math.cos(yaw), sy = Math.sin(yaw), back = far * -128, up = far * 5;
    const room = (p) => { const x = p[0] - 96, z = p[2] + 40; return [96 + x * cy + z * sy, p[1] - up, -40 - x * sy + z * cy + back]; }, B = (x0, y0, z0, x1, y1, z1, q, s) => this.box(x0, y0, z0, x1, y1, z1, q, room, s);
    const fuera = part(this.sal, 0.1, 1.1), calm = e * (1 - fuera * 0.8) * mv; L.shift(W, H, 96 + Math.sin(t * 0.45) * 40 * calm, 128 + Math.sin(t * 0.31) * 16 * calm - far * 10, D);
    const lz = far * 0.22, fl = Math.sin(t * 9) * 0.03 + Math.sin(t * 23) * 0.02, dim = 1 - 0.52 * fuera, U = { amb: [0.5 + lz, 0.47 + lz, 0.54 + lz], l1: [96 + Math.sin(t * 0.7) * 70, 96 + Math.sin(t * 0.4) * 30, 150], c1: [(0.86 + fl) * (1 + far * 1.5), (0.66 + fl) * (1 + far * 1.5), 0.42 * (1 + far * 1.5)], l2: [-0.7, -0.35, 0.6], c2: [0.16, 0.2, 0.34], bump: 1.1, fogz: 150, dim };
    if (far > 0.01) { // la sala
      for (let i = -3; i < 5; i++) for (let j = -2; j < 4; j++) this.flat('pared', -4 + i * 72 - 40, j * 72 - 90, 72, 72, -104, room, 0.95); for (let i = -4; i < 6; i++) this.flat('zocalo', i * 60 - 34, FLOOR - 62, 60, 62, -102, room, 0.95); L.quad(room([-190, FLOOR, -104]), room([390, FLOOR, -104]), room([390, FLOOR, 230]), room([-190, FLOOR, 230]), A.suelo, [0.6, 0.6, 1.1, 1.1], [0, -1, 0]); L.quad(room([-26, FLOOR - 0.6, 22]), room([218, FLOOR - 0.6, 22]), room([218, FLOOR - 0.6, 128]), room([-26, FLOOR - 0.6, 128]), A.alfombra, 1.1, [0, -1, 0]);
      for (const x of [-46, 210]) this.flat('vela', x, 70, 28, 65, -92, room, 1.1); L.flush(this.S, { ...U, fogz: 420 });
      L.quad(room([-40, FLOOR - 0.9, -60]), room([232, FLOOR - 0.9, -60]), room([232, FLOOR - 0.9, 34]), room([-40, FLOOR - 0.9, 34]), A.negro, [0.6, 0.6, 0.3, 0.3], [0, -1, 0]); L.quad(room([-34, -20, -101]), room([-6, -20, -101]), room([-6, FLOOR, -101]), room([-34, FLOOR, -101]), A.negro, [0, 0.5, 0.5, 0]); L.quad(room([198, -20, -101]), room([226, -20, -101]), room([226, FLOOR, -101]), room([198, FLOOR, -101]), A.negro, [0.5, 0, 0, 0.5]); L.flush(this.S, { mode: 1 });
    }
    // mueble: fondo, costados, baldas, columnas, frontón y cajones
    for (const [y, h] of [[TOP, MID - TOP], [MID + BOARD, LOW - MID - BOARD]]) L.quad(...[[6, y], [186, y], [186, y + h], [6, y + h]].map(([a, b]) => room([a, b, DEEP])), A.fondo, [0.5, 0.5, 0.9, 0.9]);
    B(-2, TOP - 4, DEEP, 6, LOW + 8, 6, { all: 'lado' }); B(186, TOP - 4, DEEP, 194, LOW + 8, 6, { all: 'lado' }); for (const x of [-7, 187]) { this.curva(x, x + 12, TOP, LOW, 5, 7, A.poste, room, 6); for (const [y, h] of [[TOP - 2, 6], [LOW - 5, 6], [MID, BOARD]]) B(x - 1.5, y, 2, x + 13.5, y + h, 14, { front: 'canto', all: 'tabla' }); }
    B(-10, -8, DEEP, 202, TOP, 12, { front: 'friso', all: 'tabla' }); B(-14, -13, DEEP, 206, -8, 17, { front: 'canto', all: 'tabla' }); B(6, MID, DEEP, 186, MID + BOARD, 5, { front: 'canto', all: 'tabla' }); B(-8, LOW, DEEP, 200, LOW + 52, 9, { front: 'friso', all: 'tabla' }); B(-12, LOW + 50, DEEP, 204, FLOOR, 14, { front: 'canto', all: 'tabla' }); B(-12, LOW, DEEP, 204, LOW + 5, 13, { front: 'canto', all: 'tabla' });
    if (far > 0.01) { L.quad(room([-14, -66, 12]), room([206, -66, 12]), room([206, -11, 12]), room([-14, -11, 12]), A.corona, 1); for (const x of [4, 100]) this.flat('cajon', x, LOW + 11, 88, 32, 10.5, room); }
    FILL.forEach(([r, x, w, h], i) => { const y = r ? LOW : MID; B(x, y - h, -56 - i, x + w, y, -7 - (i % 3) * 3, { top: 'hojas', all: 'f' + i }); this.curva(x, x + w, y - h, y, -7 - (i % 3) * 3, 2, A['f' + i], room, 4); }); this.flat('reloj', 72, MID - 40, 19, 40, -14, room, 1.05);
    if (!this.sal) for (const id of BOOKS) this.book(id, room); L.flush(this.S, U);
    // sombra de las baldas sobre los lomos
    for (const y of [TOP, MID + BOARD]) L.quad(room([6, y, 2.4]), room([186, y, 2.4]), room([186, y + 20, 2.4]), room([6, y + 20, 2.4]), A.negro, [0.72, 0.72, 0, 0]); L.flush(this.S, { mode: 1 });
    if (this.door < 1) { for (const s of [0, 1]) { const q = part(this.door, 0.1, 1) * 2.15 * (s ? 1 : -1), c = Math.cos(q), n = Math.sin(q), hx = s ? 194 : -2; this.box(0, 0, 0, 98, 226, 4, { front: s ? 'dd' : 'di', back: s ? 'dd' : 'di', left: 'poste', right: 'poste', top: 'tabla' }, (p) => { const x = s ? p[0] - 98 : p[0]; return room([hx + x * c + p[2] * n, TOP - 4 + p[1] * 0.885, 15 - x * n + p[2] * c]); }); } L.flush(this.S, U); }
    if (this.sal) { // el corro, con su sombra en el librero
      for (const id of BOOKS) this.book(id, room); L.flush(this.S, { ...U, dim: 1, fogz: 0, amb: [0.58, 0.55, 0.58].map((v) => v * (1 - 0.1 * fuera)) });
    }
    // llamas, polvo en la luz y el resplandor que sale del libro al abrirse
    if (far > 0.01) for (const x of [-46, 210]) this.flat('llama' + (Math.floor(t * 9 + x) % 3), x + 8, 67, 12, 20, -90, room, 1); const luz = (n, x, y, z, w, s) => L.quad([x - w / 2, y - w / 2, z], [x + w / 2, y - w / 2, z], [x + w / 2, y + w / 2, z], [x - w / 2, y + w / 2, z], A[n], s, [0, 0, 1]); for (const q of this.polvo) if (Math.sin(t * 1.3 + q.i * 2.1) > -0.1 - fuera * 0.4) luz('mota', q.x + Math.sin(t * q.s * 0.6 + q.i) * 12, 256 * ((((q.y - t * (0.018 + fuera * 0.03) * q.s) % 1) + 1) % 1), q.z, q.i % 4 ? 1 : 1 + fuera, 0.9); L.flush(this.S, { mode: 2 });
    if (far > 0.01) for (const x of [-46, 210]) { const [a, b, c] = room([x + 14, 78, -86]); luz('halo', a, b, c, 150, (0.8 + fl * 3) * Math.min(1, far * 1.5)); } if (fuera > 0.05 && !this.o) luz('halo', 96, 120, 20, 230, fuera * 0.5); if (this.o > 0) luz('halo', 96 + 8, 120, D * 0.52, 60 + this.o * 190, ease(this.o) * 1.5); L.flush(this.S, { mode: 3 });
    g.drawImage(L.c, 0, 0, W, H);
  }
  /** Sin WebGL: el mismo librero, de frente y sin profundidad. */
  plain(g) {
    const A = this.S.at, im = this.S.im, put = (n, x, y, w, h) => A[n] && g.drawImage(im, ...A[n], Math.round(x), Math.round(y), Math.round(w), Math.round(h)); put('fondo', 0, 0, W, H); put('friso', 0, 0, W, TOP); put('canto', 0, MID, W, BOARD); put('friso', 0, LOW, W, H - LOW);
    FILL.forEach(([r, x, t, h], i) => put('f' + i, x, (r ? LOW : MID) - h, t, h)); put('reloj', 72, MID - 40, 19, 40); for (const id of BOOKS) { const r = spineRect(id); if (!this.sal) put('l' + id, r.x, r.y, r.w, r.h); }
    if (this.door < 1) { const w = 96 * (1 - ease(this.door)); put('di', 0, 0, w, H); put('dd', W - w, 0, w, H); }
    const k = ease(clamp(this.sal / 1.2)); if (!k) return; g.globalAlpha = 0.5 * k; g.fillStyle = '#000000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    for (const d of [-2, 2, -1, 1, 0]) { const i = Math.round(this.giro) + d, id = BOOKS[mod(i)], q = i - this.giro, z = (1 - Math.min(2.2, Math.abs(q)) * 0.24) * k, a = A['t' + id] || A['l' + id]; put((A['t' + id] ? 't' : 'l') + id, 96 + q * 74 - (a[2] / 4) * z, 117 - (BIG / 2) * z, (a[2] / 2) * z, BIG * z); }
  }
}
