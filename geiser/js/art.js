// Personajes, paisajes y tapas de Géiser. Se dibujan con curvas y se convierten en píxeles duros al hornearlos.
import { bake, canvas, dither, loose, text, DARK, mix } from './pixel.js';
import { WORLDS, KINDS } from './worlds.js';

const TAU = Math.PI * 2, P = (s) => new Path2D(s);
const E = (x, y, rx, ry = rx, a = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, TAU); return p; };
/** Forma con contorno, luz arriba a la izquierda y sombra abajo a la derecha. col = [luz, color, sombra] */
function cel(g, p, [l, a, b], d = 3, line = DARK, lw = 2.6, rule = 'nonzero') {
  if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(p); }
  g.save(); g.clip(p, rule); g.fillStyle = a; g.fillRect(-20, -20, 300, 300);
  if (rule === 'nonzero') for (const [k, c] of [[1.4, l], [-d, b]]) { const q = new Path2D(); q.rect(-400, -400, 1000, 1000); q.addPath(p, new DOMMatrix([1, 0, 0, 1, k, k])); g.fillStyle = c; g.fill(q, 'evenodd'); }
  g.restore();
}
const line = (g, s, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(P(s)); };
const both = (g, s, c, w, o = DARK) => { line(g, s, o, w + 3.4); line(g, s, c, w); };
const dot = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.fill(E(x, y, rx, ry)); };
const fill = (g, s, c) => { g.fillStyle = c; g.fill(P(s)); };
const WHITE = ['#ffffff', '#f4f4fc', '#a8b0d0'], GOLD = ['#fff8a0', '#f8c020', '#a86808'], IVORY = ['#ffffff', '#fff0d0', '#d0a878'];

// ------------------------------------------------------------ Nilo, y su disfraz para cada libro
const FUR = ['#d89860', '#a86838', '#683818'], CREAM = ['#fffff0', '#ffe8c0', '#d8a878'], RED = ['#ff9878', '#e83838', '#901830'], YEL = ['#fff8a0', '#ffc818', '#c07808'], B = '#301008';
const HATS = {
  caperucita(g) { cel(g, P('M14 58C10 -10 90 -10 86 58Q78 62 70 56C80 22 62 13 50 13C38 13 20 22 30 56Q22 62 14 58Z'), RED, 4, B); cel(g, E(50, 60, 4, 4), GOLD, 1.5, B, 1.8); },
  isla(g) { cel(g, P('M8 25Q14 2 34 6Q50 -6 66 6Q86 2 92 25Q50 10 8 25Z'), ['#7890d8', '#304898', '#182050'], 4, B); line(g, 'M10 24Q50 9 90 24', '#ffd038', 2.6); cel(g, E(50, 7, 4.4, 4), WHITE, 1, B, 1.4); line(g, 'M42 13L58 17M58 13L42 17', '#ffffff', 2); cel(g, P('M80 14Q98 4 96 -2Q80 -2 74 10Z'), RED, 2, B, 2); },
  alicia(g) { cel(g, P('M34 20L30 -2H70L66 20Z'), ['#c090f8', '#7038b8', '#381868'], 5, B); fill(g, 'M33 12H67L66 20H34Z', '#ffc820'); cel(g, P('M18 24Q50 12 82 24Q50 32 18 24Z'), ['#c090f8', '#7038b8', '#381868'], 2, B); g.save(); g.rotate(0.12); cel(g, P('M60 -4H72V13H60Z'), WHITE, 1, B, 1.6); fill(g, 'M66 9L62.4 4Q63 0.6 66 3Q69 0.6 69.6 4Z', '#e02038'); g.restore(); },
  leguas(g) { const p = P('M12 38C12 -12 88 -12 88 38C88 58 74 64 50 64C26 64 12 58 12 38Z M27 38C27 54 36 58 50 58C64 58 73 54 73 38C73 10 27 10 27 38Z'); cel(g, p, ['#fff0a0', '#d89828', '#885010'], 0, B, 2.6, 'evenodd'); line(g, 'M17 26Q22 6 44 1', '#fff0a0', 3); for (const [x, y] of [[20, 44], [80, 44], [27, 13], [73, 13]]) dot(g, x, y, 2, 2, '#704008'); cel(g, P('M42 2V-3H58V2Z'), GOLD, 2, B, 2); line(g, 'M38 17V24M50 15V22M62 17V24', '#885010', 2.4); cel(g, P('M18 56Q50 72 82 56L86 66Q50 80 14 66Z'), ['#fff0a0', '#d89828', '#885010'], 3, B); },
  nieves(g) { cel(g, P('M26 24C24 -8 76 -8 74 24Z'), ['#88c0f8', '#3870c0', '#183870'], 4, B); for (const x of [24, 76]) cel(g, P(`M${x - 8} 22H${x + 8}V46Q${x} 56 ${x - 8} 46Z`), ['#88c0f8', '#3870c0', '#183870'], 3, B); cel(g, P('M20 26Q18 14 28 16Q34 10 40 15Q46 9 52 14Q60 9 64 15Q72 11 76 17Q82 18 80 27Q50 18 20 26Z'), WHITE, 2, B); },
  noches(g) { cel(g, P('M20 25C10 -8 90 -8 80 25Q50 14 20 25Z'), ['#ffffff', '#f0e0f8', '#a888c8'], 4, B); line(g, 'M24 20Q40 -2 66 1M34 18Q56 2 78 14', '#a888c8', 1.8); cel(g, P('M50 6Q44 -8 58 -3Q56 4 52 8Z'), ['#80f0c8', '#20a878', '#085840'], 1.5, B, 1.8); cel(g, E(50, 14, 5, 5), ['#ff98a8', '#e02048', '#780828'], 1.5, B, 1.8); },
  oz(g) { cel(g, P('M28 21L45 1V-3H55V1L72 21Z'), ['#ffffff', '#b8c8d8', '#607088'], 6, B); cel(g, P('M24 24Q50 14 76 24Q50 30 24 24Z'), ['#ffffff', '#b8c8d8', '#607088'], 2, B); },
  polilla(g) { cel(g, P('M24 23C26 -6 66 -10 84 8Q94 18 90 30Q80 18 70 21Q48 13 24 23Z'), ['#9898f0', '#4848a8', '#202060'], 4, B); for (const [x, y] of [[44, 7], [60, 11], [74, 9]]) dot(g, x, y, 2, 2, '#ffe860'); cel(g, E(90, 33, 5.5, 5.5), WHITE, 2, B, 2); cel(g, P('M22 27Q50 13 77 25L75 18Q50 8 24 20Z'), WHITE, 1.5, B, 2); },
  biblioteca(g) { g.lineWidth = 4.4; g.strokeStyle = B; g.stroke(E(39, 35, 9, 8.6)); g.stroke(E(61, 35, 9, 8.6)); g.lineWidth = 2; g.strokeStyle = '#ffd038'; g.stroke(E(39, 35, 9, 8.6)); g.stroke(E(61, 35, 9, 8.6)); line(g, 'M48 34Q50 32 52 34', B, 2); both(g, 'M44 16Q46 8 52 11M50 15Q54 6 58 11', FUR[1], 2, B); },
};
function drawNilo(g, mood, blink, outfit) {
  const read = outfit === 'biblioteca';
  if (!read) { // la red con la que recoge los dibujos
    line(g, 'M84 12L70 74', B, 5); line(g, 'M84 12L70 74', '#c88848', 2.4);
    g.strokeStyle = B; g.lineWidth = 4.4; g.stroke(E(88, 9, 11, 6, 0.3)); g.strokeStyle = '#f8d048'; g.lineWidth = 1.8; g.stroke(E(88, 9, 11, 6, 0.3));
    line(g, 'M79 12Q84 28 92 24Q98 20 98 12M83 13L88 25M90 14L88 25M80 18L96 19', '#e8f8f8', 1);
  }
  const top = outfit === 'caperucita' ? RED : outfit === 'isla' ? ['#7890d8', '#304898', '#182050'] : outfit === 'polilla' ? ['#9898f0', '#4848a8', '#202060'] : outfit === 'oz' ? ['#90d870', '#309848', '#105028'] : RED;
  cel(g, P('M31 56Q50 48 69 56L74 84H26Z'), top, 4, B);
  line(g, 'M50 52V80', B, 1.6); dot(g, 54, 62, 1.7, 1.7, '#ffe038'); dot(g, 54, 70, 1.7, 1.7, '#ffe038');
  cel(g, P('M36 52Q50 62 64 52L61 60Q50 66 39 60Z'), ['#80e8f0', '#28a8c8', '#106088'], 2, B, 2);
  const arm = read ? ['M33 60L26 74', 'M67 60L74 74'] : mood === 'alegre' ? ['M33 60L17 38', 'M67 60L82 40'] : mood === 'susto' ? ['M33 60L25 44', 'M67 60L75 44'] : ['M33 60L24 74', 'M67 60L74 60'];
  const hand = () => { for (const a of arm) { line(g, a, B, 12); line(g, a, top[1], 8.4); line(g, a, top[0], 2); const [x, y] = a.split('L')[1].split(' ').map(Number); cel(g, E(x, y, 5, 5), FUR, 2, B, 2.4); } };
  hand();
  cel(g, E(28, 34, 6.5, 6.5), FUR, 2, B); cel(g, E(72, 34, 6.5, 6.5), FUR, 2, B);
  cel(g, P('M26 36C26 14 74 14 74 36C74 54 62 58 50 58C38 58 26 54 26 36Z'), FUR, 4, B);
  cel(g, P('M35 47C35 38 46 40 50 40C54 40 65 38 65 47C65 55 57 57 50 57C43 57 35 55 35 47Z'), CREAM, 2, FUR[2], 1.2);
  cel(g, P('M45 40Q50 37 55 40Q54 45 50 45.5Q46 45 45 40Z'), ['#907068', '#402018', '#201008'], 1, B, 1);
  if (mood === 'alegre') { fill(g, 'M43 48.5H57Q56 55.5 50 55.5Q44 55.5 43 48.5Z', '#701828'); dot(g, 50, 54, 3, 1.6, '#f87890'); } else if (mood === 'susto') dot(g, 50, 51.5, 3, 2.7, '#701828'); else line(g, 'M44 49Q47 52 50 48.5Q53 52 56 49', B, 1.4);
  for (const x of [39, 61]) {
    if (blink || mood === 'alegre') line(g, blink ? `M${x - 4} 35H${x + 4}` : `M${x - 4} 37Q${x} 30 ${x + 4} 37`, B, 2); else { dot(g, x, 34.5, mood === 'susto' ? 5 : 4, mood === 'susto' ? 6 : 5, B); dot(g, x - 1.4, 32.5, 1.7, 1.8, '#ffffff'); dot(g, x + 1.4, 37, 1, 1, '#8898c0'); }
    if (mood === 'susto') line(g, x < 50 ? 'M34 28L42 25' : 'M66 28L58 25', B, 1.8);
  }
  dot(g, 32, 43, 3, 1.8, '#f08868'); dot(g, 68, 43, 3, 1.8, '#f08868');
  line(g, 'M36 46L25 44M36 49L26 50M64 46L75 44M64 49L74 50', B, 0.9);
  if (HATS[outfit]) HATS[outfit](g); else { cel(g, P('M31 23C30 -2 70 -2 69 23Z'), YEL, 5, B); line(g, 'M32 20Q50 25 68 20', '#c03028', 3.4); cel(g, P('M17 26Q22 19 50 20Q78 19 83 26Q78 31 50 29Q22 31 17 26Z'), YEL, 2, B); }
  if (read) { // libro abierto entre las patas
    cel(g, P('M4 66Q28 58 50 68Q72 58 96 66L98 94Q72 86 50 95Q28 86 2 94Z'), ['#f08060', '#b83030', '#601020'], 3, B); cel(g, P('M8 64Q28 56 50 66Q72 56 92 64L93 88Q72 82 50 91Q28 82 7 88Z'), IVORY, 2, B, 1.6); line(g, 'M50 66V91M14 69Q28 64 43 71M13 75Q28 70 43 77M13 81Q28 76 43 83M57 71Q72 64 86 69M57 77Q72 70 87 75', '#a88860', 1.4);
    for (const x of [12, 88]) cel(g, E(x, 84, 6, 5), FUR, 2, B, 2.4);
    return;
  }
  // barca: un barco de papel hecho con una página
  cel(g, P('M0 62L30 68L50 58L70 68L98 58L82 90H18Z'), IVORY, 6, B); line(g, 'M30 68L36 89M70 68L64 89', '#d0a878', 1.6); line(g, 'M14 73L26 75M17 79L28 81M74 75L87 71M73 81L83 78M41 70H59M41 76H59M42 82H58', '#a88860', 1.4);
}

