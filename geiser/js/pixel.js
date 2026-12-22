// Motor de píxeles: todo se pinta a la resolución de una portátil antigua (pantallas de 192 px de ancho)
// y se amplía sin suavizar. Aquí están el tramado, la letra de mapa de bits, las ventanas y las fichas.
import { ICONS } from './icons.js';

export const TILE = 20;
export const DARK = '#101828';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const five = (v) => (v & 0xf8) | (v >> 5);           // 5 bits por canal, como la consola
export const hex = (h) => '#' + rgb(h).map((v) => five(v).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

/** Dibuja en grande y se queda con un píxel de cada seis: bordes duros, sin suavizado. outline: contorno de 1 px. */
export function bake(w, h, draw, outline = null) {
  w = Math.round(w); h = Math.round(h);
  const K = 6, [big, b] = canvas(w * K, h * K), [c, g] = canvas(w, h);
  b.scale(K, K); b.lineJoin = b.lineCap = 'round'; draw(b);
  g.drawImage(big, 0, 0, w, h);
  const im = g.getImageData(0, 0, w, h), d = im.data, on = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) { on[i] = d[i * 4 + 3] > 127; for (let k = 0; k < 3; k++) d[i * 4 + k] = five(d[i * 4 + k]); d[i * 4 + 3] = on[i] ? 255 : 0; }
  if (outline) { const o = rgb(outline); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!on[i] && ((x && on[i - 1]) || (x < w - 1 && on[i + 1]) || (y && on[i - w]) || (y < h - 1 && on[i + w]))) { d.set([...o, 255], i * 4); } } }
  g.putImageData(im, 0, 0);
  return c;
}

