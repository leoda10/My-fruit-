// Personajes y paisajes de Géiser. Se dibujan con curvas y se convierten en píxeles duros al hornearlos.
import { bake, DARK, mix } from './pixel.js';

const TAU = Math.PI * 2, P = (s) => new Path2D(s);
const E = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
/** Forma con contorno, luz arriba a la izquierda y sombra abajo a la derecha. col = [luz, color, sombra] */
function cel(g, p, [l, a, b], d = 3, line = DARK, lw = 2.6) {
  if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(p); }
  g.save(); g.clip(p); g.fillStyle = a; g.fill(p);
  for (const [k, c] of [[1.4, l], [-d, b]]) { const q = new Path2D(); q.rect(-400, -400, 1000, 1000); q.addPath(p, new DOMMatrix([1, 0, 0, 1, k, k])); g.fillStyle = c; g.fill(q, 'evenodd'); }
  g.restore();
}
const line = (g, s, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(s)); };
const dot = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.fill(E(x, y, rx, ry)); };

const FUR = ['#d89860', '#a86838', '#683818'], CREAM = ['#fffff0', '#ffe8c0', '#d8a878'], RED = ['#ff9878', '#e83838', '#901830'], YEL = ['#fff8a0', '#ffc818', '#c07808'];
function drawNilo(g, mood, blink) {
  const B = '#301008';
  // red de pesca
  line(g, 'M84 12L70 74', B, 5); line(g, 'M84 12L70 74', '#c88848', 2.4);
  g.strokeStyle = B; g.lineWidth = 4.4; g.stroke(E(88, 9, 11, 6, 0.3)); g.strokeStyle = '#f8d048'; g.lineWidth = 1.8; g.stroke(E(88, 9, 11, 6, 0.3));
  line(g, 'M79 12Q84 28 92 24Q98 20 98 12M83 13L88 25M90 14L88 25M80 18L96 19', '#e8f8f8', 1);
  cel(g, P('M31 56Q50 48 69 56L74 84H26Z'), RED, 4, B);
  line(g, 'M50 52V80', B, 1.6); dot(g, 54, 62, 1.7, 1.7, '#ffe038'); dot(g, 54, 70, 1.7, 1.7, '#ffe038');
  cel(g, P('M36 52Q50 62 64 52L61 60Q50 66 39 60Z'), ['#80e8f0', '#28a8c8', '#106088'], 2, B, 2);
  const arm = mood === 'alegre' ? ['M33 60L17 38', 'M67 60L82 40'] : mood === 'susto' ? ['M33 60L25 44', 'M67 60L75 44'] : ['M33 60L24 74', 'M67 60L74 60'];
  for (const a of arm) { line(g, a, B, 12); line(g, a, RED[1], 8.4); line(g, a, RED[0], 2); const [x, y] = a.split('L')[1].split(' ').map(Number); cel(g, E(x, y, 5, 5), FUR, 2, B, 2.4); }
  cel(g, E(28, 34, 6.5, 6.5), FUR, 2, B); cel(g, E(72, 34, 6.5, 6.5), FUR, 2, B);
  cel(g, P('M26 36C26 14 74 14 74 36C74 54 62 58 50 58C38 58 26 54 26 36Z'), FUR, 4, B);
  cel(g, P('M35 47C35 38 46 40 50 40C54 40 65 38 65 47C65 55 57 57 50 57C43 57 35 55 35 47Z'), CREAM, 2, FUR[2], 1.2);
  cel(g, P('M45 40Q50 37 55 40Q54 45 50 45.5Q46 45 45 40Z'), ['#907068', '#402018', '#201008'], 1, B, 1);
  if (mood === 'alegre') { g.fillStyle = '#701828'; g.fill(P('M43 48.5H57Q56 55.5 50 55.5Q44 55.5 43 48.5Z')); dot(g, 50, 54, 3, 1.6, '#f87890'); } else if (mood === 'susto') dot(g, 50, 51.5, 3, 2.7, '#701828'); else line(g, 'M44 49Q47 52 50 48.5Q53 52 56 49', B, 1.4);
  for (const x of [39, 61]) {
    if (blink || mood === 'alegre') line(g, blink ? `M${x - 4} 35H${x + 4}` : `M${x - 4} 37Q${x} 30 ${x + 4} 37`, B, 2); else { dot(g, x, 34.5, mood === 'susto' ? 5 : 4, mood === 'susto' ? 6 : 5, B); dot(g, x - 1.4, 32.5, 1.7, 1.8, '#ffffff'); dot(g, x + 1.4, 37, 1, 1, '#8898c0'); }
    if (mood === 'susto') line(g, x < 50 ? 'M34 28L42 25' : 'M66 28L58 25', B, 1.8);
  }
  dot(g, 32, 43, 3, 1.8, '#f08868'); dot(g, 68, 43, 3, 1.8, '#f08868');
  line(g, 'M36 46L25 44M36 49L26 50M64 46L75 44M64 49L74 50', B, 0.9);
  cel(g, P('M31 23C30 -2 70 -2 69 23Z'), YEL, 5, B); line(g, 'M32 20Q50 25 68 20', '#c03028', 3.4);
  cel(g, P('M17 26Q22 19 50 20Q78 19 83 26Q78 31 50 29Q22 31 17 26Z'), YEL, 2, B);
  // barca
  cel(g, P('M2 62Q50 76 98 58Q94 84 82 90H20Q7 84 2 62Z'), ['#f8a068', '#c85028', '#702018'], 6, B);
  line(g, 'M3 64Q50 78 97 60', '#fff0c8', 3.4); line(g, 'M8 76Q50 86 92 73', '#702018', 1.2);
  cel(g, E(24, 80, 4, 4), ['#ffffff', '#f8f0d8', '#c8a878'], 1.5, B, 1.6); cel(g, E(77, 78, 4, 4), ['#ffffff', '#f8f0d8', '#c8a878'], 1.5, B, 1.6);
}