// ------------------------------------------------------------ villanos (100×100)
/** Ojo con párpado y mirada. o: iris, párpado (color), enfado (ceja), tamaño de la pupila */
function eye(g, x, y, rx, ry, m, o = {}) {
  const { iris = '#201828', lid = null, brow = 0, white = '#ffffff', line: ln = DARK } = o;
  cel(g, E(x, y, rx, ry), [white, white, mix(white, '#5868a0', 0.35)], 1.6, ln, 2.2);
  if (m.blink) { g.save(); g.clip(E(x, y, rx, ry)); g.fillStyle = lid || '#808090'; g.fillRect(x - rx, y - ry, rx * 2, ry * 2); g.restore(); line(g, `M${x - rx} ${y + 1}Q${x} ${y + ry * 0.7} ${x + rx} ${y + 1}`, DARK, 2); return; }
  const k = m.hurt ? 0.34 : 0.6, dx = m.hurt ? 0 : -rx * 0.2, dy = m.hurt ? 0 : ry * 0.12;
  dot(g, x + dx, y + dy, rx * k, ry * k, iris); dot(g, x + dx, y + dy, rx * k * 0.5, ry * k * 0.6, DARK); dot(g, x + dx - rx * 0.22, y + dy - ry * 0.26, rx * 0.2, ry * 0.2, '#ffffff');
  if (lid && !m.hurt) { g.save(); g.clip(E(x, y, rx + 0.5, ry + 0.5)); g.fillStyle = lid; g.translate(x, y - ry * (m.mad ? 0.45 : 0.3)); g.rotate(brow * (m.mad ? 0.5 : 0.28)); g.fillRect(-rx * 2, -ry * 2, rx * 4, ry * 2); g.fillStyle = DARK; g.fillRect(-rx * 2, -1.1, rx * 4, 2.2); g.restore(); }
}
const teeth = (g, clip, s, back = '#701028') => { fill(g, clip, back); g.save(); g.clip(P(clip)); fill(g, s, '#ffffff'); g.restore(); line(g, clip, DARK, 2); };
const VILLAIN = {
  lobo(g, m) { // con el camisón, las gafas y el gorro de la abuela
    const F = ['#b8c0d0', '#78809c', '#404660'];
    cel(g, P('M10 104Q14 70 50 68Q86 70 90 104Z'), ['#ffd0e0', '#f090b0', '#a84878'], 5); for (const [x, y] of [[26, 90], [50, 94], [74, 90], [38, 100], [62, 100]]) dot(g, x, y, 2.4, 2.4, '#fff0f8');
    cel(g, P('M20 34L8 4L40 18Z'), F, 4); cel(g, P('M80 34L92 4L60 18Z'), F, 4); fill(g, 'M20 26L14 11L30 19Z', '#e890a0'); fill(g, 'M80 26L86 11L70 19Z', '#e890a0');
    cel(g, P('M14 42C12 14 88 14 86 42L96 54L82 56Q78 64 70 66C70 82 60 86 50 86C40 86 30 82 30 66Q22 64 18 56L4 54Z'), F, 5);
    cel(g, P('M30 60C32 46 68 46 70 60C72 78 62 84 50 84C38 84 28 78 30 60Z'), ['#ffffff', '#e0e0e8', '#a0a0b8'], 3, F[2], 1.6);
    if (m.hurt) { cel(g, E(50, 74, 7, 6), ['#a02848', '#701028', '#400818'], 1); } else teeth(g, m.mad ? 'M31 60Q50 70 69 60Q70 84 50 84Q30 84 31 60Z' : 'M31 62Q50 72 69 62Q66 78 50 79Q34 78 31 62Z', 'M30 58L36 72L42 62L47 74L50 62L53 74L58 62L64 72L70 58ZM34 86L40 76L46 86L50 77L54 86L60 76L66 86Z');
    cel(g, P('M41 50Q50 44 59 50Q58 59 50 60Q42 59 41 50Z'), ['#8088a0', '#282838', '#101018'], 1.5);
    eye(g, 34, 40, 8, 8.4, m, { white: '#fff090', iris: '#a03010', lid: F[1], brow: 1 }); eye(g, 66, 40, 8, 8.4, m, { white: '#fff090', iris: '#a03010', lid: F[1], brow: -1 });
    for (const x of [34, 66]) { g.lineWidth = 4.6; g.strokeStyle = DARK; g.stroke(E(x, 41, 12, 11)); g.lineWidth = 2; g.strokeStyle = '#ffd038'; g.stroke(E(x, 41, 12, 11)); } both(g, 'M46 40Q50 37 54 40', '#ffd038', 1.4);
    cel(g, P('M18 28C18 -6 74 -8 88 14Q98 28 92 44Q82 26 74 26Q48 14 18 28Z'), ['#ffffff', '#c8d8f8', '#7890c8'], 5); for (const [x, y] of [[40, 8], [58, 6], [74, 14]]) dot(g, x, y, 2.2, 2.2, '#f090b0'); cel(g, E(92, 47, 6.5, 6.5), ['#ffd0e0', '#f090b0', '#a84878'], 2);
    for (let i = 0; i < 7; i++) cel(g, E(18 + i * 10.4, 27 - Math.sin((i / 6) * 3.1) * 7, 6, 4.6), WHITE, 1.5, DARK, 1.8);
  },
  silver(g, m) { // morsa pirata con loro
    const S = ['#d0a088', '#986050', '#583028'], C = ['#58a0c0', '#1c5878', '#0c2c48'];
    cel(g, P('M4 104Q6 66 50 64Q94 66 96 104Z'), C, 6); cel(g, P('M38 70L50 104L62 70Z'), WHITE, 3); line(g, 'M30 72L42 104M70 72L58 104', '#ffd038', 2.6); for (const y of [84, 95]) { dot(g, 29, y, 2.6, 2.6, '#ffd038'); dot(g, 71, y, 2.6, 2.6, '#ffd038'); }
    cel(g, P('M16 46C14 16 86 16 84 46C88 70 70 76 50 76C30 76 12 70 16 46Z'), S, 5);
    for (const [a, b] of [[36, 1], [64, -1]]) cel(g, P(`M${a - 6} 66L${a + b * 3} ${m.mad ? 100 : 97}Q${a + 8} 86 ${a + 6} 66Z`), IVORY, 3);
    if (m.hurt) dot(g, 50, 72, 7, 6, '#701028'); else fill(g, 'M42 68H58Q57 80 50 80Q43 80 42 68Z', '#701028');
    cel(g, E(36, 60, 17, 12, -0.2), ['#f0d0b8', '#d0a080', '#905848'], 3.4); cel(g, E(64, 60, 17, 12, 0.2), ['#f0d0b8', '#d0a080', '#905848'], 3.4);
    for (const [x, y] of [[28, 58], [34, 63], [41, 58], [59, 58], [66, 63], [72, 58]]) dot(g, x, y, 1.4, 1.4, '#583028'); line(g, 'M22 60L2 55M22 65L4 68M78 60L96 55M78 65L95 68', DARK, 1.6);
    cel(g, E(50, 51, 7, 5), ['#a07068', '#482020', '#201010'], 1.5);
    eye(g, 66, 40, 7.4, 7.4, m, { iris: '#2068a0', lid: S[1], brow: -1 }); line(g, 'M16 28L82 34', DARK, 3); cel(g, P('M24 34L44 35Q44 49 34 49Q24 48 24 34Z'), ['#606070', '#282838', '#101018'], 2); line(g, m.hurt ? 'M58 28L74 24' : 'M57 30L75 27', DARK, 4);
    cel(g, P('M4 30Q6 6 30 12Q50 -12 70 12Q94 6 96 30Q50 16 4 30Z'), ['#785880', '#382040', '#180c20'], 5); line(g, 'M6 29Q50 14 94 29', '#ffd038', 3); dot(g, 50, 9, 6, 5, '#ffffff'); line(g, 'M39 14L61 21M61 14L39 21', '#ffffff', 3); dot(g, 48, 9, 1.4, 1.8, DARK); dot(g, 52.4, 9, 1.4, 1.8, DARK);
    const up = m.mad ? -5 : 0; g.translate(0, up); cel(g, P('M84 92L92 108L98 90Z'), ['#80f0ff', '#1890d0', '#084880'], 2); cel(g, E(88, 80, 9, 12, 0.2), ['#ffa090', '#e83030', '#881020'], 3); cel(g, P('M88 74Q98 78 95 92Q88 90 86 80Z'), ['#80f0ff', '#1890d0', '#084880'], 2, DARK, 1.6); cel(g, E(84, 66, 8, 8), ['#ffa090', '#e83030', '#881020'], 2); dot(g, 82, 65, 3.6, 3.6, '#ffffff'); dot(g, 81.4, 65, 1.6, 1.8, DARK); cel(g, P(m.mad ? 'M78 62Q66 62 70 70L79 68Z' : 'M78 63Q69 64 72 73L80 69Z'), GOLD, 1.5, DARK, 1.8);
  },
  reina(g, m) { // bulldog con cuerpo de naipe y corona torcida
    const F = ['#ffe0b8', '#e8a868', '#a06030'], H = ['#ff9878', '#d83828', '#781818'];
    cel(g, P('M22 104L26 66H74L78 104Z'), WHITE, 4); fill(g, 'M50 100L38 88Q36 78 44 79Q49 80 50 85Q51 80 56 79Q64 78 62 88Z', '#e02038'); for (const x of [12, 88]) { both(g, x < 50 ? 'M28 78Q14 80 14 94' : 'M72 78Q86 80 86 94', '#e02038', 8); cel(g, E(x + (x < 50 ? 2 : -2), 95, 6, 6), WHITE, 2); }
    cel(g, P('M8 70Q10 60 20 62Q26 56 34 60Q42 56 50 60Q58 56 66 60Q74 56 80 62Q90 60 92 70Q90 80 80 77Q74 83 66 79Q58 84 50 79Q42 84 34 79Q26 83 20 77Q10 80 8 70Z'), WHITE, 3); line(g, 'M20 64V75M34 62V77M50 62V77M66 62V77M80 64V75', '#a8b0d0', 1.8);
    for (const [x, y, r] of [[13, 30, 9], [9, 44, 9], [14, 57, 8], [87, 30, 9], [91, 44, 9], [86, 57, 8]]) { cel(g, E(x, y, r, r), H, 3); line(g, `M${x - 3} ${y}Q${x} ${y - 5} ${x + 3} ${y}`, H[2], 1.4); }
    cel(g, P('M18 38C16 12 84 12 82 38C92 48 86 68 70 70Q50 74 30 70C14 68 8 48 18 38Z'), F, 5);
    for (const s of ['M22 22Q8 14 10 30Q18 34 28 26Z', 'M78 22Q92 14 90 30Q82 34 72 26Z']) cel(g, P(s), ['#d89858', '#a86030', '#603018'], 3);
    if (m.hurt) dot(g, 50, 63, 9, 6, '#701028'); else teeth(g, m.mad ? 'M28 56Q50 52 72 56Q74 74 50 74Q26 74 28 56Z' : 'M32 60Q50 56 68 60Q66 70 50 70Q34 70 32 60Z', 'M35 74L39 58L44 74ZM56 74L61 58L65 74Z');
    cel(g, P('M50 48Q40 44 30 49Q18 58 26 64Q38 68 50 57Q62 68 74 64Q82 58 70 49Q60 44 50 48Z'), ['#ffffff', '#fff0d8', '#d0a078'], 3); for (const [x, y] of [[31, 57], [37, 60], [63, 60], [69, 57]]) dot(g, x, y, 1.3, 1.3, F[2]);
    cel(g, P('M42 44Q50 39 58 44Q57 52 50 53Q43 52 42 44Z'), ['#807080', '#302030', '#100810'], 1.5); line(g, 'M38 30Q50 34 62 30M42 35Q50 38 58 35', F[2], 1.8);
    for (const [x, b] of [[33, 1], [67, -1]]) { eye(g, x, 38, 7.4, 7, m, { iris: '#308040', lid: '#58a8e8', brow: b }); line(g, `M${x - 8 * b} 36L${x - 12 * b} 32M${x - 8 * b} 39L${x - 13 * b} 38`, DARK, 1.8); } dot(g, 21, 50, 4, 2.6, '#f87878'); dot(g, 79, 50, 4, 2.6, '#f87878');
    g.translate(50, 14); g.rotate(m.hurt ? 0.4 : 0.14); cel(g, P('M-19 6L-23 -12L-11 -4L0 -17L11 -4L23 -12L19 6Z'), GOLD, 3); fill(g, 'M0 3L-5 -3Q-5 -8 0 -5Q5 -8 5 -3Z', '#e02038'); dot(g, -12, 1, 2, 2, '#40c0f8'); dot(g, 12, 1, 2, 2, '#40c0f8');
  },
  nemo(g, m) { // pulpo capitán, con monóculo y tubos de órgano
    const O = ['#ff9888', '#c84058', '#701838'], N = ['#6890d0', '#284080', '#101c48'];
    for (const [x, h] of [[8, 40], [20, 22], [80, 22], [92, 40]]) { cel(g, P(`M${x - 5} 104V${h}H${x + 5}V104Z`), ['#fff0a0', '#d0a030', '#805010'], 3); fill(g, `M${x - 2.6} ${h + 8}H${x + 2.6}L${x} ${h + 17}Z`, DARK); }
    for (const s of ['M34 74Q10 76 10 90Q12 102 22 96', 'M66 74Q90 76 90 90Q88 102 78 96', 'M42 78Q28 88 34 104', 'M58 78Q72 88 66 104', 'M50 80V106']) { line(g, s, DARK, 13); line(g, s, O[1], 9.4); line(g, s, O[0], 2.4); }
    for (const [x, y] of [[13, 84], [87, 84], [34, 92], [66, 92], [50, 94]]) dot(g, x, y, 2, 2, '#ffd0c0');
    if (m.mad) for (const s of ['M24 66Q2 60 6 42', 'M76 66Q98 60 94 42']) { line(g, s, DARK, 12); line(g, s, O[1], 8.6); line(g, s, O[0], 2.2); }
    cel(g, P('M16 46C12 4 88 4 84 46C84 64 70 72 50 72C30 72 16 64 16 46Z'), O, 6); for (const [x, y, r] of [[24, 34, 3], [77, 40, 3.4], [72, 30, 2]]) dot(g, x, y, r, r, O[2]);
    cel(g, P('M22 58Q30 50 42 55Q50 51 58 55Q70 50 78 58Q80 74 70 78Q66 90 58 84Q50 96 42 84Q34 90 30 78Q20 74 22 58Z'), ['#ffffff', '#e8e8f0', '#9098b8'], 3.4); line(g, 'M36 64Q38 74 36 78M50 68V82M64 64Q62 74 64 78', '#9098b8', 1.8);
    if (m.hurt) dot(g, 50, 63, 6, 5, '#501028'); else line(g, m.mad ? 'M40 60Q50 72 60 60Z' : 'M41 62Q50 67 59 62', DARK, 3);
    eye(g, 34, 42, 8.4, 9, m, { iris: '#187878', lid: O[1], brow: 0.8 }); eye(g, 66, 42, 9, 9.4, m, { iris: '#187878', lid: O[1], brow: -0.8 }); g.lineWidth = 5; g.strokeStyle = DARK; g.stroke(E(66, 42, 12, 12)); g.lineWidth = 2.4; g.strokeStyle = '#ffd038'; g.stroke(E(66, 42, 12, 12)); line(g, 'M77 47Q84 58 80 68', '#ffd038', 1.6);
    cel(g, P('M18 26Q18 2 50 0Q82 2 82 26Q50 14 18 26Z'), WHITE, 5); cel(g, P('M18 27Q50 13 82 27L80 34Q50 22 20 34Z'), N, 2); cel(g, P('M28 32Q50 22 72 32Q68 38 50 33Q32 38 28 32Z'), ['#606070', '#202030', '#101018'], 1.4); both(g, 'M50 6V17M45 10H55M43 13Q45 18 50 18Q55 18 57 13', '#ffd038', 1.8, N[2]);
  },
  nieves(g, m) { // búho blanco con corona de carámbanos
    const W = ['#ffffff', '#e0ecff', '#88a8e0'], I = ['#ffffff', '#88e0ff', '#2888d0'], up = m.mad;
    cel(g, P(up ? 'M22 60Q-8 40 2 14Q6 26 12 24Q12 36 20 34Q24 44 32 46Z' : 'M22 50Q2 62 6 92Q12 86 15 94Q20 88 26 96Z'), W, 4); cel(g, P(up ? 'M78 60Q108 40 98 14Q94 26 88 24Q88 36 80 34Q76 44 68 46Z' : 'M78 50Q98 62 94 92Q88 86 85 94Q80 88 74 96Z'), W, 4);
    cel(g, P('M16 50C14 10 86 10 84 50C88 84 76 106 50 106C24 106 12 84 16 50Z'), W, 6);
    for (const [x, y] of [[36, 80], [50, 80], [64, 80], [43, 88], [57, 88], [36, 96], [50, 96], [64, 96]]) line(g, `M${x - 4} ${y - 3}L${x} ${y + 1}L${x + 4} ${y - 3}`, '#6890d8', 2.4);
    cel(g, P('M50 66C36 76 18 66 20 46C22 28 42 26 50 38C58 26 78 28 80 46C82 66 64 76 50 66Z'), ['#ffffff', '#c0dcff', '#80a8e8'], 3, '#5078c0', 2);
    for (const [x, b] of [[35, 1], [65, -1]]) { eye(g, x, 47, 11, 11.4, m, { iris: '#7030c0', lid: '#8878e0', brow: b * 0.8 }); if (!m.blink) line(g, `M${x - 11 * b} 43L${x - 17 * b} 37M${x - 11 * b} 47L${x - 18 * b} 44`, DARK, 2); }
    cel(g, P(m.hurt ? 'M44 56Q50 52 56 56L50 74Z' : 'M44 55Q50 51 56 55L50 68Z'), GOLD, 2.4); if (m.hurt) fill(g, 'M47 62H53L50 71Z', '#701028');
    cel(g, P('M24 27L16 6L31 15L37 -6L46 12L50 -12L54 12L63 -6L69 15L84 6L76 27Q50 15 24 27Z'), I, 4); dot(g, 50, 14, 3.4, 4, '#c040e0'); if (m.hurt) for (const [x, y] of [[24, 34], [76, 36], [84, 24]]) cel(g, P(`M${x} ${y - 6}Q${x + 5} ${y + 1} ${x} ${y + 3}Q${x - 5} ${y + 1} ${x} ${y - 6}Z`), I, 1, DARK, 1.4);
  },
  genio(g, m) { // gato atigrado, medio humo, que sale de la lámpara
    const F = ['#ffd890', '#f09030', '#a04810'], V = ['#f0a0ff', '#a040d8', '#501080'];
    cel(g, P('M12 92Q0 88 -4 78L14 82Q30 76 50 78Q82 78 84 88Q100 84 94 96Q88 104 76 100Q50 108 26 102Z'), GOLD, 5); cel(g, P('M30 62Q24 78 50 80Q58 82 50 86Q76 86 72 62Z'), V, 4); cel(g, E(20, 72, 7, 5), V, 2); cel(g, E(80, 70, 8, 6), V, 2);
    cel(g, P('M24 62Q50 48 76 62Q74 78 50 78Q26 78 24 62Z'), F, 4); cel(g, P('M22 60Q36 52 44 58L40 78Q24 76 22 60ZM78 60Q64 52 56 58L60 78Q76 76 78 60Z'), ['#80f0e0', '#18a098', '#085058'], 3); if (m.mad) for (const [s, x] of [['M26 62Q8 56 10 38', 10], ['M74 62Q92 56 90 38', 90]]) { both(g, s, F[1], 9); cel(g, E(x, 36, 7, 7), IVORY, 2); } else { both(g, 'M26 64Q40 78 62 70', F[1], 8); both(g, 'M74 64Q60 80 38 71', F[1], 8); cel(g, E(62, 70, 5, 5), IVORY, 1.5); }
    cel(g, P('M18 26L16 2L40 14Z'), F, 4); cel(g, P('M82 26L84 2L60 14Z'), F, 4); fill(g, 'M22 20L21 9L32 15Z', '#ff90a0'); fill(g, 'M78 20L79 9L68 15Z', '#ff90a0');
    cel(g, P('M12 38C12 12 88 12 88 38C88 58 72 64 50 64C28 64 12 58 12 38Z'), F, 5); line(g, 'M13 36L25 38M14 45L25 44M87 36L75 38M86 45L75 44', '#803008', 3.4);
    cel(g, P('M50 44Q38 40 30 48Q30 58 50 59Q70 58 70 48Q62 40 50 44Z'), IVORY, 2, F[2], 1.6); if (m.hurt) dot(g, 50, 54, 5, 5, '#701028'); else teeth(g, m.mad ? 'M24 46Q50 56 76 46Q72 64 50 64Q28 64 24 46Z' : 'M28 49Q50 57 72 49Q68 60 50 61Q32 60 28 49Z', 'M32 48L36 57L40 48ZM60 48L64 57L68 48ZM40 48H60V54H40Z'); fill(g, 'M45 42H55L50 48Z', '#e05070'); line(g, 'M28 48L6 44M28 52L7 55M72 48L94 44M72 52L93 55', DARK, 1.4);
    eye(g, 34, 34, 8.6, 8, m, { white: '#d8ff90', iris: '#208830', lid: F[1], brow: 0.7 }); eye(g, 66, 34, 8.6, 8, m, { white: '#d8ff90', iris: '#208830', lid: F[1], brow: -0.7 });
    cel(g, P('M26 20C20 -6 80 -6 74 20Q50 8 26 20Z'), ['#ff98c8', '#d02878', '#701048'], 4); line(g, 'M30 14Q44 -4 62 0M42 12Q58 2 71 11', '#701048', 1.8); cel(g, P('M50 0Q42 -14 58 -12Q62 -4 53 3Z'), ['#80f0e0', '#18a098', '#085058'], 2, DARK, 2); cel(g, E(50, 9, 5.4, 5.4), ['#ffffff', '#60e0f8', '#1870c0'], 2);
  },
  bruja(g, m) { // cuervo de un solo ojo, con paraguas
    const F = ['#9080d8', '#483880', '#1c1440'], H = ['#706088', '#302048', '#140c20'];
    both(g, m.mad ? 'M88 92L94 24' : 'M86 104L90 44', '#b87838', 3); cel(g, P(m.mad ? 'M66 34Q76 8 96 4Q112 10 116 36Q104 28 96 32Q88 26 80 34Q74 28 66 34Z' : 'M82 46L90 34L99 46L93 92L87 92Z'), ['#ffb090', '#d84828', '#782010'], 4);
    cel(g, P('M14 104Q10 62 50 60Q90 62 86 104Z'), F, 6); for (const [x, y] of [[34, 88], [50, 92], [66, 88], [42, 99], [58, 99]]) line(g, `M${x - 5} ${y - 4}Q${x} ${y + 3} ${x + 5} ${y - 4}`, F[2], 2);
    cel(g, P(m.mad ? 'M20 72Q-6 56 2 36L10 44L14 36L22 48L28 44L32 64Z' : 'M18 68Q2 78 8 100L16 94L22 102L30 92Z'), F, 4);
    cel(g, P('M18 46C16 18 84 18 82 46C84 66 70 74 50 74C30 74 16 66 18 46Z'), F, 5); line(g, 'M19 58L10 64M22 64L15 71M81 58L90 64M78 64L85 71', F[1], 5);
    cel(g, E(50, 43, 19, 18), ['#ffffff', '#ffffff', '#b8b8e0'], 3); if (m.blink) { cel(g, E(50, 43, 19, 18), ['#a898e8', '#6858b0', '#382870'], 3); line(g, 'M32 46Q50 58 68 46', DARK, 2.6); } else { const z = m.hurt ? 5 : 10; dot(g, 47, 45, z, z, '#e0a010'); dot(g, 47, 45, z * 0.55, z * 0.6, DARK); dot(g, 43, 40, 3, 3, '#ffffff'); if (!m.hurt) { g.save(); g.clip(E(50, 43, 19.4, 18.4)); fill(g, m.mad ? 'M28 20H72V32L50 38L28 32Z' : 'M28 20H72V34Q50 28 28 34Z', '#6858b0'); line(g, m.mad ? 'M28 32L50 38L72 32' : 'M28 34Q50 28 72 34', DARK, 2.4); g.restore(); } }
    if (m.mad || m.hurt) { cel(g, P('M38 62Q50 58 60 62L44 98Q38 82 38 62Z'), GOLD, 3); fill(g, 'M42 70Q50 66 56 70L46 90Q42 80 42 70Z', '#701028'); } else { cel(g, P('M36 62Q50 54 63 62Q58 80 36 94Q42 78 36 62Z'), GOLD, 4); line(g, 'M41 72Q50 74 57 70', '#905000', 2); }
    cel(g, P('M28 24Q36 6 46 -2Q62 -14 80 0Q68 -2 66 6Q68 16 72 24Z'), H, 5); fill(g, 'M31 19Q50 12 70 17L72 24Q50 16 28 24Z', '#38b860'); cel(g, P('M44 13H56V22H44Z'), GOLD, 1.5, DARK, 1.6); cel(g, P('M4 32Q22 20 50 20Q78 20 96 32Q76 34 50 29Q24 34 4 32Z'), H, 3);
  },
  polilla(g, m) { // polilla de alas de papel escrito y collar de plumón
    const W = ['#fff8e0', '#e8d0a0', '#a88058'], F = ['#e0c8f0', '#9878b8', '#503868'], up = m.mad ? -6 : 0;
    for (const s of [1, -1]) { g.save(); if (s < 0) { g.translate(100, 0); g.scale(-1, 1); } cel(g, P('M44 66Q14 62 12 82Q14 102 32 100Q44 96 48 80Z'), ['#e0c0e8', '#a878b8', '#583878'], 4); cel(g, P(`M46 62Q28 ${18 + up} -2 ${22 + up}Q0 34 6 40Q0 48 4 58Q14 80 46 72Z`), W, 5); line(g, `M8 ${32 + up}L30 ${44 + up}M8 48L30 56M12 60L32 64`, '#b09068', 2); cel(g, E(17, 48 + up, 7.6, 8.6), ['#ffa0a0', '#d03860', '#701030'], 2, '#583018', 2); dot(g, 17, 48 + up, 3.4, 4.4, '#201020'); dot(g, 15.6, 46 + up, 1.4, 1.6, '#ffffff'); g.restore(); }
    cel(g, P('M36 66Q34 98 50 106Q66 98 64 66Z'), F, 4); line(g, 'M37 80Q50 86 63 80M38 89Q50 95 62 89', F[2], 2.4);
    for (const s of ['M42 22Q34 2 18 0', 'M58 22Q66 2 82 0']) { line(g, s, DARK, 7); line(g, s, '#f0c860', 3.6); } line(g, 'M38 12L28 16M32 6L23 11M26 3L17 7M62 12L72 16M68 6L77 11M74 3L83 7', '#f0c860', 2.2);
    cel(g, P('M20 64Q18 54 28 56Q30 48 40 53Q50 46 60 53Q70 48 72 56Q82 54 80 64Q84 74 72 74Q66 82 58 77Q50 84 42 77Q34 82 28 74Q16 74 20 64Z'), WHITE, 3.4);
    cel(g, P('M24 40C22 14 78 14 76 40C76 56 66 62 50 62C34 62 24 56 24 40Z'), F, 5); if (m.hurt) dot(g, 50, 55, 5, 4.4, '#501030'); else { line(g, m.mad ? 'M40 52Q50 64 60 52Z' : 'M43 53Q50 59 57 53', DARK, 2.6); if (m.mad) { fill(g, 'M42 53Q50 62 58 53Z', '#701028'); fill(g, 'M45 53L47 57L49 53ZM51 53L53 57L55 53Z', '#ffffff'); } }
    for (const [x, b] of [[37, 1], [63, -1]]) { eye(g, x, 39, 9.4, 10, m, { white: '#fff8d0', iris: '#a02870', lid: F[1], brow: b * 0.8 }); g.lineWidth = 5; g.strokeStyle = DARK; g.stroke(E(x, 39, 11.6, 11.6)); g.lineWidth = 2.4; g.strokeStyle = '#60e0d0'; g.stroke(E(x, 39, 11.6, 11.6)); } dot(g, 27, 53, 3.4, 2, '#f088a8'); dot(g, 73, 53, 3.4, 2, '#f088a8');
    g.save(); g.translate(50, 86 + up); g.rotate(-0.1); cel(g, P('M-15 -8H6Q4 -3 9 -1Q6 3 13 5L12 14H-15Z'), IVORY, 2); line(g, 'M-11 -3H1M-11 2H3M-11 7H7', '#a88860', 1.6); g.restore(); for (const x of [34, 62]) cel(g, E(x, 90 + up, 4.6, 4.6), F, 1.5, DARK, 2);
  },
};