/** Un fotograma de personaje: se dibuja a su tamaño, con bordes duros, y se recorta lo vacío. Devuelve [lienzo, x, y]. */
let mesaF = null;
export function fotograma(w, h, draw) {
  if (!mesaF || mesaF[0].width < w || mesaF[0].height < h) { const c = document.createElement('canvas'); c.width = w; c.height = h; mesaF = [c, c.getContext('2d', { willReadFrequently: true })]; }
  const [, g] = mesaF; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round'; g.save(); draw(g); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
  const im = g.getImageData(0, 0, w, h), d = im.data; let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { if (d[i + 3] < 116) { d[i + 3] = 0; continue; } d[i] = five(d[i]); d[i + 1] = five(d[i + 1]); d[i + 2] = five(d[i + 2]); d[i + 3] = 255; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) x0 = y0 = x1 = y1 = 0; const c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext('2d').putImageData(im, -x0, -y0, x0, y0, c.width, c.height); return [c, x0, y0];
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Degradado vertical en pocos tonos, con los intermedios tramados a puntos. */
export function dither(g, x, y, w, h, cols, steps = 7) {
  const pal = Array.from({ length: steps }, (_, i) => { const t = (i / (steps - 1)) * (cols.length - 1), k = Math.min(cols.length - 2, Math.floor(t)); return hex(mix(cols[k], cols[k + 1], t - k)); });
  for (let j = 0; j < h; j++) {
    const t = (j / h) * (steps - 1), k = Math.floor(t), f = t - k;
    g.fillStyle = pal[k]; g.fillRect(x, y + j, w, 1);
    g.fillStyle = pal[Math.min(steps - 1, k + 1)];
    for (let i = 0; i < w; i++) if (f * 16 > BAYER[(((y + j) & 3) << 2) | ((x + i) & 3)] + 0.5) g.fillRect(x + i, y + j, 1, 1);
  }
}

// ------------------------------------------------------------ letra de 5×7 (columnas de bits), de ancho variable
const F = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E4141413E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000360000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(' ');
const f = '2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44'.split(' ');
const GL = {};
const put = (ch, s) => { let c = s.match(/../g).map((v) => parseInt(v, 16) << 3); while (c.length > 1 && !c[0]) c.shift(); while (c.length > 1 && !c[c.length - 1]) c.pop(); GL[ch] = ch === ' ' ? [0, 0, 0] : c; };
F.forEach((s, i) => put(String.fromCharCode(32 + i), s)); f.forEach((s, i) => put(String.fromCharCode(97 + i), s));
GL[':'] = [0x24 << 3]; GL['\u0131'] = [0x44, 0x7c, 0x40].map((v) => v << 3);
// tildes: se añaden sobre la letra (las tres primeras filas quedan libres para las mayúsculas)
const over = (ch, base, dots) => { const c = [...GL[base]], m = Math.floor((c.length - 1) / 2); for (const [x, y] of dots) c[Math.max(0, Math.min(c.length - 1, m + x))] |= 1 << (y + 3); GL[ch] = c; };
[['á', 'a'], ['é', 'e'], ['í', '\u0131'], ['ó', 'o'], ['ú', 'u']].forEach(([a, b]) => over(a, b, [[0, 1], [1, 0]]));
[['Á', 'A'], ['É', 'E'], ['Í', 'I'], ['Ó', 'O'], ['Ú', 'U']].forEach(([a, b]) => over(a, b, [[0, -2], [1, -3]]));
for (const [a, b] of [['ë', 'e'], ['ü', 'u'], ['ö', 'o']]) over(a, b, [[-1, 0], [1, 0]]); over('ř', 'r', [[-1, 0], [0, 1], [1, 0]]);
over('ñ', 'n', [[-1, 1], [0, 0], [1, 1], [2, 0]]); over('Ñ', 'N', [[-1, -2], [0, -3], [1, -2], [2, -3]]);
const flip = (c) => c.map((v) => { let r = 0; for (let y = 0; y < 7; y++) if (v & (1 << (y + 3))) r |= 1 << (9 - y); return r; });
GL['¡'] = flip(GL['!']); GL['¿'] = flip(GL['?']).reverse(); GL['×'] = [0x22, 0x14, 0x08, 0x14, 0x22].map((v) => v << 3); GL['·'] = [8 << 3]; GL['…'] = [0x40, 0, 0x40, 0, 0x40].map((v) => v << 3);
GL['<'] = [0x08, 0x1c, 0x3e, 0x7f].map((v) => v << 3); GL['>'] = [...GL['<']].reverse();

const glyph = (c) => GL[c] || GL['?'];
export const width = (s, k = 1) => ([...s].reduce((n, c) => n + glyph(c).length + 1, 0) - 1) * k;
export function wrap(s, w) { const out = []; let l = ''; for (const p of s.split(' ')) { const n = l ? l + ' ' + p : p; if (width(n) > w && l) { out.push(l); l = p; } else l = n; } if (l) out.push(l); return out; }

const cache = new Map();
/** o: { col, low (color de la mitad de abajo), out (contorno), k (escala), at: 'l' | 'c' | 'r' }. y = borde superior de la mayúscula. */
export function text(g, s, x, y, o = {}) {
  s = String(s);
  const { col = '#ffffff', low = col, out = null, k = 1, at = 'l' } = o, key = s + col + low + out + k;
  let c = cache.get(key);
  if (!c) {
    if (cache.size > 500) cache.clear();
    const w = width(s) + 2, [m, a] = canvas(w, 14), [z, b] = canvas(w * k, 14 * k), dots = [];
    let px = 1;
    for (const ch of s) { for (const v of glyph(ch)) { for (let r = 0; r < 12; r++) if (v & (1 << r)) dots.push([px, r + 1]); px++; } px++; }
    if (out) { a.fillStyle = out; for (const [i, j] of dots) a.fillRect(i - 1, j - 1, 3, 3); }
    for (const [i, j] of dots) { a.fillStyle = j > 7 ? low : col; a.fillRect(i, j, 1, 1); }
    b.drawImage(m, 0, 0, w * k, 14 * k); c = z; cache.set(key, c);
  }
  const w = c.width - 2 * k;
  g.drawImage(c, Math.round(at === 'c' ? x - w / 2 : at === 'r' ? x - w : x) - k, Math.round(y) - 4 * k);
}
export function para(g, s, x, y, w, o = {}) { const l = wrap(s, w); l.forEach((t, i) => text(g, t, o.at === 'c' ? x + w / 2 : x, y + i * 11, o)); return l.length * 11; }

/** Rótulo grande con relieve (logotipo, avisos). */
const words = new Map();
export function word(s, size, a = '#fff8c8', b = '#ff9818', edge = '#a02018') {
  const key = s + size + a + b;
  if (!words.has(key)) {
    const [, m] = canvas(1, 1), font = `${size}px "Titan One", Impact, sans-serif`; m.font = font;
    const w = Math.ceil(m.measureText(s).width) + 12, h = Math.ceil(size * 1.4) + 6;
    words.set(key, bake(w, h, (g) => {
      g.font = font; g.textBaseline = 'alphabetic'; const y = size * 1.12 + 2;
      g.strokeStyle = g.fillStyle = edge; g.lineWidth = Math.max(3, size * 0.16); g.strokeText(s, 6, y + size * 0.07); g.strokeText(s, 6, y);
      const q = g.createLinearGradient(0, y - size * 0.75, 0, y); q.addColorStop(0, a); q.addColorStop(0.46, a); q.addColorStop(0.47, mix(a, b, 0.55)); q.addColorStop(0.75, b); q.addColorStop(1, b); g.fillStyle = q; g.fillText(s, 6, y);
    }, DARK));
  }
  return words.get(key);
}
word.clear = () => words.clear();

// ------------------------------------------------------------ ventanas, botones y barras
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x + 1, y, w - 2, h); g.fillRect(x, y + 1, w, h - 2); };
export const SKIN = { blue: ['#58b8f0', '#1858b0', '#b8f0ff'], red: ['#ff8860', '#c02030', '#ffd8a8'], gold: ['#ffd848', '#d87808', '#fff8b8'], grey: ['#90a0b0', '#485868', '#c8d8e0'], sea: ['#184068', '#0c2040', '#78c8e8'], sand: ['#fff8d8', '#f0d8a0', '#ffffff'], wood: ['#a86838', '#683818', '#e0a868'], green: ['#60d058', '#107838', '#d0ffa0'] };
export function panel(g, x, y, w, h, skin = 'sea') {
  const [a, b, l] = SKIN[skin];
  box(g, x, y, w, h, DARK); box(g, x + 1, y + 1, w - 2, h - 2, l);
  dither(g, x + 2, y + 2, w - 4, h - 4, [a, b], 4);
}
export function button(g, x, y, w, h, label, { skin = 'blue', down = false, small = '' } = {}) {
  const [a, b, l] = SKIN[skin], o = down ? 1 : 0;
  box(g, x, y + 1, w, h, DARK);
  box(g, x + 1, y + 1 + o, w - 2, h - 2, b); box(g, x + 1, y + 1 + o, w - 2, h - 4, l);
  g.fillStyle = a; g.fillRect(x + 2, y + 2 + o, w - 4, h - 6);
  g.fillStyle = mix(a, l, 0.5); g.fillRect(x + 2, y + 2 + o, w - 4, Math.floor((h - 6) * 0.42));
  const ty = y + Math.floor((h - 8) / 2) + o;
  if (small) { text(g, label, x + 8, ty, { out: DARK }); text(g, small, x + w - 8, ty, { out: DARK, col: '#fff0a0', at: 'r' }); } else text(g, label, x + w / 2, ty, { out: DARK, at: 'c' });
}
/** Barra por segmentos. */
export function meter(g, x, y, w, h, k, cols = ['#38d8f0', '#1878d0'], n = 10) {
  box(g, x, y, w, h, DARK); g.fillStyle = '#283850'; g.fillRect(x + 1, y + 1, w - 2, h - 2);
  const s = (w - 2) / n;
  for (let i = 0; i < Math.round(k * n); i++) { const a = Math.round(x + 1 + i * s), b = Math.round(x + 1 + (i + 1) * s) - 1; g.fillStyle = cols[1]; g.fillRect(a, y + 1, b - a, h - 2); g.fillStyle = cols[0]; g.fillRect(a, y + 1, b - a, Math.ceil((h - 2) / 2)); }
}