function drawRival(g, id, mood, blink) {
  const sad = mood === 'susto', eye = (x, y, r) => { cel(g, E(x, y, r, r), ['#ffffff', '#ffffff', '#c8d0e0'], 1.6, DARK, 2.2); if (blink) line(g, `M${x - r} ${y}H${x + r}`, DARK, 2.4); else { dot(g, x + (sad ? 0 : 1), y + (sad ? 1 : 0), r * 0.5, r * 0.62, DARK); dot(g, x - r * 0.25, y - r * 0.35, r * 0.25, r * 0.25, '#ffffff'); } };
  if (id === 'tenaza') {
    const O = ['#ffb078', '#e85020', '#901808'];
    for (const [a, b] of [['M18 56L4 64', 'M54 56L68 64'], ['M20 61L9 71', 'M52 61L63 71']]) for (const s of [a, b]) { line(g, s, DARK, 6); line(g, s, O[1], 3); }
    line(g, 'M16 48L10 32M56 48L62 32', DARK, 9); line(g, 'M16 48L10 32M56 48L62 32', O[1], 5.4);
    cel(g, P('M11 34C-3 30 -2 8 12 5L11 18L20 8C26 20 22 34 11 34Z'), O, 4); cel(g, P('M61 34C75 30 74 8 60 5L61 18L52 8C46 20 50 34 61 34Z'), O, 4);
    line(g, 'M29 40V28M43 40V28', DARK, 6); line(g, 'M29 40V28M43 40V28', O[1], 3);
    cel(g, P('M12 52C12 34 60 34 60 52C60 68 48 71 36 71C24 71 12 68 12 52Z'), O, 5); cel(g, P('M22 62C22 55 50 55 50 62C50 70 44 71 36 71C28 71 22 70 22 62Z'), ['#fff0c8', '#ffd090', '#d88848'], 2, O[2], 1);
    eye(28, 25, 7); eye(44, 25, 7); line(g, sad ? 'M30 53Q36 47 42 53' : 'M27 48Q36 57 45 48', DARK, 2.2);
    if (!sad) line(g, 'M20 16L33 20M52 16L39 20', DARK, 2.4);
  } else if (id === 'percebe') {
    cel(g, P('M0 72Q8 54 36 56Q64 54 72 72Z'), ['#a8b8b0', '#687870', '#384840'], 4);
    cel(g, P('M25 40H47L50 62H22Z'), ['#a07898', '#583850', '#301828'], 4); line(g, 'M24 47H48M23 54H49', '#301828', 1.6);
    cel(g, P('M12 44C6 24 20 10 36 2C52 10 66 24 60 44Q36 52 12 44Z'), ['#ffffff', '#e8dcc0', '#a08868'], 5); line(g, 'M36 4V22M24 11L21 22M48 11L51 22', '#a08868', 1.6);
    eye(27, 30, 6.5); eye(45, 30, 6.5); line(g, sad ? 'M18 22L31 19M54 22L41 19' : 'M18 18L32 24M54 18L40 24', DARK, 3);
    cel(g, P('M36 38C44 34 52 42 62 37C58 50 44 49 36 43C28 49 14 50 10 37C20 42 28 34 36 38Z'), ['#ffffff', '#f0f0f8', '#a8b0c8'], 2);
  } else {
    line(g, 'M34 20C32 -2 56 -4 61 12', DARK, 5); line(g, 'M34 20C32 -2 56 -4 61 12', '#6878d0', 2.2);
    dot(g, 62, 17, 9, 9, '#a89838'); cel(g, E(62, 17, 5.5, 5.5), ['#ffffff', '#fff080', '#e8b020'], 2);
    cel(g, P('M4 50L0 36L14 42ZM68 50L72 36L58 42Z'), ['#8898f0', '#4050a8', '#202060'], 2);
    cel(g, P('M6 44C6 14 66 14 66 44C66 66 52 71 36 71C20 71 6 66 6 44Z'), ['#7888e8', '#3848a0', '#181c58'], 6);
    const my = sad ? 62 : 60; g.fillStyle = DARK; g.fill(P(`M12 47Q36 ${sad ? 44 : 54} 60 47Q58 ${my + 6} 36 ${my + 7}Q14 ${my + 6} 12 47Z`)); g.fillStyle = '#902048'; g.fill(E(36, my + 2, 11, 3.4));
    g.fillStyle = '#ffffff'; g.fill(P('M16 48L19 57L23 50ZM26 50L29 60L33 51ZM38 51L42 60L46 50ZM49 50L53 57L56 48ZM23 65L26 57L30 66ZM41 66L45 57L49 65Z'));
    eye(23, 34, 8); eye(49, 34, 8);
  }
}