const store = new Map();
const keep = (key, f) => { if (!store.has(key)) store.set(key, f()); return store.get(key); };
/** h: alto en píxeles. Los originales miden 102×96 (Nilo) y 116×116 con margen (villanos). */
export const nilo = (h, mood, blink, outfit) => keep(`n${h}${mood}${blink}${outfit}`, () => bake((h * 102) / 96, h, (g) => { g.scale(h / 96, h / 96); g.translate(1, 5); drawNilo(g, mood, blink, outfit); }));
/** mood: calma, alegre (atacando), susto (le has dado) */
export const villain = (h, id, mood, blink) => keep(`r${h}${id}${mood}${blink}`, () => bake(h, h, (g) => { g.scale(h / 116, h / 116); g.translate(8, 15); VILLAIN[id](g, { blink: blink && mood === 'calma', mad: mood === 'alegre', hurt: mood === 'susto' }); }));

export const cloud = (w, c) => keep('c' + w + c, () => bake(w, w * 0.42, (g) => { const h = w * 0.42, p = new Path2D(); for (const [x, y, r] of [[0.2, 0.68, 0.3], [0.42, 0.42, 0.4], [0.66, 0.5, 0.36], [0.83, 0.72, 0.26]]) p.addPath(E(x * w, y * h, r * h * 1.05)); p.rect(w * 0.18, h * 0.7, w * 0.66, h * 0.28); g.fillStyle = mix(c, '#7890b8', 0.4); g.fill(p); g.translate(-1.2, -2.2); g.fillStyle = c; g.fill(p); }));

