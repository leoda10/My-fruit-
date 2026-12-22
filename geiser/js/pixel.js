// Motor de píxeles: todo se pinta a la resolución de una portátil antigua (pantallas de 192 px de ancho)
// y se amplía sin suavizar. Aquí están el tramado, la letra de mapa de bits, las ventanas y las fichas.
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
over('ñ', 'n', [[-1, 1], [0, 0], [1, 1], [2, 0]]); over('Ñ', 'N', [[-1, -2], [0, -3], [1, -2], [2, -3]]);
const flip = (c) => c.map((v) => { let r = 0; for (let y = 0; y < 7; y++) if (v & (1 << (y + 3))) r |= 1 << (9 - y); return r; });
GL['¡'] = flip(GL['!']); GL['¿'] = flip(GL['?']).reverse(); GL['×'] = [0x22, 0x14, 0x08, 0x14, 0x22].map((v) => v << 3); GL['·'] = [8 << 3];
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
export const SKIN = { blue: ['#58b8f0', '#1858b0', '#b8f0ff'], red: ['#ff8860', '#c02030', '#ffd8a8'], gold: ['#ffd848', '#d87808', '#fff8b8'], grey: ['#90a0b0', '#485868', '#c8d8e0'], sea: ['#184068', '#0c2040', '#78c8e8'], sand: ['#fff8d8', '#f0d8a0', '#ffffff'] };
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
  coral: '........ ...cc... ..caa..c ..caa.ca .c.ca.ca .caaaaca .caaaaaa ..caaaaa ..caaaaa ..caEaaa ..cakaaa ..caaaak ..caaaaa ..baaaaa ...bbbbb ........',
  estrella: '.......c ......ca ......ca .....caa cccccaaa caaaaaaa .caaaaaa ..caaEaa ..caakaa ..caaaak ..caaaaa .caaaaaa .caaaabb caaabb.. cabb.... bb......',
  medusa: '........ .....ccc ...cccaa ..cwwaaa ..cwaaaa .ccaaaaa .caaaaaa .caaEaaa .caakaaa .caaaaak .baaaaaa .bbaabba ..ba.bba ..b...ba .bb...b. ......bb',
  concha: '......cc ...cc.ca ..caabca .ccaabca ccbaabca cabaabca caabaaba caabaaba caaaaaaa bcaaEaaa .baakaaa ..baaaak ...baaaa ....bbaa ..ccbbbb ...bbbbb',
  alga: '.ccc.... .caacc.. .baaaac. ..bbaaca ....bbca ....ccaa ...caaaa ..caaaaa .caaaaaa .caaEaaa .caakaaa .caaaaak .baaaaaa ..baaaaa ..bbaaaa ....bbbb',
  erizo: '.......a ...a...a ...ba.aa .a..aaaa .baaaaaa ..aaalll ..aallll aaaallll .baalEll ..aalkll ..aalllk .baaalll .b.aaaaa ...ab.aa ...b...a .......b',
  foam: '........ ...ccc.. ..cwwac. .cwwaaac .cwaaaac .caaaaab ..caaabc ...cbbca ..cwac.c .cwwaac. .cwaaaac .caaaaab .baaaab. ..bbbb.. ........ ........',
  globo: '..a....a ..ba..ca ....ccaa .a.caaaa .baaaaaa ..caaaaa ..caaEaa acaaakaa .caaaaak ..cwwwww ..cwwwww .baawwww .a.bwwww ...bbaaa ..ab..ba ..b....b',
  pulpo: '........ ....cccc ..ccwaaa ..cwaaaa .caaaaaa .caaaaaa .caaEaaa .caakaaa .caaaaak ..caaaaa ..baaaaa .baababa ba.ba.ba ba.ba.ba .b..b..b ........',
};
const FISH = '................ ......ccc....... .....caaab...... ...cccccaa...cc. ..ccaaaaaaa.caa. .caaaaaaaaaacab. .caaEaaacaaaaab. caaakaacaaaaab.. caaaaaaacaaaab.. .kkaaaaaaaaaaab. .caaaaaaaaaacab. ..cwwwaaaaa.baa. ...wwwwwaa...bb. .....bbab....... ......bb........ ................';
const MAPS = { pez: FISH.split(' ') };
for (const [k, s] of Object.entries(HALF)) MAPS[k] = s.split(' ').map((r) => r + [...r].reverse().map((c) => (c === 'c' ? 'b' : c)).join(''));
// ficha: [luz, fondo, sombra]; dibujo: [luz, color, sombra]
export const COL = {
  coral: [['#f86868', '#c82840', '#701030'], ['#ffd0a0', '#ff9048', '#c84818']], estrella: [['#f8b058', '#d06810', '#783008'], ['#fff8b0', '#ffe038', '#d09800']],
  medusa: [['#e878c8', '#b02890', '#601060'], ['#ffe0f8', '#ffa0d8', '#d85098']], concha: [['#b0c8d8', '#7088a8', '#384868'], ['#ffffff', '#f8ecd8', '#b8a080']],
  alga: [['#60c868', '#188040', '#084028'], ['#e0ff90', '#98e038', '#409820']], erizo: [['#8070e0', '#4830a8', '#201060'], ['#e0c8ff', '#a878f0', '#6840b8']],
  pez: [['#58a0f0', '#1850b8', '#082868'], ['#c8f8ff', '#58d0f8', '#1890d0']], foam: [['#a8d8e0', '#5890a0', '#305868'], ['#ffffff', '#c8f0f8', '#80b8c8']],
  globo: [['#ffe078', '#e0a018', '#885008'], ['#ffd098', '#ff7828', '#b83808']], pulpo: [['#a0a8b8', '#505870', '#282c40'], ['#ffb0c0', '#f04078', '#a01850']],
};
const tiles = new Map();
/** mood: 0 normal, 1 parpadeo, 2 apuro, 3 alegría */
export function tile(kind, mood = 0) {
  const key = kind + mood;
  if (!tiles.has(key)) {
    const [c, g] = canvas(TILE, TILE), [[tl, tm, td], [cl, ca, cb]] = COL[kind], N = TILE;
    box(g, 0, 0, N, N, DARK); box(g, 1, 1, N - 2, N - 2, td); g.fillStyle = tl; g.fillRect(1, 1, N - 3, 1); g.fillRect(1, 1, 1, N - 3);
    dither(g, 2, 2, N - 4, N - 4, [mix(tm, tl, 0.35), tm, mix(tm, td, 0.35)], 4);
    const map = MAPS[kind], at = (x, y) => map[y]?.[x] ?? '.';
    for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) {
      const v = at(x, y); let col = { a: ca, b: cb, c: cl, l: cl, w: '#ffffff', E: DARK, k: DARK }[v];
      if (v === '.' && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((q) => q !== '.')) col = td;
      const eye = v === 'k' && at(x, y - 1) === 'E';
      if (mood === 1 && v === 'E') col = kind === 'erizo' ? cl : ca;
      if (mood === 3 && eye) col = kind === 'erizo' ? cl : ca;
      if (mood === 3 && v === 'E') { g.fillStyle = DARK; g.fillRect(x + 1, y + 3, 1, 1); g.fillRect(x + 3, y + 3, 1, 1); }
      if (col && x >= -1 && y >= -1) { g.fillStyle = col; g.fillRect(x + 2, y + 2, 1, 1); }
    }
    if (mood === 2) { g.fillStyle = '#ffffff'; g.fillRect(16, 3, 1, 3); g.fillStyle = '#70d0ff'; g.fillRect(15, 5, 3, 2); }
    tiles.set(key, c);
  }
  return tiles.get(key);
}
/** Criatura suelta, sin ficha (para saltar fuera del agua). */
export function loose(kind) {
  const key = kind + 'L';
  if (!tiles.has(key)) {
    const [c, g] = canvas(18, 18), [, [cl, ca, cb]] = COL[kind], map = MAPS[kind], at = (x, y) => map[y]?.[x] ?? '.';
    for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) { const v = at(x, y); let col = { a: ca, b: cb, c: cl, l: cl, w: '#ffffff', E: DARK, k: DARK }[v]; if (v === '.' && [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((q) => q !== '.')) col = DARK; if (col) { g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1); } }
    tiles.set(key, c);
  }
  return tiles.get(key);
}
/** Ficha en miniatura para el pozo del rival. */
export function mini(kind, n) {
  const key = kind + 'm' + n;
  if (!tiles.has(key)) { const [c, g] = canvas(n, n), [[tl, tm, td], [, ca]] = COL[kind]; g.fillStyle = td; g.fillRect(0, 0, n, n); g.fillStyle = tm; g.fillRect(0, 0, n - 1, n - 1); g.fillStyle = tl; g.fillRect(0, 0, n - 1, 1); g.fillStyle = ca; const p = Math.floor(n / 3); g.fillRect(p, p, n - 1 - p * 2 + 1, n - 1 - p * 2 + 1); tiles.set(key, c); }
  return tiles.get(key);
}