const store = new Map();
const keep = (key, f) => { if (!store.has(key)) store.set(key, f()); return store.get(key); };
/** h: alto en píxeles. Los originales miden 102×94 (Nilo) y 74×74 (rivales). */
export const nilo = (h, mood, blink) => keep(`n${h}${mood}${blink}`, () => bake((h * 102) / 94, h, (g) => { g.scale(h / 94, h / 94); g.translate(1, 3); drawNilo(g, mood, blink); }));
export const rival = (h, id, mood, blink) => keep(`r${h}${id}${mood}${blink}`, () => bake(h, h, (g) => { g.scale(h / 74, h / 74); g.translate(1, 1); drawRival(g, id, mood, blink); }));

export const cloud = (w, c) => keep('c' + w + c, () => bake(w, w * 0.42, (g) => { const h = w * 0.42, p = new Path2D(); for (const [x, y, r] of [[0.2, 0.68, 0.3], [0.42, 0.42, 0.4], [0.66, 0.5, 0.36], [0.83, 0.72, 0.26]]) p.addPath(E(x * w, y * h, r * h * 1.05)); p.rect(w * 0.18, h * 0.7, w * 0.66, h * 0.28); g.fillStyle = mix(c, '#7890b8', 0.4); g.fill(p); g.translate(-1.2, -2.2); g.fillStyle = c; g.fill(p); }));

