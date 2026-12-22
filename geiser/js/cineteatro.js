// El teatro de cine: personajes modelados y animados en Blender que actúan en tiempo real dentro de un decorado, también de Blender.
// Si la partida va bien van llegando los amigos hasta el final feliz; si va mal cae la noche y se acerca el villano.
// Medidas: una niña mide 1. x a la derecha, y arriba, z hacia el espectador. giro 0 mira al público y crece hacia la derecha.
import { Cine, Actor3D, still } from './cine.js';
import { CUENTOS, amigos } from './cuentos.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), near = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v)), suave = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const az = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };   // azar fijo de cada partícula
const vuelta = (a) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;

/** De cada personaje: sitio [x, z], hacia dónde mira, por dónde entra, tamaño y lo que avanza por segundo al andar. */
export const OBRAS = {
  caperucita: {
    caperucita: { en: [-0.08, 0.12], giro: 0.42, de: [-2.3, 0.25], anda: 0.56 },
    petirrojo: { en: [-0.93, 0.3], giro: 0.7, de: [-2.5, 0.3], anda: 1.5, vuela: 1.35, posa: 0.285 },
    conejo: { en: [-0.6, 0.56], giro: 0.55, de: [-2.5, 0.62], anda: 0.62, tam: 0.92 },
    ciervo: { en: [-1.24, -0.42], giro: 0.85, de: [-2.9, -0.2], anda: 0.56, tam: 0.77 },
    lenador: { en: [-0.56, -0.62], giro: 0.5, de: [-2.8, -0.7], anda: 0.86, tam: 0.77 },
    abuela: { en: [0.4, 0.06], giro: -0.5, de: [1.3, -1.45], anda: 0.4, sale: true },
    lobo: { en: [1.46, -0.1], cerca: [0.64, 0.16], giro: -0.95, de: [2.5, -0.06], anda: 0.98, corre: 2.7, tam: 0.8 },
    suelo: (x, z) => 0.1 * suave(1.3, 2.6, Math.abs(x)) + 0.22 * suave(1, 5, -z) + 0.03 * Math.sin(x * 2.1 - z) * suave(0.9, 2, Math.hypot(x, z * 0.8)), hojas: [[0.42, 0.58, 0.16], [0.72, 0.52, 0.14], [0.62, 0.3, 0.1]], humo: [1.06, 2.02, -2.3],
  },
};
const FICHAS = { rojo: [1, 0.3, 0.32], oro: [1, 0.78, 0.2], rosa: [1, 0.5, 0.7], blanco: [0.95, 0.95, 1], verde: [0.4, 0.9, 0.4], lila: [0.75, 0.5, 1], azul: [0.35, 0.65, 1] }, PAPELILLO = [[1, 0.28, 0.36], [1, 0.8, 0.2], [0.3, 0.75, 1], [0.5, 0.9, 0.4], [0.9, 0.5, 1]];
// La luz de los personajes tiene que casar con la del decorado
const DIA = { l1: [-0.55, 0.86, 0.62], c1: [2.5, 2.15, 1.6], l2: [0.7, 0.35, -0.7], c2: [1.5, 1.2, 0.8], cielo: [0.62, 0.78, 1], suelo: [0.34, 0.36, 0.2], expo: 0.62, tinte: [0.25, 0.32, 0.42], fulgor: [0, 0, 0] };
const FIESTA = { ...DIA, c1: [2.95, 2.2, 1.35], c2: [2.2, 1.5, 0.7], cielo: [0.78, 0.74, 0.86], suelo: [0.42, 0.36, 0.2], tinte: [0.32, 0.28, 0.34], fulgor: [0.05, 0.03, 0] };
const NOCHE = { l1: [0.6, 0.86, 0.3], c1: [0.5, 0.7, 1.25], l2: [-0.7, 0.4, -0.7], c2: [0.7, 1, 1.9], cielo: [0.16, 0.22, 0.42], suelo: [0.06, 0.05, 0.12], expo: 0.7, tinte: [0.2, 0.22, 0.4], fulgor: [0, 0, 0] };
const mezcla = (a, b, k) => Object.fromEntries(Object.keys(a).map((q) => [q, Array.isArray(a[q]) ? a[q].map((x, i) => x + (b[q][i] - x) * k) : a[q] + (b[q] - a[q]) * k]));