// ------------------------------------------------------------ fichas de 20×20
// Media ficha (8×16): la otra mitad es su espejo. c luz, a color, b sombra, w blanco, E/k ojo y boca.
const HALF = {
  cohete: '.......r ......rr .....rrr ....rrrr ....yyyy ...cwwaa ...cwaee ...cwaei ...cwaee ..rcwwaa .rrcwwaa .rryyyyy .rr.rrrr .r...yyo ......yy .......y',
  foam: '........ ...ccc.. ..cwwac. .cwwaaac .cwaaaac .caaaaab ..caaabc ...cbbca ..cwac.c .cwwaac. .cwaaaac .caaaaab .baaaab. ..bbbb.. ........ ........',
  globo: '..a....a ..ba..ca ....ccaa .a.caaaa .baaaaaa ..caaaaa ..caaEaa acaaakaa .caaaaak ..cwwwww ..cwwwww .baawwww .a.bwwww ...bbaaa ..ab..ba ..b....b',
  pulpo: '........ ....cccc ..ccwaaa ..cwaaaa .caaaaaa .caaaaaa .caaEaaa .caakaaa .caaaaak ..caaaaa ..baaaaa .baababa ba.ba.ba ba.ba.ba .b..b..b ........',
};
const MAPS = {};
for (const [k, s] of Object.entries(HALF)) MAPS[k] = s.split(' ').map((r) => r + [...r].reverse().map((c) => (c === 'c' ? 'b' : c)).join(''));
// ficha: [luz, fondo, sombra]; dibujo: [luz, color, sombra]
export const COL = {
  rojo: [['#f86868', '#c82840', '#701030'], ['#ffd0a0', '#ff9048', '#c84818']], oro: [['#f8b058', '#d06810', '#783008'], ['#fff8b0', '#ffe038', '#d09800']],
  rosa: [['#e878c8', '#b02890', '#601060'], ['#ffe0f8', '#ffa0d8', '#d85098']], blanco: [['#b0c8d8', '#7088a8', '#384868'], ['#ffffff', '#f8ecd8', '#b8a080']],
  verde: [['#60c868', '#188040', '#084028'], ['#e0ff90', '#98e038', '#409820']], lila: [['#8070e0', '#4830a8', '#201060'], ['#e0c8ff', '#a878f0', '#6840b8']],
  azul: [['#58a0f0', '#1850b8', '#082868'], ['#c8f8ff', '#58d0f8', '#1890d0']], foam: [['#a8d8e0', '#5890a0', '#305868'], ['#ffffff', '#c8f0f8', '#80b8c8']],
  cohete: [['#90b8ff', '#3c58d8', '#181c70'], ['#ffffff', '#f4f0ff', '#a8b0d8']], globo: [['#ffe078', '#e0a018', '#885008'], ['#ffd098', '#ff7828', '#b83808']], pulpo: [['#a0a8b8', '#505870', '#282c40'], ['#ffb0c0', '#f04078', '#a01850']],
};
const tiles = new Map(), INK = { w: '#ffffff', k: DARK, y: '#ffd838', g: '#38b048', n: '#a06030', s: '#ffd8b0', p: '#ff98b8', i: '#a8e8f8', r: '#e83048', f: '#fff0c8', d: '#a8b0c0', e: '#505870', m: '#683c1c', o: '#d09058', E: DARK, l: null };
let book = 'caperucita';
/** Libro del que salen los dibujos de las fichas. */
export const skin = (k) => { if (k) book = k; };
/** Dibujo suelto de 18×18 con contorno. */
function sprite(kind, line) {
  const [, [cl, ca, cb]] = COL[kind], pal = { ...INK, a: ca, b: cb, c: cl, l: cl }, ic = ICONS[book + kind], map = MAPS[kind];
  return bake(18, 18, (g) => {
    g.translate(1, 1);
    if (map) { map.forEach((r, y) => [...r].forEach((v, x) => { if (pal[v]) { g.fillStyle = pal[v]; g.fillRect(x, y, 1, 1); } })); return; }
    g.beginPath(); g.rect(0, 0, 16, 16); g.clip();
    for (const { col, lw, d } of ic.art) { let p; if (d[0] === 'o') { const [x, y, r] = d.slice(1).split(' ').map(Number); p = new Path2D(); p.arc(x, y, r, 0, 7); } else p = new Path2D(d); g.fillStyle = g.strokeStyle = pal[col]; g.lineWidth = lw; if (lw) g.stroke(p); else g.fill(p); }
  }, line);
}
function face(g, kind, mood, ox, oy) {
  const f = ICONS[book + kind]?.face; if (!f) return;
  const [cx, y, d] = f, x1 = ox + cx - d - 1, x2 = ox + cx + d, top = oy + y, px = (x, y1, w = 1, h = 1, c = DARK) => { g.fillStyle = c; g.fillRect(x, y1, w, h); };
  if (mood === 1) { px(x1, top + 1); px(x2, top + 1); } else if (mood === 3) for (const x of [x1, x2]) { px(x, top); px(x - 1, top + 1); px(x + 1, top + 1); } else for (const x of [x1, x2]) { px(x, top, 1, 2); if (mood === 2) px(x, top - 1, 1, 1, '#ffffff'); }
  if (d > 1) { px(ox + cx - 1, top + 2, 2, 1); if (mood === 3) px(ox + cx - 1, top + 3, 2, 1, '#e04060'); }
}
/** mood: 0 normal, 1 parpadeo, 2 apuro, 3 alegría */
export function tile(kind, mood = 0) {
  const key = book + kind + mood;
  if (!tiles.has(key)) {
    const [c, g] = canvas(TILE, TILE), [[tl, tm, td]] = COL[kind], N = TILE;
    box(g, 0, 0, N, N, DARK); box(g, 1, 1, N - 2, N - 2, td); g.fillStyle = tl; g.fillRect(1, 1, N - 3, 1); g.fillRect(1, 1, 1, N - 3);
    dither(g, 2, 2, N - 4, N - 4, [mix(tm, tl, 0.35), tm, mix(tm, td, 0.35)], 4);
    g.drawImage(sprite(kind, td), 1, 1); face(g, kind, mood, 2, 2);
    if (mood === 2) { g.fillStyle = '#ffffff'; g.fillRect(16, 3, 1, 3); g.fillStyle = '#70d0ff'; g.fillRect(15, 5, 3, 2); }
    tiles.set(key, c);
  }
  return tiles.get(key);
}
/** El mismo dibujo sin ficha (para saltar fuera del agua y para las tapas). */
export function loose(kind, of = book) {
  const key = of + kind + 'L';
  if (!tiles.has(key)) { const was = book; book = of; const c = sprite(kind, DARK); face(c.getContext('2d'), kind, 0, 1, 1); book = was; tiles.set(key, c); }
  return tiles.get(key);
}
/** Ficha en miniatura para el pozo del rival. */
export function mini(kind, n) {
  const key = kind + 'm' + n;
  if (!tiles.has(key)) { const [c, g] = canvas(n, n), [[tl, tm, td], [, ca]] = COL[kind]; g.fillStyle = td; g.fillRect(0, 0, n, n); g.fillStyle = tm; g.fillRect(0, 0, n - 1, n - 1); g.fillStyle = tl; g.fillRect(0, 0, n - 1, 1); g.fillStyle = ca; const p = Math.floor(n / 3); g.fillRect(p, p, n - 1 - p * 2 + 1, n - 1 - p * 2 + 1); tiles.set(key, c); }
  return tiles.get(key);
}