/** Paisaje del horizonte de cada mundo: 100×70, apoyado en la base. */
const LAND = {
  arena(g) { cel(g, P('M0 72Q14 50 48 50Q86 50 100 72Z'), ['#fff0b0', '#f0c878', '#b88040'], 5); line(g, 'M34 54Q40 36 32 18', '#402008', 6); line(g, 'M34 54Q40 36 32 18', '#a86830', 3.4); for (const s of ['M32 18Q18 6 6 18Q18 14 32 20Z', 'M32 18Q22 24 14 34Q14 20 30 17Z', 'M32 18Q44 4 58 14Q46 14 34 20Z', 'M32 18Q46 20 50 32Q40 22 31 20Z']) cel(g, P(s), ['#a0f060', '#30a048', '#105838'], 2, '#083820', 1.8); cel(g, P('M58 54V38H84V54Z'), ['#fff0c8', '#e8b870', '#a06830'], 3); cel(g, P('M52 40L71 22L90 40Z'), ['#ffb070', '#d84830', '#802018'], 3); g.fillStyle = '#582818'; g.fillRect(67, 44, 8, 10); },
  algas(g) { cel(g, P('M0 72Q10 40 34 44Q50 26 70 42Q92 40 100 72Z'), ['#a8e868', '#409848', '#185038'], 7); for (const [x, y] of [[22, 40], [50, 28], [76, 38]]) { line(g, `M${x} ${y + 22}V${y}`, '#382010', 5); cel(g, E(x, y - 6, 15, 12), ['#d0f880', '#58b850', '#207040'], 4, '#103820', 2); } },
  coral(g) { cel(g, P('M0 72Q16 46 46 54Q80 44 100 72Z'), ['#ffd0a0', '#f07860', '#a03850'], 5); cel(g, P('M58 54L62 18H76L80 54Z'), ['#ffffff', '#f8f0f0', '#b0a8c0'], 4); g.save(); g.clip(P('M58 54L62 18H76L80 54Z')); g.fillStyle = '#e03848'; g.fillRect(50, 24, 40, 7); g.fillRect(50, 38, 40, 7); g.restore(); cel(g, P('M61 18V9H77V18Z'), ['#fff8a0', '#ffd838', '#c88810'], 3); cel(g, P('M58 10L69 0L80 10Z'), ['#ff9878', '#d83040', '#801830'], 2); },
  barco(g) { g.save(); g.rotate(-0.12); line(g, 'M48 58V6M70 60V20', '#201008', 5.6); line(g, 'M48 58V6M70 60V20', '#885830', 3); cel(g, P('M46 10L18 40Q34 36 46 42Z'), ['#fff8e0', '#d8c8a0', '#887858'], 4); cel(g, P('M72 24L92 48Q80 44 72 50Z'), ['#fff8e0', '#d8c8a0', '#887858'], 3); cel(g, P('M4 54Q48 62 92 60Q90 90 60 92H20Q6 80 4 54Z'), ['#c88850', '#804820', '#402010'], 6); line(g, 'M8 66Q48 72 88 70', '#e0b058', 2); g.restore(); },
  hielo(g) { cel(g, P('M0 72L14 36L26 44L42 10L56 34L66 24L84 50L100 72Z'), ['#ffffff', '#c0e8f8', '#68a8d8'], 10, '#205080'); line(g, 'M42 12L38 40L48 56M66 26L62 48', '#ffffff', 2); line(g, 'M26 46L30 60M80 50L74 64', '#5890c8', 1.6); },
  chimenea(g) { cel(g, P('M0 72Q26 58 38 22H62Q74 58 100 72Z'), ['#a86858', '#603038', '#301420'], 8); cel(g, P('M38 22Q50 28 62 22L66 36Q58 34 56 46Q50 32 46 42Q42 30 34 36Z'), ['#fff080', '#ff8818', '#d02818'], 2, '#401018', 1.6); for (const [x, y, r] of [[52, 12, 9], [64, 5, 8], [42, 6, 7]]) cel(g, E(x, y, r), ['#d8a8a0', '#906068', '#583848'], 3, '#381828', 1.4); },
  fosa(g) { cel(g, P('M0 72L10 40Q18 30 24 46L34 18Q44 8 50 26L56 44L68 30Q80 26 84 48L100 72Z'), ['#7870b8', '#383878', '#181840'], 7, '#0c0c28'); for (const [x, y] of [[40, 30], [18, 52], [72, 44], [54, 58]]) { dot(g, x, y, 2.6, 2.6, '#308890'); dot(g, x, y, 1.3, 1.3, '#a0fff0'); } },
  remolino(g) { for (const [y, w, c] of [[62, 24, '#583890'], [50, 18, '#7050a8'], [39, 24, '#8868c0'], [27, 32, '#a888d8'], [14, 42, '#c8a8f0']]) { cel(g, E(50 + Math.sin(y) * 4, y, w, 7), [mix(c, '#ffffff', 0.5), c, mix(c, '#201048', 0.4)], 3, '#281848', 1.8); } },
};
export const land = (kind) => keep('l' + kind, () => bake(104, 74, (g) => { g.translate(2, 2); LAND[kind](g); }));