// ------------------------------------------------------------ paisajes: 100×70, apoyados en la base
const PINE = ['#90d868', '#288048', '#104030'], pine = (g, x, y, k) => { both(g, `M${x} ${y}V${y - 8 * k}`, '#885028', 3 * k); for (const [a, w] of [[6, 15], [17, 12], [28, 8]]) cel(g, P(`M${x - w * k} ${y - a * k}L${x} ${y - (a + 18) * k}L${x + w * k} ${y - a * k}Z`), PINE, 3, '#082820', 2); };
const LAND = {
  bosque(g) { cel(g, P('M0 72Q14 48 46 50Q84 48 100 72Z'), ['#b8e870', '#58a048', '#285838'], 5); pine(g, 14, 62, 1); pine(g, 90, 64, 0.9); cel(g, P('M42 58V40H72V58Z'), ['#fff0c8', '#e8b878', '#a06838'], 3); cel(g, P('M36 42L57 22L78 42Z'), ['#ffa080', '#d04038', '#781828'], 3); cel(g, P('M64 28V18H70V34Z'), WHITE, 2, DARK, 2); g.fillStyle = '#582818'; g.fillRect(46, 47, 9, 11); g.fillStyle = '#ffe860'; g.fillRect(60, 46, 7, 6); pine(g, 30, 68, 0.75); },
  isla(g) { cel(g, P('M0 72Q14 50 48 50Q86 50 100 72Z'), ['#fff0b0', '#f0c878', '#b88040'], 5); line(g, 'M34 54Q40 36 32 18', '#402008', 6); line(g, 'M34 54Q40 36 32 18', '#a86830', 3.4); for (const s of ['M32 18Q18 6 6 18Q18 14 32 20Z', 'M32 18Q22 24 14 34Q14 20 30 17Z', 'M32 18Q44 4 58 14Q46 14 34 20Z', 'M32 18Q46 20 50 32Q40 22 31 20Z']) cel(g, P(s), ['#a0f060', '#30a048', '#105838'], 2, '#083820', 1.8); line(g, 'M56 62L68 70M68 62L56 70', '#d02030', 4); cel(g, P('M74 58Q74 48 84 48Q94 48 94 58V68H74Z'), ['#d89858', '#885028', '#482810'], 3); line(g, 'M74 58H94M84 56V62', '#ffd038', 2.6); },
  setas(g) { cel(g, P('M0 72Q20 54 50 56Q82 54 100 72Z'), ['#b8f090', '#58b058', '#286048'], 5); for (const [x, y, k, c] of [[24, 60, 1, ['#ff98b0', '#e02860', '#781038']], [58, 62, 1.35, ['#ffe878', '#f09818', '#904808']], [86, 66, 0.7, ['#a0d8ff', '#4078e0', '#183078']]]) { cel(g, P(`M${x - 6 * k} ${y}L${x - 4 * k} ${y - 24 * k}H${x + 4 * k}L${x + 6 * k} ${y}Z`), IVORY, 3); cel(g, P(`M${x - 17 * k} ${y - 20 * k}C${x - 16 * k} ${y - 46 * k} ${x + 16 * k} ${y - 46 * k} ${x + 17 * k} ${y - 20 * k}Q${x} ${y - 14 * k} ${x - 17 * k} ${y - 20 * k}Z`), c, 4); for (const [a, b] of [[-8, -28], [2, -34], [10, -26]]) dot(g, x + a * k, y + b * k, 2.6 * k, 2.2 * k, '#ffffff'); } },
  coral(g) { cel(g, P('M2 56Q10 34 46 34Q84 34 98 56Q84 76 46 76Q10 76 2 56Z'), ['#e0a868', '#a05c30', '#502818'], 7); cel(g, P('M36 36L40 20H62L66 36Z'), ['#e0a868', '#a05c30', '#502818'], 4); both(g, 'M52 20V8H62', '#d0a030', 3); for (const x of [26, 46, 66]) { cel(g, E(x, 53, 7, 7), ['#ffffa0', '#ffd848', '#c08010'], 2, '#402010', 3); } line(g, 'M8 64Q46 72 92 62', '#ffd038', 2); cel(g, P('M8 44L-2 36V70L8 64Z'), ['#e0a868', '#a05c30', '#502818'], 2); },
  hielo(g) { cel(g, P('M0 72L10 44L22 52L30 30L40 46L46 12L52 0L58 12L64 46L74 26L84 52L92 46L100 72Z'), ['#ffffff', '#c0e8f8', '#68a8d8'], 8, '#205080'); line(g, 'M50 8L48 44M34 38L32 54M76 34L74 54', '#ffffff', 2); g.fillStyle = '#285898'; for (const [x, y] of [[50, 24], [54, 36], [46, 50]]) g.fillRect(x, y, 4, 7); fill(g, 'M44 72V62Q51 54 58 62V72Z', '#285898'); },
  arcos(g) { const D = ['#ffe890', '#e09828', '#884810'], W = ['#fff0d8', '#e8a870', '#985038']; cel(g, P('M0 72V50H100V72Z'), W, 4); for (const [x, y, k] of [[20, 50, 0.9], [80, 50, 0.9], [50, 42, 1.4]]) { cel(g, P(`M${x - 13 * k} ${y + 12}V${y}H${x + 13 * k}V${y + 12}Z`), W, 3); cel(g, P(`M${x} ${y - 26 * k}Q${x + 2 * k} ${y - 18 * k} ${x + 11 * k} ${y - 13 * k}Q${x + 17 * k} ${y - 4 * k} ${x + 11 * k} ${y}H${x - 11 * k}Q${x - 17 * k} ${y - 4 * k} ${x - 11 * k} ${y - 13 * k}Q${x - 2 * k} ${y - 18 * k} ${x} ${y - 26 * k}Z`), D, 4); } for (const x of [12, 32, 50, 68, 88]) fill(g, `M${x - 5} 72V62Q${x - 5} 57 ${x} 54Q${x + 5} 57 ${x + 5} 62V72Z`, '#582848'); },
  esmeralda(g) { const G = ['#d0ffc0', '#30b868', '#106040']; cel(g, P('M0 72Q30 58 100 64V72Z'), ['#fff080', '#e8b828', '#a07010'], 3); for (const [x, w, h] of [[22, 8, 34], [80, 8, 38], [36, 9, 48], [66, 9, 50], [51, 11, 64]]) { cel(g, P(`M${x - w} 68V${70 - h + 14}L${x} ${70 - h - 2}L${x + w} ${70 - h + 14}V68Z`), G, 4, '#083828'); line(g, `M${x - w / 3} ${76 - h + 12}V60`, '#f0fff0', 2); } fill(g, 'M45 70V60Q51 52 57 60V70Z', '#f8e060'); line(g, 'M51 70Q50 74 40 76', '#ffe860', 5); },
  libros(g) { const bk = (x, y, w, h, c) => { cel(g, P(`M${x} ${y}H${x + w}V${y + h}H${x}Z`), c, 3); fill(g, `M${x + w - 5} ${y + 2.4}H${x + w}V${y + h - 2.4}H${x + w - 5}Z`, '#fff0d0'); line(g, `M${x + 7} ${y + 2}V${y + h - 2}`, '#ffd038', 2); }; bk(4, 58, 56, 13, ['#f89080', '#b83040', '#601028']); bk(12, 46, 46, 12, ['#90b8f8', '#3858b0', '#182858']); bk(6, 35, 48, 11, ['#a8e088', '#408848', '#184028']); bk(58, 56, 40, 15, ['#d8a0f0', '#8048a0', '#402058']); bk(62, 44, 34, 12, ['#ffd880', '#c88020', '#704008']); cel(g, P('M72 44V22H82V44Z'), IVORY, 3); cel(g, P('M77 20Q86 12 77 0Q68 12 77 20Z'), ['#ffffc0', '#ffb828', '#e05010'], 2, '#582010', 2); },
};
export const land = (kind) => keep('l' + kind, () => bake(104, 74, (g) => { g.translate(2, 2); LAND[kind](g); }));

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