let cine = null, agotado = false;
/** Hay cine para este cuento y el navegador puede con él. */
export function hayCine(id) { if (!OBRAS[id] || agotado) return false; cine ??= new Cine(); return !!cine.gl && typeof DecompressionStream !== 'undefined'; }
/** Va trayendo lo de un cuento antes de que haga falta. */
export function precarga(id) { if (!hayCine(id)) return; const T = CUENTOS[id]; cine.plato(id); for (const q of [T.heroe, T.villano, ...T.amigos, T.final]) cine.modelo(q); }

export class CineTeatro {
  constructor(id) { precarga(id); this.id = id; this.T = CUENTOS[id]; this.O = OBRAS[id]; this.E = {}; this.t = 0; this.luz = 0; this.cerca = 0; this.hechos = 0; this.nuevo = 0; this.velo = 1; this.chorro = []; this.fiesta = 0; this.tiembla = 0; this.arriba = 0; this.cam = { x: 0, z: 1, y: 0 }; this.lento = 0; this.antes = 0; }
  /** No se ha podido traer lo imprescindible: que salga el teatro de papel. */
  get mal() { const p = cine.plato(this.id); return agotado || !!p.mal || !cine.ok || cine.falla(this.T.heroe) || cine.falla(this.T.villano); }

  // ---- los actores
  /** Alguien en escena, si ya ha llegado su modelo. */
  actor(k, q, dentro) {
    let s = this.E[k]; if (s) return s; const M = cine.modelo(q); if (!M || (!dentro && k !== 'heroe')) return null; const F = this.O[q], A = new Actor3D(M), ya = still || this.o.menu; A.tam = F.tam || 1; const [x, z] = ya ? F.en : F.de; A.x = x; A.z = z; A.giro = ya ? F.giro : x < 0 ? 1.4 : -1.4; A.alfa = F.sale && !ya ? 0 : 1; s = this.E[k] = { k, q, F, A, v: 0, tx: x, tz: z, alto: ya ? 0 : F.vuela || 0, t0: 0, espera: k === 'heroe' ? 0.3 : 0.5, i: Object.keys(this.E).length, llega: !ya && k !== 'heroe' && k !== 'villano', una: null }; A.pon(M.F.gestos.acecha ? 'acecha' : 'calma', { desde: az(s.i, 5) * 3 }); return s;
  }
  /** Anda hasta su sitio o actúa. quiere: lo que haría ahora. ya: sin esperar a que acabe el gesto. */
  actua(s, dt, dentro, en, quiere, ya, prisa = 1) {
    const { A, F } = s, base = this.O.suelo(A.x, A.z); if (!s.dentro && dentro && s.fuera) { s.llega = s.k !== 'villano'; } s.fuera = !dentro; s.dentro = dentro; if ((s.espera -= dt) > 0) { this.pisa(s, dt, base); return; }
    const [tx, tz] = dentro ? en : F.de, dx = tx - A.x, dz = tz - A.z, d = Math.hypot(dx, dz), corre = F.corre && prisa > 1.9, paso = (corre ? F.corre : F.anda) * A.tam;
    if (still) { A.x = tx; A.z = tz; A.giro = F.giro; A.alfa = dentro ? 1 : 0; } else if (s.anda ? d > 0.02 : d > 0.13) { // de camino: acelera, gira hacia donde va y frena al llegar
      const g = corre ? 'corre' : 'anda'; if (A.gesto !== g) A.pon(g, { funde: 0.2, desde: az(s.i, 3) * 0.4 }); s.anda = true; const vm = paso * (corre ? 1 : prisa), v = (s.v = near(s.v, Math.min(vm, d * 3 + 0.12), dt, 7)), m = Math.min(d, v * dt) / d; A.x += dx * m; A.z += dz * m; A.vel = F.vuela ? 1 : clamp(v / paso, 0.5, 1.7); s.tg = Math.atan2(dx, dz); s.gira = 7; this.pisa(s, dt, base, F.vuela ? Math.min(F.vuela, d * 0.9) : 0); if (F.sale) A.alfa = near(A.alfa, dentro ? 1 : d < 0.3 ? 0 : 1, dt, 4); return;
    }
    if (s.anda) { s.anda = false; s.v = 0; if (s.llega) { s.llega = false; s.una = 'saluda'; } s.t0 = -9; A.vel = 1; }
    s.tg = F.giro; s.gira = 5; this.pisa(s, dt, base); if (!dentro) return;
    const acaba = A.t - s.t0 >= A.info.dur - 0.02 || s.t0 < 0, suelto = A.gesto === 'calma' || A.gesto === 'acecha';
    if (s.una && (acaba || suelto || ya)) { this.gesto(s, s.una); s.una = null; s.solo = true; return; }
    if (s.solo && !acaba) return; if (!acaba && !(ya && A.gesto !== quiere)) return; s.solo = false; if (A.gesto === quiere && A.info.bucle) s.t0 = A.t; else this.gesto(s, quiere);
  }
  gesto(s, g) { const { A } = s; A.pon(g, { funde: A.gesto === 'anda' ? 0.26 : 0.2, desde: g === 'alegre' && !s.una ? -az(s.i, Math.floor(this.t)) * 0.25 : 0, vel: 0.94 + 0.12 * az(s.i, 9) }); s.t0 = A.t; }
  /** Apoya los pies (o las alas) y gira poco a poco. */
  pisa(s, dt, base, vuelo = 0) { const { A, F } = s, d = Math.hypot(A.x - F.en[0], A.z - F.en[1]); s.alto = near(s.alto, vuelo, dt, 5); A.y = base + (F.posa && d < 0.5 ? (F.posa - base) * suave(0.5, 0.1, d) : 0) + s.alto; if (s.tg !== undefined) A.giro += vuelta(s.tg - A.giro) * (1 - Math.exp(-dt * (s.gira || 5))); }
  /** Hacia dónde mira: sus ojos y su cabeza siguen a quien importa. */
  ojos(s, p) { const { A } = s; if (!p || s.anda) { A.mira = [0, 0]; return; } const dx = p[0] - A.x, dz = p[2] - A.z, h = A.M.F.alto * A.tam * 0.85; A.mira = [clamp(vuelta(Math.atan2(dx, dz) - A.giro) / 0.75, -1, 1), clamp((p[1] - A.y - h) / Math.max(0.5, Math.hypot(dx, dz)), -0.8, 1)]; }