/** Decorado submarino, detrás del pozo. r: azar con semilla. */
export function seabed(kind, w, h, r) {
  return bake(w, h, (g) => {
    const xs = [10, 34, 58, 84, 108, 134, 158, 184];
    xs.forEach((x, i) => {
      const k = h * r(0.3, 0.62), y = h;
      g.save(); g.translate(x + r(-6, 6), y);
      if (kind === 'arena' || kind === 'algas') { const n = kind === 'algas' ? 1.35 : 0.75; for (const d of [-7, 2, 9]) { const s = `M${d} 0C${d + 12} ${-k * n * 0.3} ${d - 14} ${-k * n * 0.6} ${d + 5} ${-k * n * (d === 2 ? 1 : 0.75)}`; line(g, s, '#083830', 8); line(g, s, i % 2 ? '#38a858' : '#1c7850', 5); line(g, s, i % 2 ? '#80d868' : '#40a060', 1.4); } } else if (kind === 'coral') {
        const c = [['#ffb090', '#f06050', '#902840'], ['#fff090', '#f0b030', '#986018'], ['#ffb8e0', '#e060a8', '#803070']][i % 3], br = (x0, y0, a, l, d) => { const x1 = x0 + Math.sin(a) * l, y1 = y0 - Math.cos(a) * l, s = `M${x0} ${y0}L${x1} ${y1}`; const q = () => { line(g, s, c[1], 3 + d * 2.2); line(g, s, c[0], 1.2); }; line(g, s, c[2], 6 + d * 2.2); if (d) { br(x1, y1, a - 0.6, l * 0.7, d - 1); br(x1, y1, a + 0.5, l * 0.72, d - 1); } q(); }; br(0, 0, 0, k * 0.36, 2);
      } else if (kind === 'hielo') cel(g, P(`M-13 0L-3 ${-k * 1.1}L3 ${-k * 1.1}L14 0Z`), ['#ffffff', '#a8d8f0', '#5898c8'], 5, '#285888'); else if (kind === 'chimenea') { cel(g, P(`M-15 0Q-6 ${-k * 0.5} -6 ${-k * 0.8}H6Q6 ${-k * 0.5} 15 0Z`), ['#a06860', '#583038', '#281018'], 5); dot(g, 0, -k * 0.8, 6, 2, '#ffb038'); for (let j = 1; j < 4; j++) dot(g, r(-3, 3), -k * (0.8 + j * 0.13), 4 + j, 4 + j * 0.6, '#803840'); } else if (kind === 'barco') { g.rotate(i < 4 ? 0.2 : -0.22); const s = `M0 6V${-k * 1.25}M-16 ${-k}H16`; line(g, s, '#201008', 7); line(g, s, '#684020', 4); line(g, s, '#a87040', 1.2); cel(g, P(`M-15 ${-k + 3}H15Q10 ${-k * 0.75} 13 ${-k * 0.5}L-10 ${-k * 0.56}Z`), ['#c8d0b8', '#889888', '#485860'], 3); } else {
        const c = kind === 'fosa' ? [['#e0fff8', '#50e0d0', '#187880'], ['#f0d8ff', '#b080f8', '#583098']] : [['#fff0f8', '#ff98c8', '#984078'], ['#ffffd0', '#ffd850', '#a87820']]; const s = `M0 0Q9 ${-k * 0.5} 0 ${-k}`; line(g, s, '#101030', 6); line(g, s, '#6058a0', 3); dot(g, 0, -k, 13, 13, mix(c[i % 2][2], '#101840', 0.4)); cel(g, E(0, -k, 7, 7), c[i % 2], 3);
      }
      g.restore();
    });
  });
}