// ------------------------------------------------------------ biblioteca
/** Tapa de un libro con su emblema. */
export const cover = (id, w, h) => keep(`t${id}${w}x${h}`, () => {
  const W = WORLDS[id], [c, g] = canvas(w + 3, h + 3), big = w > 60, k = big ? 3 : 1, m = big ? 5 : 3;
  g.fillStyle = DARK; g.fillRect(0, 0, w + 3, h + 3); g.fillStyle = '#f8e8c0'; g.fillRect(3, 3, w - 1, h - 1); g.fillStyle = '#c0a070'; for (let y = 4; y < h + 2; y += 2) g.fillRect(w, y, 2, 1); for (let x = 4; x < w; x += 2) g.fillRect(x, h, 1, 2);
  g.fillStyle = DARK; g.fillRect(0, 0, w, h); dither(g, 1, 1, w - 2, h - 2, [mix(W.cover[0], '#ffffff', 0.25), W.cover[0], W.cover[1]], 6);
  g.fillStyle = mix(W.cover[1], '#000000', 0.25); g.fillRect(1, 1, m + 1, h - 2); g.fillStyle = mix(W.cover[0], '#ffffff', 0.4); g.fillRect(m + 2, 1, 1, h - 2);
  const x0 = m + 4, x1 = w - 3, y0 = 3, y1 = h - 4; g.fillStyle = '#ffd850'; g.fillRect(x0, y0, x1 - x0, 1); g.fillRect(x0, y1, x1 - x0, 1); g.fillRect(x0, y0, 1, y1 - y0); g.fillRect(x1 - 1, y0, 1, y1 - y0 + 1); for (const [a, b] of [[x0, y0], [x1 - 3, y0], [x0, y1 - 2], [x1 - 3, y1 - 2]]) g.fillRect(a, b, 3, 3);
  const cx = (x0 + x1) >> 1, cy = Math.round(h * 0.42), R = 11 * k; g.drawImage(bake(R * 2 + 2, R * 2 + 2, (q) => { q.fillStyle = '#ffd850'; q.fill(E(R + 1, R + 1, R, R)); q.fillStyle = mix(W.sky[1], '#ffffff', 0.2); q.fill(E(R + 1, R + 1, R - 1.4, R - 1.4)); }), cx - R - 1, cy - R - 1);
  g.drawImage(loose(KINDS[W.icon], id), cx - 9 * k, cy - 9 * k, 18 * k, 18 * k);
  return c;
});
/** Sala de lectura hundida: arcos, estanterías y luz de agua. */
export const hall = (w, h) => keep(`h${w}x${h}`, () => {
  const [c, g] = canvas(w, h); dither(g, 0, 0, w, h, ['#306888', '#1c4068', '#101c40'], 8);
  for (const cx of [32, 96, 160]) { g.drawImage(bake(58, h, (q) => { const y = Math.min(40, h * 0.24); cel(q, P(`M3 ${h + 4}V${y + 26}Q3 ${y} 29 ${y - 8}Q55 ${y} 55 ${y + 26}V${h + 4}Z`), ['#e0b078', '#885030', '#482418'], 4, '#180c18'); fill(q, `M8 ${h + 4}V${y + 27}Q8 ${y + 5} 29 ${y - 2}Q50 ${y + 5} 50 ${y + 27}V${h + 4}Z`, cx === 96 ? '#50b8c8' : '#381c20'); }), cx - 29, 0); }
  // libros en las dos estanterías; en el centro, una ventana al mar
  let s = 7; const r = (n) => (s = (s * 16807) % 2147483647) % n, col = ['#c84048', '#4878b8', '#58a058', '#c89030', '#8850a0', '#d8c8a0'];
  for (const cx of [32, 160]) for (let y = Math.min(40, Math.round(h * 0.24)) + 30; y < h + 20; y += 24) { g.fillStyle = '#a86838'; g.fillRect(cx - 20, y, 41, 2); g.fillStyle = '#482418'; g.fillRect(cx - 20, y + 2, 41, 1); for (let x = cx - 20; x < cx + 17;) { const a = 3 + r(3), b = 11 + r(8), k = col[r(6)]; g.fillStyle = k; g.fillRect(x, y - b, a, b); g.fillStyle = mix(k, '#101020', 0.45); g.fillRect(x + a - 1, y - b, 1, b); g.fillStyle = '#ffe890'; g.fillRect(x, y - b + 2, a - 1, 1); x += a + (r(6) ? 0 : 3); } }
  g.fillStyle = '#a8f0e8'; for (let y = 24; y < h; y++) for (let x = 78; x < 116; x++) if ((x + (y >> 1)) % 17 < 5 && (x + y) % 2) g.fillRect(x, y, 1, 1);
  return c;
});
/** Página de papel. */
export function paper(g, x, y, w, h) { g.fillStyle = DARK; g.fillRect(x, y, w, h); dither(g, x + 1, y + 1, w - 2, h - 2, ['#fff8e0', '#f8e8c0', '#e8d0a0'], 5); g.fillStyle = '#c8a878'; g.fillRect(x + 3, y + 3, w - 6, 1); g.fillRect(x + 3, y + h - 4, w - 6, 1); g.fillRect(x + 3, y + 3, 1, h - 6); g.fillRect(x + w - 4, y + 3, 1, h - 6); }
/** Tres estrellas; n encendidas. */
export function stars(g, x, y, n) { for (let i = 0; i < 3; i++) { const on = i < n; g.drawImage(keep('s' + on, () => bake(11, 11, (q) => { q.translate(5.5, 5.9); const p = new Path2D(); for (let j = 0; j < 10; j++) { const a = (j * Math.PI) / 5 - Math.PI / 2, d = j % 2 ? 2.1 : 4.6; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } q.fillStyle = on ? '#ffd020' : '#887868'; q.fill(p); }, DARK)), x + i * 10, y); } }
export const lock = () => keep('k', () => bake(13, 14, (g) => { g.lineWidth = 2; g.strokeStyle = '#e0e8f0'; g.stroke(P('M4 7V4.5Q4 2 6.5 2Q9 2 9 4.5V7')); fill(g, 'M2 6H11V12.4H2Z', '#ffc828'); fill(g, 'M6 8H7.4V11H6Z', DARK); }, DARK));