  // ---- lo que pasa
  /** o: { ch: 0-2 o null, k: avance, peligro, fin: 'gana' | 'pierde' | null, duelo, menu, humor, villano, magia, rayo } */
  update(dt, o) {
    this.t += dt; this.o = o; const { T, O } = this, win = o.fin === 'gana', lose = o.fin === 'pierde', danger = lose ? 1 : win ? 0 : o.peligro || 0, k = win ? 1 : o.k || 0, mal = clamp((danger - 0.3) / 0.36), luz = lose ? -1 : mal > 0 ? -mal : win ? 1 : k * 0.75; this.luz = near(this.luz, luz, dt, luz < this.luz ? 2.2 : 1.4); this.mal_ = mal;
    this.cerca = near(this.cerca, lose ? 1 : mal * 0.85, dt, 1.4); this.nuevo = Math.max(0, this.nuevo - dt); this.arriba = Math.max(0, this.arriba - dt); this.tiembla = Math.max(0, this.tiembla - dt * 2.5); const n = o.amigos ?? (win ? (o.ch === null ? 4 : Math.min(4, o.ch * 2 + 2)) : Math.min(4, amigos(o.ch ?? null, k))), E = this.E;
    if (n > this.hechos && !o.menu) { this.nuevo = 3; this.quien = 'a' + (n - 1); if (E.heroe) E.heroe.una = 'alegre'; } this.hechos = n; const vistos = n - (lose ? 4 : mal > 0.85 ? 2 : mal > 0.45 ? 1 : 0), fin = !!(o.final || (win && (o.ch === 2 || o.ch === null))), azar = Math.random(), fiesta = win || (o.magia || 0) > 0.5, m = this.luz, sx = o.duelo ? (x) => x * 0.8 - 0.36 : (x) => x, pon = (F, p = F.en) => [sx(p[0]), p[1]];
    const H = this.actor('heroe', T.heroe, true); if (H) { const p = pon(H.F); p[0] -= Math.round(this.cerca * 3) * 0.1; this.actua(H, dt, true, p, lose ? 'pena' : fiesta ? (azar < 0.75 ? 'alegre' : azar < 0.9 ? 'calma' : 'senala') : mal > 0.5 ? 'susto' : o.humor || (azar < 0.12 + Math.max(0, m) * 0.28 ? 'alegre' : azar > 0.9 ? 'senala' : 'calma'), lose || mal > 0.5, 1.4); }
    T.amigos.forEach((q, i) => { const s = this.actor('a' + i, q, i < vistos); if (s) this.actua(s, dt, i < vistos, pon(s.F), fiesta ? (azar < 0.65 ? 'alegre' : azar < 0.85 ? 'saluda' : 'calma') : mal > 0.4 ? 'susto' : o.humor || (azar < 0.08 + Math.max(0, m) * 0.25 ? 'alegre' : azar > 0.92 ? 'saluda' : 'calma'), !fiesta && mal > 0.4, i < vistos ? 1.25 : 1.7); });
    const G = this.actor('final', T.final, fin); if (G) { this.actua(G, dt, fin, pon(G.F), azar < 0.55 ? 'alegre' : 'calma', false, 1.6); }
    if (win) this.panico = (this.panico || 0) + dt; else this.panico = 0; const huye = win && this.panico > 1.1, V = this.actor('villano', T.villano, !win); if (V) { const F = V.F, a = pon(F), b = pon(F, F.cerca), c = Math.round(suave(0, 1, this.cerca) * 6) / 6, l = Math.round(clamp(k * (1 - mal)) * 3) / 3; this.actua(V, dt, !huye, [a[0] + (b[0] - a[0]) * c + l * 0.2, a[1] + (b[1] - a[1]) * c], win || o.villano === 'susto' ? 'huye' : lose ? 'rie' : o.villano === 'alegre' || azar < 0.07 + mal * 0.4 ? 'rie' : 'acecha', win || o.villano === 'susto', huye ? 3 : lose ? 1.4 : 1); }
    // miradas: al recién llegado, al villano cuando aprieta, o arriba si sale disparado un grupo
    const cara = (s) => s && [s.A.x, s.A.y + s.A.M.F.alto * s.A.tam * 0.85, s.A.z], cielo = [0.4, 3.4, 0.8], vil = cara(V), her = cara(H), rec = cara(E[this.quien]); for (const s of Object.values(E)) { this.ojos(s, this.arriba > 0 ? cielo : s === V ? her : mal > 0.3 && V && !win ? vil : s === H ? (this.nuevo > 0 && rec) || (fin && cara(G)) || (Math.sin(this.t * 0.5) > 0.3 ? [0.2, 0.9, 5] : null) : s === G || Math.sin(this.t * 0.4 + s.i * 2) > -0.2 ? her : null); s.A.update(Math.min(dt, 0.05), 0.35 + mal * 0.9); }
    // cámara: respira, se acerca cuando hay peligro y se abre en el final
    const c = this.cam, z = lose ? 0.84 : win ? (fin ? 0.97 : 0.92) : 1 - mal * 0.12; c.z = near(c.z, still ? 1 : z, dt, 0.9); c.x = near(c.x, lose ? 0.25 : mal * 0.22 - (win ? 0.12 : 0), dt, 0.9); this.velo = cine.plato(this.id).listo ? Math.max(0, this.velo - dt * 2.4) : 1;
    this.chorro = this.chorro.filter((q) => { q.v -= 2.6 * dt; q.x += q.vx * dt; q.y += q.v * dt; q.t += dt; return q.y < 3.6 && q.t < 2.4; }); this.fiesta = near(this.fiesta, win ? 1 : 0, dt, win ? 3 : 1.5);
  }
  /** Lo que pasa en el pozo se nota en escena. */
  suceso(q, n = 0) {
    const { heroe: H, villano: V } = this.E, t = this.t; if (!H) return; if (q === 'lanza') { this.arriba = 0.5 + Math.min(1, n * 0.05); if (n >= 5 && t - (this.ultimo || -9) > 2.6) { H.una = n >= 14 ? 'alegre' : 'senala'; this.ultimo = t; } } else if (q === 'magia') { for (const s of Object.values(this.E)) if (s !== V && s.dentro) s.una = 'alegre'; } else if (q === 'aviso' && V) V.una = 'rie'; else if (q === 'trampa' && V) { V.una = 'ataca'; this.tiembla = 1; if (H.A.gesto !== 'susto') H.una = 'susto'; }
  }
  /** Lo que se lanza en el pozo sube al cielo del cuento. */
  lanza(l) { for (const c of l) if (this.chorro.length < 40) this.chorro.push({ c: FICHAS[c] || FICHAS.blanco, x: Math.random() * 2.6 - 1.3, y: -0.7 - Math.random() * 0.5, z: 0.9 - Math.random() * 1.6, v: 3.6 + Math.random() * 1.3, vx: Math.random() * 0.7 - 0.35, t: 0, n: 0.13 + Math.random() * 0.07 }); }

