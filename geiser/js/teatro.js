// El teatrillo: un libro abierto del que se levanta la escena del cuento, recortada en papel.
// Si la partida va bien amanece, brotan flores y van llegando los amigos hasta el final feliz. Si va mal, se oscurece,
// asoman las sombras y se acerca el villano. Todo se decide con tres números: capítulo, avance (0-1) y peligro (0-1).
import { Lienzo } from './gl.js';
import { canvas, bake, dither, mix, hex, loose, fotograma } from './pixel.js';
import { P, E, ink, line, fill } from './trazo.js';
import { CAST } from './reparto.js';
import { ACTOS } from './muneco.js';
import { DECOR, CAJA } from './decorado.js';
import { CUENTOS, amigos } from './cuentos.js';
import { WORLDS, BOOKS, KINDS } from './worlds.js';
import { Compania, hayCompania } from './compania.js';

const D = 300, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), soft = (k) => k * k * (3 - 2 * k), near = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
const suelo = (x) => -7 * Math.sin(Math.PI * Math.min(1, Math.abs(x) / 122) ** 0.55);   // las páginas se comban hacia el lomo
const PAPEL = '#fff4d8';

// ------------------------------------------------------------ dibujos
const AX = 28, AY = 50, AW = 156, AH = 154, AK = 1.25, POSA = { calma: 0, alegre: 0.44, acecha: 0.1, rie: 0.25 };   // la caja donde actúa un personaje: 100×100 y aire alrededor
const ANCHOS = { pulpo: 0.9, nautilus: 0.9, delfin: 1.05, ciervo: 1.1, reno: 1.1, caballo: 1.1, oruga: 1.1, polilla: 1.1, genio: 1.1, sultan: 1.1, bruja: 1.1, leon: 1.1 }, escala = (q) => ANCHOS[q] || AK;   // los más anchos se dibujan algo más pequeños para que quepan todos
const dibuja = (id, acto, k, esc = AK) => fotograma(Math.ceil(AW * esc), Math.ceil(AH * esc), (g) => { g.scale(esc, esc); g.translate(AX, AY); CAST[id](g, acto, k); });
/** Un personaje quieto en una pose, recortado: [lienzo, x, y]. Los pies caen en (50 + AX, 96 + AY)·esc. */
export const figura = (id, acto, esc = AK, k = POSA[acto] ?? 0) => dibuja(id, acto, k, esc)[0];
// los fotogramas que necesita cada papel, por orden de prisa
const PAPELES = { heroe: { calma: 14, anda: 8, alegre: 12, senala: 10, susto: 6, pena: 8 }, amigo: { calma: 10, anda: 8, saluda: 8, alegre: 9, susto: 4 }, final: { alegre: 10, calma: 10, anda: 8 }, villano: { acecha: 12, anda: 8, rie: 8, ataca: 10, huye: 6 }, busto: { calma: 10, alegre: 10 } };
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
const DUELO = { heroe: [-14, 28, 64], amigos: [[-46, 10, 58], [8, -14, 56], [-62, -20, 58], [30, -34, 56]], final: [26, 30, 62], villano: [58, -6, 60], cerca: [38, 22, 64] };
const SITIO = { heroe: [-24, 26, 68], amigos: [[-60, 8, 60], [12, -12, 60], [-82, -20, 60], [40, -28, 60]], final: [22, 28, 64], villano: [66, -8, 62], cerca: [38, 20, 68] };
const FLOR = [[-46, 40], [-8, 44], [28, 42], [-74, 34], [54, 34], [-14, 12], [-44, -4], [24, 8], [78, 22], [-94, 14], [60, -14], [-6, -26], [-36, -30], [30, -38], [88, 38], [-100, 40]], MAL = [[-74, -34, 78], [2, -46, 74], [66, -36, 82]];

export class Teatro {
  constructor() { this.L = new Lienzo(2048, 2048); this.t = 0; this.E = {}; this.id = null; this.p = {}; this.luz = 0; this.motas = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * 230 - 115, y: Math.random(), z: Math.random() * 130 - 70, s: 0.5 + Math.random(), i })); this.fiesta = []; this.rayo = 0; this.chorro = []; this.chispas = []; }

  // ---- preparación: los dibujos se hornean poco a poco para no dar tirones
  /** Va preparando un libro. Los dos últimos se quedan en memoria. */
  prepara(id) {
    if (this.cola?.id === id || this.L.sheets.get(id)?.listo) return; const L = this.L, s = L.sheet(id), T = CUENTOS[id], add = (k, f) => cola.push(() => s.at[k] || L.add(s, k, f())), cola = []; s.at ??= {}; cola.id = id; cola.s = s;
    for (const k of L.sheets.keys()) if (k !== id && k !== this.id && k !== 'biblioteca') L.drop(k);
    if (T) {
      const W = DECOR[id]; add('cielo', () => cielo(id)); add('p0', () => pagina(W.suelo, 0)); add('p1', () => pagina(W.suelo, 1)); add('fondo', () => pieza(id, 'fondo')); add('izq', () => pieza(id, 'izq')); add('der', () => pieza(id, 'der')); add('mal', () => pieza(id, 'mal')); add('pie', () => pieza(id, 'pie'));
      for (let i = 0; i < 3; i++) add('flor' + i, () => pieza(id, 'flor', i)); add('nube0', () => nube(0)); add('nube1', () => nube(1)); add('halo', halo); this.menudo(add, id);
      KINDS.forEach((c, i) => WORLDS[id].mix[i] && add('k' + c, () => loose(c, id))); add('sol', sol); add('luna', luna); this.elenco(s, cola, [[T.heroe, 'heroe'], [T.villano, 'villano'], ...T.amigos.map((q) => [q, 'amigo']), [T.final, 'final']]);
    } else {
      add('cielo', () => cielo(id)); add('p0', () => pagina(null, 0)); add('p1', () => pagina(null, 1)); add('luna', luna); add('halo', halo); this.menudo(add, id); for (const b of BOOKS) add('i' + b, () => loose(KINDS[WORLDS[b].icon], b)); this.elenco(s, cola, BOOKS.map((b) => [CUENTOS[b].heroe, 'busto']));
    }
    cola.push(() => { s.listo = true; }); this.cola = cola;
  }
  /** Todos los fotogramas del elenco: primero uno de cada, luego lo que antes haga falta. */
  elenco(s, cola, l) {
    s.n ??= {}; s.de ??= {}; const pide = (q, a, n, i) => cola.push(() => { const k = `${q}|${a}|${i}`; if (s.at[k] || s.lleno) return; const [im, x, y] = dibuja(q, a, i / n, escala(q)); try { this.L.add(s, k, im); s.de[k] = [x, y]; } catch { s.lleno = true; } });
    for (const [q, p] of l) for (const [a, n] of Object.entries(PAPELES[p])) s.n[q + a] = n;
    for (const [q, p] of l) { const a = Object.keys(PAPELES[p])[0]; pide(q, a, PAPELES[p][a], 0); } for (let v = 0; v < 6; v++) for (const [q, p] of l) { const [a, n] = Object.entries(PAPELES[p])[v] || []; for (let i = 0; i < n; i++) pide(q, a, n, i); }
  }
  /** El fotograma de ese momento, o el más parecido de los que ya están dibujados. */
  cuadro(q, acto, k) {
    const S = this.S, n = S.n?.[q + acto] || 1, i = Math.floor(((k % 1) + 1) % 1 * n); for (let d = 0; d < n; d++) for (const j of [i - d, i + d]) { const c = `${q}|${acto}|${j}`; if (S.at[c]) return [S.at[c], ...S.de[c]]; } return acto === 'calma' || acto === 'acecha' ? null : this.cuadro(q, S.n?.[q + 'acecha'] ? 'acecha' : 'calma', 0);
  }
  menudo(add) { for (const [k, v] of Object.entries(MOTA)) add('m' + k, () => punto(v)); add('piel', () => piel('#7c3828', '#481c18')); add('mesa', mesa); }
  hornea(ms) { const c = this.cola; if (!c) return; const t = performance.now(); do c.shift()(); while (c.length && performance.now() - t < ms); if (!c.length) this.cola = null; }
  /** Pone un cuento en escena. */
  set(id) { if (this.id === id) return; this.id = id; this.cine = hayCompania(id) ? new Compania() : null; if (!this.cine) this.prepara(id); this.p = {}; this.E = {}; this.luz = 0; this.fiesta = []; this.chorro = []; this.hechos = 0; this.nuevo = 0; }

  // ---- lo que pasa
  /** o: { ch: 0-2 o null, k: avance, peligro, fin: 'gana' | 'pierde' | null, duelo, menu, humor, villano } */
  update(dt, o) {
    if (this.cine) { this.cine.update(dt, o); if (!this.cine.mal) return; this.cine = null; this.prepara(this.id); }   // sin cine, sale el teatro de papel
    this.t += dt; this.o = o; this.hornea(this.L.sheets.get(this.id)?.at.p1 ? 5 : 14); const T = CUENTOS[this.id], win = o.fin === 'gana', lose = o.fin === 'pierde', danger = lose ? 1 : win ? 0 : o.peligro || 0, k = win ? 1 : o.k || 0; this.nuevo = Math.max(0, this.nuevo - dt);
    const mal = clamp((danger - 0.3) / 0.36), luz = lose ? -1 : mal > 0 ? -mal : win ? 1 : k * 0.75; this.luz = near(this.luz, luz, dt, luz < this.luz ? 2.2 : 1.4); this.mal = mal;
    if (!T) { this.surge(dt); BOOKS.forEach((b, i) => { this.pop('h' + b, 1, dt, 0.25 + i * 0.09); const k = (i - 3.5) / 3.5, s = this.actor('h' + b, CUENTOS[b].heroe, k * 82, -26 + Math.abs(k) * 44 - (i % 2) * 12, 52, i < 4 ? 1 : -1); this.actua(s, dt, Math.random() < 0.3 ? 'alegre' : 'calma'); }); return; }
    // cuántos amigos han llegado ya
    const n = o.amigos ?? (win ? (o.ch === null ? 4 : Math.min(4, o.ch * 2 + 2)) : Math.min(4, amigos(o.ch ?? null, k)));
    if (n > this.hechos && !o.menu) { this.nuevo = 2.4; if (this.E.heroe) this.E.heroe.una = 'alegre'; } this.hechos = n; this.n = n;
    const fuera = lose ? 4 : mal > 0.85 ? 2 : mal > 0.45 ? 1 : 0;   // con mucho peligro, los últimos en llegar se esconden
    this.pop('fondo', 1, dt, 0.05); this.pop('izq', 1, dt, 0.22); this.pop('der', 1, dt, 0.3); this.pop('pie', 1, dt, 0.4);
    const f = lose ? 0 : Math.round(k * FLOR.length * (1 - mal)); FLOR.forEach((_, i) => this.pop('f' + i, i < f, dt)); MAL.forEach((_, i) => this.pop('m' + i, lose || mal > [0.12, 0.42, 0.72][i], dt, lose ? i * 0.15 : 0));
    this.cerca = near(this.cerca || 0, lose ? 1 : mal * 0.85, dt, 1.6); this.lejos = near(this.lejos || 0, win ? 1 : k * (1 - mal) * 0.7, dt, 1.6);
    this.reparte(dt, o, T, { n: n - fuera, win, lose, mal, fin: !!(o.final || (win && (o.ch === 2 || o.ch === null))) });
    if (win && this.fiesta.length < 90 && Math.random() < dt * 60) this.fiesta.push({ x: Math.random() * 220 - 110, y: -170, z: Math.random() * 90 - 40, v: 24 + Math.random() * 30, c: Math.floor(Math.random() * 5), a: Math.random() * 6 }); this.fiesta = this.fiesta.filter((q) => (q.y += q.v * dt) < 0);
    this.vuela(dt); this.rayo = Math.max(0, this.rayo - dt * 4); if (mal > 0.7 && !still && Math.random() < dt * 0.35) this.rayo = 1;
  }
  // ---- los actores
  actor(k, q, x, z, n, mira) { return (this.E[k] ??= { q, x, z, n, tx: x, tz: z, tn: n, mira, dir: mira, d: mira, acto: 'calma', t: Math.random() * 1.5, i: Object.keys(this.E).length }); }
  /** Reparte sitios e intenciones: quién entra, quién huye y qué cara pone cada uno. */
  reparte(dt, o, T, { n, win, lose, mal, fin }) {
    const Q = o.duelo ? DUELO : SITIO, c = o.duelo ? 27 : 0, izq = c - 122, der = c + 126, plano = o.menu || still, azar = Math.random(), m = this.luz, fiesta = win || (o.magia || 0) > 0.5;
    const va = (k, q, [x, z, s], mira, dentro, lado, wait) => { // la primera vez entra andando; en los menús, se levanta de la página
      const nuevo = !this.E[k], A = this.actor(k, q, plano && dentro ? x : lado, z, s, mira); if (nuevo) { A.plano = plano && dentro; A.wait = wait; } if (A.plano) this.pop(k, 1, dt, wait); if ((A.wait -= dt) > 0) { A.x = plano && dentro ? x : lado; } else { A.tx = dentro ? x : lado; A.tz = z; A.tn = s; } if (still) { A.x = A.tx; A.z = z; } A.mira = mira; const antes = A.dentro; A.dentro = dentro; if (dentro && !antes && !nuevo) A.llega = true; if (nuevo && !A.plano) A.llega = true; return A;
    };
    const cerca = this.cerca || 0, lejos = this.lejos || 0, H = va('heroe', T.heroe, [Q.heroe[0] - Math.round(cerca * 3) * 4, Q.heroe[1], Q.heroe[2]], 1, true, izq, 0.4); H.llega = false; H.prisa = 1;
    this.actua(H, dt, lose ? 'pena' : fiesta ? (azar < 0.8 ? 'alegre' : 'senala') : mal > 0.5 ? 'susto' : o.humor || (azar < 0.1 + Math.max(0, m) * 0.28 ? 'alegre' : azar > 0.93 ? 'senala' : 'calma'), lose || mal > 0.5);
    T.amigos.forEach((q, i) => { const s = Q.amigos[i], A = va('a' + i, q, s, s[0] > 20 ? -1 : 1, i < n, s[0] > 20 && !o.duelo ? der : izq, 0.5 + i * 0.12); A.prisa = A.dentro ? 1.15 : 2; this.actua(A, dt, fiesta ? (azar < 0.7 ? 'alegre' : 'saluda') : mal > 0.4 ? 'susto' : o.humor || (azar < 0.08 + Math.max(0, m) * 0.3 ? 'alegre' : azar > 0.9 ? 'saluda' : 'calma'), !fiesta && mal > 0.4); });
    if (fin || this.E.final) { const A = va('final', T.final, Q.final, -1, fin, der, win ? 0.9 : 0.7); A.prisa = 1.3; A.llega = false; this.actua(A, dt, azar < 0.6 ? 'alegre' : 'calma'); }
    const k = Math.round(soft(clamp(cerca)) * 6) / 6, l = Math.round(lejos * 3) / 3, [a, b] = [Q.villano, Q.cerca], huye = win && this.E.villano && (this.E.villano.panico = (this.E.villano.panico || 0) + dt) > 1.1; if (!win && this.E.villano) this.E.villano.panico = 0;
    const V = va('villano', T.villano, [a[0] + (b[0] - a[0]) * k + l * 14, a[1] + (b[1] - a[1]) * k - l * 22, a[2] + (b[2] - a[2]) * k - l * 10], -1, !huye, der + 14, 0.9); V.llega = false; V.prisa = huye ? 2.4 : lose ? 1.5 : 1; this.actua(V, dt, win || o.villano === 'susto' ? 'huye' : lose ? 'rie' : o.villano === 'alegre' || azar < 0.07 + mal * 0.5 ? 'rie' : 'acecha', win || o.villano === 'susto');
  }
  /** Anda hasta su sitio o actúa. quiere: lo que haría ahora. ya: sin esperar a terminar el gesto. */
  actua(s, dt, quiere, ya = false) {
    const lej = Math.hypot(s.tx - s.x, s.tz - s.z), pon = (a) => { if (s.acto !== a) { s.acto = a; s.t = a === 'alegre' ? -(s.i % 4) * 0.09 : 0; } }; s.t += dt * (s.acto === 'anda' ? s.prisa || 1 : 1); s.d = near(s.d, s.dir, dt, 16);
    if (s.anda ? lej > 0.6 : lej > 3.5) { s.anda = true; pon('anda'); if (Math.abs(s.tx - s.x) > 0.8) s.dir = Math.sign(s.tx - s.x); const v = Math.min(lej, 41 * (s.prisa || 1) * dt * (s.n / 60)), k = v / lej; s.x += (s.tx - s.x) * k; s.z += (s.tz - s.z) * k; s.n += (s.tn - s.n) * k; return; }
    if (s.anda) { s.anda = false; s.dir = s.mira; s.fin = true; if (s.llega) { s.llega = false; s.una = 'saluda'; } } s.dir = s.mira; const A = ACTOS[s.acto], acaba = s.fin || s.t * A.fps >= A.n; if (acaba || s.acto === 'calma' || s.acto === 'acecha' || ya) { if (s.una) { pon(s.una); s.una = null; s.fin = false; s.t = Math.min(0, s.t); s.solo = true; return; } }
    if (s.solo && !acaba) return; if (!acaba && !(ya && s.acto !== quiere)) return; s.solo = s.fin = false; const antes = s.acto; pon(quiere); if (antes === quiere) s.t -= A.n / A.fps;
  }
  /** Lo que pasa en el pozo se nota en escena. */
  /** Lo que acaba de exclamar el personaje, si ha dicho algo; se lee una vez. */
  get frase() { const f = this.cine?.frase || null; if (f) this.cine.frase = null; return f; }
  suceso(q, n = 0) {
    if (this.cine) return this.cine.suceso(q, n);
    const { heroe: H, villano: V } = this.E, t = this.t; if (!H) return; if (q === 'lanza' && n >= 5 && t - (this.ultimo || -9) > 2.6) { H.una = n >= 14 ? 'alegre' : 'senala'; this.ultimo = t; } else if (q === 'magia') for (const A of Object.values(this.E)) { if (A !== V && A.dentro) A.una = 'alegre'; } else if (q === 'aviso' && V) V.una = 'rie'; else if (q === 'trampa' && V) { V.una = 'ataca'; if (H.acto !== 'susto') H.una = 'susto'; }
  }
  /** Una pieza que se levanta o se dobla, con rebote. */
  pop(k, on, dt, wait = 0) { const q = (this.p[k] ??= { k: 0, v: 0, w: wait }); if (on && q.w > 0) { q.w -= dt; return; } const to = on ? 1 : 0; q.v += ((to - q.k) * 120 - q.v * 11) * dt; q.k += q.v * dt; if (still) q.k = to; if (!on) q.k = Math.max(0, q.k); if (Math.abs(q.k - to) < 0.002 && Math.abs(q.v) < 0.02) q.k = to; }
  /** Los dibujos lanzados suben desde el pozo y vuelven a la página. */
  lanza(kinds) { if (this.cine) return this.cine.lanza(kinds); for (const c of kinds) if (this.chorro.length < 34) this.chorro.push({ c, x: Math.random() * 130 - 65, y: 16, z: 58, vx: Math.random() * 40 - 20, vz: -34 - Math.random() * 34, vy: -(112 + Math.random() * 60), a: Math.random() * 6 }); }
  surge(dt) { if (this.chorro.length < 26 && Math.random() < dt * 9) this.chorro.push({ x: (Math.random() - 0.5) * 12, y: -4, z: -50, vx: (Math.random() - 0.5) * 74, vz: Math.random() * 6, vy: -(96 + Math.random() * 62), b: Math.floor(Math.random() * 8), a: Math.random() * 6 }); this.vuela(dt); }
  vuela(dt) { this.chorro = this.chorro.filter((q) => { q.vy += 92 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 4 || q.vy < 0) return true; if (q.c) for (let i = 0; i < 4; i++) this.chispas.push({ x: q.x, y: 0, z: q.z, vx: Math.random() * 50 - 25, vy: -Math.random() * 50 - 10, t: 0.6 }); return false; }); this.chispas = this.chispas.filter((q) => { q.vy += 90 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return (q.t -= dt) > 0; }); }

  // ---- dibujo
  /** Recorte de pie sobre la página. k: 0 doblado, 1 de pie. */
  recorte(r, x, z, w, h, k, o = {}) {
    if (!r || k <= 0.01) return; const a = (1 - k) * 1.5, y0 = suelo(x) - (o.y || 0), sw = (o.sw || 0), c = Math.cos(a), s = Math.sin(a), q = o.r || r, yaw = o.yaw || 0, cy = Math.cos(yaw), sy = Math.sin(yaw), at = (u, v, e) => { const X = u + v * sw, Y = v * c + e * s, Z = -v * s + e * c; return [x + X * cy + Z * sy, y0 - Y, z - X * sy + Z * cy]; };
    const face = (e) => [at(-w / 2, h, e), at(w / 2, h, e), at(w / 2, 0, e), at(-w / 2, 0, e)];
    this.L.quad(...face(-1.6), q, 0.34); this.L.quad(...face(0), q, o.s ?? 1);
    if (o.sombra !== false) this.sombra.push([q, x, z, -w / 2, w / 2, 0, h * c, sw]);
  }
  /** Un actor: el dibujo de este momento, de pie sobre la página. */
  pinta(k) {
    const s = this.E[k], p = s && (s.plano ? Math.min(1.15, this.p[k]?.k || 0) : 1); if (!s || p < 0.02) return; const A = ACTOS[s.acto], f = this.cuadro(s.q, s.acto, still ? 0 : Math.max(0, s.t) * A.fps / A.n); if (!f) return;
    const [r, ox, oy] = f, K = escala(s.q), u = (s.n * this.zoom) / 100, d = Math.abs(s.d) < 0.12 ? 0.12 * Math.sign(s.d || 1) : s.d, x0 = (ox / K - AX - 50) * u * d, x1 = x0 + (r[2] / K) * u * d, v1 = (96 + AY - oy / K) * u, v0 = v1 - (r[3] / K) * u, a = (1 - p) * 1.5, c = Math.cos(a), e = Math.sin(a), y = suelo(s.x), at = (X, v) => [s.x + X, y - v * c, s.z - v * e];
    this.L.quad(at(x0, v1), at(x1, v1), at(x1, v0), at(x0, v0), r, 1, [0, -0.2, 1]); this.sombra.push([r, s.x, s.z, x0, x1, v0 * c, v1 * c, 0]);
  }
  dado(k, x, y, z, w, h = w, s = 1) { const r = this.S.at[k]; if (r) this.L.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], r, s, [0, 0, 1]); }

  /** Dibuja en g (coordenadas de consola, W×H). f: píxeles de 3D por píxel de consola. */
  draw(g, W, H, f) {
    if (this.cine) { this.cine.draw(g, W, H); return; }
    const L = this.L, S = (this.S = L.sheets.get(this.id)), Q = this.o?.duelo ? DUELO : SITIO; if (!S) return; if (!L.ok) { this.plano(g, W, H); return; }
    L.resize(Math.round(W * f), Math.round(H * f)); const aleja = Math.max(1, 140 / H), W0 = W, H0 = H; W *= aleja; H *= aleja; const t = this.t, o = this.o || {}, T = CUENTOS[this.id], tall = clamp((H - 150) / 100); this.zoom = 1 + tall * 0.24; const ty = -(H / 2 - 33 - tall * 14) - (o.baja || 0), sx = (o.duelo ? 27 : 0), cam = still ? 0 : Math.sin(t * 0.42) * 26, p = (k) => this.p[k]?.k || 0; L.look([sx + cam, ty - 66 - tall * 44 + (still ? 0 : Math.sin(t * 0.31) * 7), D], [sx, ty, 0], W, H, D);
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
    const h = (id2, i) => (still ? 0 : Math.sin(t * 1.6 + i * 1.7) * 0.025);
    if (T) {
      // el fondo son dos hojas en ángulo que se abren desde el lomo
      const fo = A.fondo, kf = p('fondo'); if (fo) for (const s of [-1, 1]) { const r = [fo[0] + (s > 0 ? fo[2] / 2 : 0), fo[1], fo[2] / 2, fo[3]], ang = (1 - Math.min(1.05, kf)) * 1.4, v = 0.2, c = Math.cos(ang), y0 = suelo(20) + 1, at = (u, y) => [u, y0 - y * c, -56 + Math.abs(u) * v * -0 + Math.abs(u) * v * 0.9 - 14 - y * Math.sin(ang)]; const a = s > 0 ? 0 : -114, b = s > 0 ? 114 : 0, hh = 118 + tall * 26; L.quad(at(a, hh), at(b, hh), at(b, 0), at(a, 0), r, 0.98, [-s * 0.2, -0.1, 1]); }
      this.recorte(A.izq, -86, -22, 84, 121 + tall * 14, p('izq'), { sw: h(0, 1) * 0.5, yaw: 0.22 }); this.recorte(A.der, 88, -24, 84, 121 + tall * 14, p('der'), { sw: h(0, 2) * 0.5, yaw: -0.22 }); MAL.forEach(([x, z, n], i) => this.recorte(A.mal, x, z, n * 0.76, n, p('m' + i), { sw: h(0, i) * 1.5, s: 0.85 }));
      FLOR.forEach(([x, z], i) => this.recorte(A['flor' + (i % 3)], x, z, 15, 18, p('f' + i), { sw: h(0, i) * 3 }));
      for (const k of ['a3', 'a2', 'a1', 'a0', 'villano', 'final', 'heroe']) this.pinta(k); this.recorte(A.pie, -84, 50, 62, 31, p('pie'), { sw: h(0, 6) }); this.recorte(A.pie, 88, 52, -62, 31, p('pie'), { sw: h(0, 7) });
    } else for (const b of BOOKS) this.pinta('h' + b);
    const V = L.v; L.v = []; for (const [r, x, z, a, b, v0, v1, sw] of this.sombra) { const Y = suelo(x) - 0.8, at = (u, v) => [x + u + v * (0.31 + sw * 0.62), Y, z - 0.5 - v * 0.62]; L.quad(at(a, v1), at(b, v1), at(b, v0), at(a, v0), r, 0.4, [0, -1, 0]); } L.flush(S, { mode: 1 }); L.v = V; L.flush(S, U);
    // aire: luciérnagas, nieve, burbujas; ceniza y lluvia cuando va mal; confeti en el final feliz
    const tipo = T ? DECOR[this.id].motas : 'luz', malo = m < -0.35; for (const q of this.motas) { const sube = !malo && (tipo === 'burbuja' || tipo === 'luz' || tipo === 'letra'), v = malo ? (q.i % 2 ? 1.9 : 0.4) : tipo === 'nieve' ? 0.16 : 0.09, y = (((q.y + t * v * q.s * (sube ? -1 : 1)) % 1) + 1) % 1, k = malo ? (q.i % 2 ? 'lluvia' : 'ceniza') : tipo, n = malo && q.i % 2 ? 1 : 2.6 + q.s; if (tipo === 'luz' && !malo && Math.sin(t * 2 + q.i * 2.4) < -0.2) continue; this.dado('m' + k, q.x + Math.sin(t * q.s + q.i) * 8, -y * (H + 30) + 6, q.z, n, malo && q.i % 2 ? 13 : n); }
    for (const q of this.fiesta) this.dado('mc' + q.c, q.x + Math.sin(t * 3 + q.a) * 6, q.y, q.z, 4 * Math.abs(Math.cos(t * 5 + q.a)) + 0.8, 4);
    for (const q of this.chorro) { this.dado(q.c ? 'k' + q.c : 'i' + BOOKS[q.b], q.x, q.y, q.z, 15); this.dado('mluz', q.x - q.vx * 0.07, q.y - q.vy * 0.07, q.z - 1, 2.5); } for (const q of this.chispas) this.dado('mluz', q.x, q.y, q.z, 2.4); L.flush(S, { mode: 2 });
    if (T ? m > 0.25 : true) { const a = T ? (m - 0.25) * 0.9 : 0.75 + Math.sin(t * 2) * 0.12; this.dado('halo', T ? -58 : 0, T ? techo * (0.42 + clamp((m + 0.25) / 1.25) * 0.5) : -46, T ? -100 : -46, T ? 230 : 190, T ? 190 : 210, a); L.flush(S, { mode: 3 }); }
    if (o.magia > 0.05) { this.dado('halo', sx - 8, -50, 10, 280, 250, o.magia * (0.75 + Math.sin(t * 5) * 0.12)); L.flush(S, { mode: 3 }); for (let i = 0; i < 26 * o.magia; i++) { const z = (t * (0.35 + (i % 5) * 0.09) + i * 0.37) % 1; this.dado('mluz', sx - 90 + ((i * 47) % 180) + Math.sin(t * 2 + i) * 5, 4 - z * 150, 20 - (i % 7) * 12, 3.4 * (1 - z) + 0.6); } L.flush(S, { mode: 2 }); }
    g.drawImage(L.c, 0, 0, W0, H0);
  }
  /** Sin WebGL: las mismas piezas, en plano. */
  plano(g, W, H) {
    const A = this.S.at, im = this.S.im, T = CUENTOS[this.id], o = this.o || {}, base = H - 26, put = (r, x, y, w, h) => r && g.drawImage(im, ...r, Math.round(x - w / 2), Math.round(y - h), Math.round(w), Math.round(h)), p = (k) => clamp(this.p[k]?.k || 0); if (A.cielo) g.drawImage(im, ...A.cielo, 0, 0, W, H); if (!A.p0) return; g.fillStyle = '#f0dcb0'; g.fillRect(0, base - 14, W, H);
    const c = W / 2 - (o.duelo ? 22 : 0), pinta = (k) => { const s = this.E[k]; if (!s || (s.plano && p(k) < 0.02)) return; const q = ACTOS[s.acto], f = this.cuadro(s.q, s.acto, still ? 0 : (Math.max(0, s.t) * q.fps) / q.n); if (!f) return; const [r, ox, oy] = f, K = escala(s.q), u = s.n / 100 / K; g.save(); g.translate(Math.round(c + s.x), base + 8 + s.z * 0.2); g.scale(s.dir * u, u * (s.plano ? p(k) : 1)); g.drawImage(im, ...r, ox - (AX + 50) * K, oy - (AY + 96) * K, r[2], r[3]); g.restore(); }; if (!T) { for (const b of BOOKS) pinta('h' + b); return; }
    put(A.fondo, c, base, 220, 108 * p('fondo')); put(A.izq, c - 88, base, 84, 118 * p('izq')); put(A.der, c + 88, base, 84, 118 * p('der')); MAL.forEach(([x], i) => put(A.mal, c + x, base, 56, 74 * p('m' + i))); for (const k of ['a3', 'a2', 'a1', 'a0', 'villano', 'final', 'heroe']) pinta(k);
    if (this.luz < -0.05) { g.globalAlpha = -this.luz * 0.5; g.fillStyle = '#101038'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
}