  // ---- dibujo
  aire(m, magia) {
    const t = this.t, M = (...a) => cine.mota(...a), dia = 1 - suave(0, 0.6, -m), noche = suave(0.15, 0.8, -m), f = this.fiesta; if (still) return;
    if (dia > 0.02) { for (let i = 0; i < 26; i++) { const b = 0.5 + 0.5 * Math.sin(t * (0.8 + az(i)) + i * 2.4); M(-2 + 4 * az(i, 2) + Math.sin(t * 0.22 + i) * 0.3, 0.15 + ((az(i, 3) * 2.4 + t * 0.035 * (0.5 + az(i, 4))) % 2.4), 1.2 - 3 * az(i, 5), 0.030 + 0.03 * az(i, 6), 1, 0.9, 0.55, 0.65 * b * dia); }
      for (let i = 0; i < 9; i++) { const q = (az(i, 7) + t * (0.045 + 0.03 * az(i, 8))) % 1, c = this.O.hojas[i % 3], w = t * (1.2 + az(i)) + i * 2; M(-1.9 + 3 * az(i, 9) + q * 0.9 + Math.sin(w) * 0.14, 2.9 - q * 2.95, 0.9 - 1.6 * az(i, 10), 0.075, ...c, dia * suave(1, 0.9, q), 1, w * 0.9, 0.35 + 0.65 * Math.abs(Math.cos(w * 0.8))); } }
    const [hx, hy, hz] = this.O.humo; for (let i = 0; i < 8; i++) { const q = (i / 8 + t * 0.075) % 1, g = 0.9 - 0.5 * noche; M(hx + q * q * 0.5 + Math.sin(t * 0.7 + i) * 0.05 * q, hy + q * 0.95, hz, 0.2 + q * 0.6, g, g, g * 1.04, 0.16 * suave(0, 0.12, q) * (1 - q), 0, 0, 1, false); }
    if (noche > 0.02) { for (let i = 0; i < 70; i++) { const q = (az(i, 11) + t * (1.5 + az(i, 12) * 0.6)) % 1; M(-2.4 + 4.8 * az(i, 13) - q * 0.35, 3.3 - q * 3.6, 1.4 - 2.6 * az(i, 14), 0.011, 0.6, 0.75, 1, 0.30 * noche, 2, -0.1, 24); } for (let i = 0; i < 9; i++) M(-2.6 + ((az(i, 15) * 5.2 + t * 0.07 * (i % 2 ? 1 : -1) + 52) % 5.2), 0.1 + 0.12 * az(i, 16), 0.7 - i * 0.22, 1.5, 0.35, 0.45, 0.75, 0.075 * noche, 0, 0, 0.38, false); }
    if (f > 0.02) { for (let i = 0; i < 80; i++) { const q = (az(i, 17) + t * (0.16 + 0.1 * az(i, 18))) % 1, w = t * (2 + 3 * az(i)) + i, c = PAPELILLO[i % 5]; M(-2.2 + 4.4 * az(i, 19) + Math.sin(w * 0.5) * 0.16, 3.2 - q * 3.3, 1.3 - 2.6 * az(i, 20), 0.05, ...c, f * suave(1, 0.94, q), i % 4 ? 2 : 1, w, 0.25 + 0.75 * Math.abs(Math.cos(w * 1.3))); } }
    for (const q of this.chorro) { const a = suave(2.3, 1.7, q.t) * suave(0, 0.1, q.t); M(q.x, q.y, q.z, q.n * 2.4, ...q.c, a * 0.8); M(q.x, q.y, q.z, q.n * 0.9, 1, 1, 0.9, a); for (let j = 1; j < 5; j++) M(q.x - q.vx * j * 0.035, q.y - q.v * j * 0.035, q.z, q.n * (1.2 - j * 0.2), ...q.c, a * (0.5 - j * 0.1)); }
    if (magia > 0.05) { M(-0.2, 0.9, -0.8, 4.4, 1, 0.75, 0.3, 0.16 * magia * (0.85 + 0.15 * Math.sin(t * 5))); for (let i = 0; i < 46; i++) { const q = (az(i, 21) + t * (0.35 + 0.3 * az(i, 22))) % 1, e = i * 2.4 + t * 1.3; M(-0.3 + Math.cos(e) * (0.5 + 1.1 * az(i, 23)), q * 2.5 - 0.1, Math.sin(e) * 0.8, 0.09 * (1 - q) + 0.02, 1, 0.82, 0.35, magia * 0.9 * suave(0, 0.1, q)); } }
  }
  /** Dibuja en g (coordenadas de consola, W×H), a la resolución de verdad de la pantalla. */
  draw(g, W, H) {
    const p = cine.plato(this.id), N = g.getTransform().a, o = this.o || {}, m = this.luz, AN = p.F?.ancho || 4.2, AL = p.F?.alto || 4.7, piso = 0.95 - AL / 2, asp = W / H, alta = suave(1.35, 0.8, asp), c = this.cam, t = this.t, magia = o.magia || 0;
    // si el aparato no da abasto, menos puntos y menos capas de pelo; si ni así puede, se deja el cine y sale el teatro de papel: lo primero es jugar
    const ya = performance.now(), dt = ya - this.antes; this.antes = ya; if (dt < 1000 && p.listo) { this.lento = near(this.lento || 16, dt, dt / 1000, 1.5); this.fijo = (this.fijo || 0) + dt; if (this.fijo > 2500 && this.lento > 27) { if (cine.q > 0.5) { cine.q *= 0.8; this.fijo = 0; } else if (this.fijo > 6000 && this.lento > 90) agotado = true; } } cine.capas = cine.q > 0.9 ? 14 : cine.q > 0.7 ? 11 : 8;
    const w0 = 3.85 - alta * 0.39, w = Math.min(w0 * c.z, AN * 0.985, AL * 0.985 * asp), h = w / asp, b0 = -0.64 - alta * 0.66, h0 = Math.min(w0, AL * 0.985 * asp) / asp, foco = b0 + h0 * (0.36 - alta * 0.06), qx = still ? 0 : Math.sin(t * 0.21) * 0.035, qy = still ? 0 : Math.sin(t * 0.17 + 1) * 0.014, T = this.tiembla * 0.03, x = clamp(c.x + qx + Math.sin(t * 71) * T, -(AN - w) / 2, (AN - w) / 2), y = clamp(foco - (h * (foco - b0)) / h0 + qy + Math.sin(t * 83) * T, piso, piso + AL - h), rec = [(x - w / 2 + AN / 2) / AN, (y - piso) / AL, w / AN, h / AL];
    const os = suave(0, 0.9, -m), fi = suave(0.3, 0.95, m), rayo = o.rayo > 0.5 ? 1 : 0; let L = mezcla(mezcla(DIA, FIESTA, fi), NOCHE, os); if (magia > 0.02) L.fulgor = L.fulgor.map((v, i) => v + [0.16, 0.1, 0.02][i] * magia); if (rayo) { L = { ...L, c1: [2.4, 2.8, 3.6], expo: 1 }; }
    this.aire(m, magia); const pw = Math.min(1500, Math.round(W * N * cine.q)), ph = Math.round(pw / asp), l = Object.values(this.E).filter((s) => s.A.alfa > 0.02 && Math.abs(s.A.x) < 2.75).map((s) => s.A).sort((a, b) => a.z - b.z);
    const im = cine.draw(pw, ph, { cam: p.F?.cam || { pos: [0, 1.3, 8.5], mira: [0, 0.95, 0], tx: AN / 2 / 8.5, ty: AL / 2 / 8.5 }, rec, luz: L, mezcla: [1, rayo ? 0.6 : fi, rayo ? 0.25 : os], plato: p, actores: l }); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); if (this.velo > 0) { g.globalAlpha = this.velo; g.fillStyle = '#f4e4c0'; g.fillRect(0, 0, W, H); } g.restore();
  }
}
