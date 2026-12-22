// La compañía: Caperucita, de adolescente y en anime, mira cómo juegas y lo vive contigo.
// Dos capas: el ánimo (miedo y gozo), que cambia poco a poco y manda en la cara y en la postura, y las reacciones, que saltan con lo que pasa en el pozo.
import { Estudio, Actriz, still } from './cine.js';
import { loose } from './pixel.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suave = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, near = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v)), az = Math.random, entre = (a, b) => a + (b - a) * az(), una = (l) => l[Math.floor(az() * l.length)];
let E = null, agotado = false;
/** Puede salir ella: es su libro y el navegador puede con el 3D. */
export const estudio = () => (E ??= new Estudio());
export function hayCompania(id) { if (id !== 'caperucita' || agotado) return false; estudio(); return !!E.gl && !E.mal && typeof DecompressionStream !== 'undefined'; }
/** Va trayendo el modelo antes de que haga falta. */
export function precarga(id) { if (hayCompania(id)) E.modelo(); }

/** Cuántas fichas tiene que llevar una jugada para cada reacción: la mitad de las jugadas pasa de 8, una de cada cuatro de 12 y una de cada diez de 17. */
export const GRANDE = 17, BUENA = 11, NORMAL = 6;
/** Lo que hace mientras tanto, según el miedo: a partir de cuánto y con qué postura. */
export const NERVIOS = [[0.24, 'inquieta'], [0.46, 'unas'], [0.76, 'panico']];
/** Reacciones de una vez: lo que mandan (la más fuerte corta a la más floja). */
export const FUERZA = { bien: 1, risa: 2, si: 2, palmas: 2, pulgar: 2, senala: 2, grita: 2, ojos: 2, capucha: 2, uf: 3, animo: 3, saluda: 3, arriba: 4, asombro: 4, susto: 4 };
const FRASES = {
  arriba: ['¡GUAU! ¡Mira cómo vuelan!', '¡Increíble! ¡Hasta las nubes!', '¡Esa fue enorme!'], palmas: ['¡Bravo, bravo!', '¡Qué bien juegas!'], si: ['¡Eso es!', '¡Sí, así!'], risa: ['Ji, ji… ¡qué buena!', '¡Allá van!'], pulgar: ['¡Vas de maravilla!', 'Ya llevas la mitad.'],
  uf: ['Uf… por poco.', 'Ay, ya puedo respirar.'], ojos: ['¡No quiero mirar!', '¿Ya pasó? ¿Ya pasó?'], capucha: ['Yo no estoy aquí…', 'Avísame cuando pase.'], grita: ['¡Se está llenando!', '¡Rápido, esa columna!'], senala: ['¡Ahí, ahí! ¡Mira!', '¡Cuidado con eso!'], susto: ['¡Ah!', '¡Eso es trampa!'], asombro: ['¡Magia! Qué bonito…', '¡Todo brilla!'], animo: ['¡Tú puedes!', '¡Vamos, yo te miro!'],
};
const PAPEL = ['#ff5a6e', '#ffc83a', '#58b8ff', '#7ad860', '#c48aff'];

export class Compania {
  constructor() { this.t = 0; this.o = {}; this.vacia(); this.velo = 1; this.lento = 16; this.fijo = 0; this.antes = 0; this.foco = [0, 60]; this.zoom = 1; this.sube = 0; this.punto = null; this.ojo = [0, 0]; this.cab = [0, 0]; this.salto = [0, 0]; this.guino = entre(1, 3); this.par = 9; this.roce = [0, 0]; this.roceT = 0; this.W = null; this.B = {}; estudio().modelo(); }
  /** Partida nueva: se le pasa el susto. */
  vacia() { this.miedo = this.gozo = 0; this.nivel = 0; this.pico = 0; this.racha = 0; this.quieto = 0; this.mitad = false; this.fin = null; this.finT = 0; this.k = 0; this.sola = null; this.calma = 'mira'; this.calmaT = entre(7, 12); this.freno = 0; this.gritoT = 4; this.tapaT = 2.5; this.contacto = 0; this.contactoT = 3; this.ultima = ''; this.frase = null; this.fraseT = 0; this.chorro = []; this.papel = 0; this.golpe = 0; this.soplo = 9; }
  get mal() { return agotado || E.mal || !E.ok; }

  // ---------------------------------------------------------------- lo que pasa en la partida
  suceso(q, n = 0) {
    if (this.o.menu || this.fin) return;
    if (q === 'lanza') { this.quieto = 0; if (n < 3) return; this.gozo = Math.min(1, this.gozo + n / 18); this.salto[1] += Math.min(0.9, n * 0.05); this.racha = n >= NORMAL ? this.racha + 1 : 0; this.sube = Math.min(1, n / 14); if (this.freno > 0 && n < GRANDE) return; if (n >= GRANDE) this.haz('arriba'); else if (n >= BUENA || this.racha >= 4) { this.haz(this.otra(this.miedo > 0.4 ? ['si', 'palmas'] : ['palmas', 'si', 'risa'])); this.racha = 0; } else if (n >= NORMAL && this.nivel < 2) this.haz(this.otra(['bien', 'bien', 'si'])); this.freno = n >= BUENA ? 3 : 2; }
    else if (q === 'aviso') this.haz(this.otra(['senala', 'grita'])); else if (q === 'trampa') { this.haz('susto'); this.golpe = 1; this.miedo = Math.max(this.miedo, 0.3); } else if (q === 'magia') this.haz('asombro');
  }
  otra(l) { const r = l.filter((g) => g !== this.ultima); return una(r.length ? r : l); }
  /** Una reacción. Si está con otra más fuerte y aún no acaba, la deja pasar. */
  haz(g) {
    const A = this.A, s = this.sola; if (!A || still || (s && FUERZA[s] >= FUERZA[g] && A.t < A.info.dur * 0.7)) return false; this.sola = this.ultima = g; A.pon(g, { funde: g === 'susto' ? 0.08 : 0.17 }); if (g === 'uf') this.soplo = 0;
    const f = FRASES[g]; if (f && this.fraseT <= 0 && !this.o.menu && (FUERZA[g] > 2 || az() < 0.6)) { this.frase = una(f); this.fraseT = 5; } return true;
  }
  lanza(kinds) { if (still) return; for (const k of kinds) if (this.chorro.length < 26) this.chorro.push({ k, x: az(), y: 0, v: entre(230, 330), vx: entre(-14, 14), a: entre(-1, 1), g: entre(-5, 5), n: entre(10, 15), t: -az() * 0.25 }); }

  /** Qué hace mientras no pasa nada. */
  estado() {
    if (this.fin === 'gana') return 'gana'; if (this.fin === 'pierde' && this.finT < 5.5) return 'pena'; if (this.nivel) return NERVIOS[this.nivel - 1][1];
    if (this.o.menu || this.fin) return this.calma; if ((this.o.magia || 0) > 0.5) return 'gana'; if (this.k > 0.86) return 'cruza'; if (this.quieto > 16) return 'aburre'; return this.calma;
  }

  /** o: { menu, k (avance), peligro, fin, magia, duelo, punto: [x, y] (dónde está la acción, en píxeles de su pantalla) } */
  update(dt, o) {
    const M = E.modelo(); if (!M) { this.o = o; return; } const A = (this.A ??= new Actriz(M)), a = this.o; this.o = o; this.t += dt; if (!A.gesto) { A.pon('mira'); this.W = new Float32Array(M.nc); this.entra = true; }
    if (this.entra || (!!a.menu !== !!o.menu) || (!o.menu && (o.k || 0) < this.k - 0.2)) { this.entra = false; this.vacia(); this.haz(o.menu ? 'saluda' : 'animo'); } this.k = o.k || 0;
    // el ánimo
    const p = still || !o.fin ? o.peligro || 0 : 0; this.miedo = near(this.miedo, p, dt, p > this.miedo ? 1.7 : 0.9); this.gozo = Math.max(0, near(this.gozo, 0, dt, 0.22)); this.pico = Math.max(this.pico - dt * 0.02, this.miedo); this.quieto = p > 0.3 || o.menu ? 0 : this.quieto + dt; for (const k of ['freno', 'fraseT', 'gritoT', 'tapaT', 'contactoT', 'calmaT']) this[k] -= dt; this.sube = Math.max(0, this.sube - dt * 1.4); this.golpe = Math.max(0, this.golpe - dt * 2); this.soplo += dt; this.finT += dt;
    if (o.fin && !this.fin) { this.fin = o.fin; this.finT = 0; if (o.fin === 'gana') { this.gozo = 1; this.papel = 1; this.haz('arriba'); } else { this.sola = null; this.gozo = 0; } } if (this.fin === 'pierde' && this.finT > 5.5 && !this.animada) { this.animada = true; this.haz('animo'); } if (!o.fin) this.animada = false;
    const m = this.miedo; let n = 0; NERVIOS.forEach(([u], i) => { if (m > u - (this.nivel > i ? 0.07 : 0)) n = i + 1; }); if (n < this.nivel && this.pico > 0.44 && m < 0.36 && !this.fin) { this.haz('uf'); this.pico = 0; } this.nivel = n;
    if (!this.sola && !this.fin && !o.menu) { if (n === 3 && this.tapaT < 0) { this.haz(this.otra(['ojos', 'capucha', 'grita'])); this.tapaT = entre(5, 8); } else if (n === 2 && this.gritoT < 0) { this.haz(this.otra(['grita', 'senala'])); this.gritoT = entre(8, 13); } else if (this.k > 0.5 && !this.mitad && !n) { this.mitad = true; if (o.ch !== undefined) this.haz('pulgar'); } }
    if (this.calmaT < 0) { this.calma = this.calma === 'mira' ? 'atenta' : 'mira'; this.calmaT = entre(7, 13); }
    // el gesto
    if (this.sola && A.t >= A.info.dur - 0.05) this.sola = null; if (!this.sola) { const g = this.estado(); if (A.gesto !== g) A.pon(g, { funde: g === 'panico' ? 0.18 : 0.34, desde: 0 }); } A.vel = this.sola ? 1 : 1 + 0.25 * this.gozo; A.update(still ? 0 : dt);
    for (const c of this.chorro) { c.t += dt; if (c.t > 0) { c.y += c.v * dt; c.x += (c.vx * dt) / 192; c.a += c.g * dt; } } this.chorro = this.chorro.filter((c) => c.y < 300); if (this.papel) this.papel += dt; this.vive(dt, A, M);
  }

  /** Lo que la hace estar viva: adónde mira, parpadeo, respiración, temblor y la cara que pone su ánimo. */
  vive(dt, A, M) {
    const { o, t, miedo: m, gozo: g } = this, c = (k) => A.c(k), N = M.canal;
    // de vez en cuando busca al jugador con la mirada; el resto del tiempo sigue la jugada, y si algo sale volando, lo sigue hacia arriba
    if (this.contactoT < 0) { this.contacto = 1; this.contactoT = entre(5, 9) + (m > 0.4 ? 5 : 0); this.contactoF = entre(0.8, 1.5); } if (this.contacto && (this.contactoF -= dt) < 0) this.contacto = 0; if (o.menu) this.contacto = Math.sin(t * 0.7) > -0.6 ? 1 : 0;
    const [fx, fy] = this.cara || [96, 90], P = o.punto || [fx, fy + 160], ax = Math.atan((P[0] - fx) / 330), ay = Math.atan((P[1] - fy) / 420) - this.sube * 0.5, no = Math.max(this.contacto, c('nomira')), X = ax * (1 - no) + c('mirax') * 0.3, Y = ay * (1 - no) - c('miray') * 0.3, fija = 1 - c('fija');
    if ((this.roceT -= dt) < 0) { this.roceT = entre(0.4, 1.6) / (1 + 2 * m); this.roce = [entre(-1, 1) * 0.045, entre(-1, 1) * 0.03]; } const hx = clamp(X * 0.6, -0.42, 0.42) * fija, hy = clamp(Y * 0.5, -0.2, 0.17) * fija; this.cab[0] = near(this.cab[0], hx, dt, 5); this.cab[1] = near(this.cab[1], hy, dt, 5); this.ojo[0] = near(this.ojo[0], clamp(X - this.cab[0] + this.roce[0], -0.3, 0.3), dt, 26); this.ojo[1] = near(this.ojo[1], clamp(Y - this.cab[1] + this.roce[1], -0.2, 0.17), dt, 26);
    const S = this.salto; S[1] += (-190 * S[0] - 15 * S[1]) * Math.min(dt, 0.03); S[0] += S[1] * Math.min(dt, 0.03); if (still) S[0] = S[1] = 0;
    const v = 1.5 + 2.6 * m, b = still ? 0 : Math.sin(this.aire = (this.aire || 0) + dt * v), te = still ? 0 : suave(0.5, 0.9, m) * 0.011, r = () => (az() - 0.5) * te; A.gira('pecho', b * 0.012, this.cab[0] * 0.16); A.gira('cuello', this.cab[1] * 0.25, this.cab[0] * 0.25); A.gira('cabeza', this.cab[1] * 0.75 - b * 0.006 + S[0] * 1.6 + r(), this.cab[0] * 0.75 + r(), -this.cab[0] * 0.12 + r()); for (const l of ['.L', '.R']) { A.gira('hombro' + l, 0, 0, (l === '.L' ? 1 : -1) * b * 0.012); A.gira('ojo' + l, this.ojo[1], this.ojo[0]); } A.giro = near(A.giro, clamp(ax, -0.5, 0.5) * 0.24, dt, 2);
    A.coloca(still ? 0.016 : dt, 0.35 + (o.magia || 0) * 0.9);
    // la cara del ánimo
    const tr = suave(0.58, 0.76, m), on = suave(0.17, 0.42, m) * (1 - tr), go = (t * 0.34) % 1, sudor = suave(0.34, 0.42, m), pierde = this.fin === 'pierde' && this.finT > 5, B = { sonrieL: (1 - suave(0.14, 0.34, m)) * (0.45 + 0.5 * g), abre: 0.4 * suave(0.55, 0.95, g) * (1 - suave(0.1, 0.3, m)) + 0.4 * tr, ondula: on, tristeL: 0.35 * on + 0.45 * tr, ancha: on * 0.4 + tr, prieta: tr, cejadentroL: Math.max(suave(0.12, 0.45, m), pierde ? 0.5 : 0), apenaL: 0.55 * suave(0.18, 0.45, m) * (1 - tr), cejaaltaL: 0.2 + 0.6 * g * (1 - m), abreojoL: 0.6 * tr + 0.2 * this.sube, gota: sudor * suave(0, 0.1, go) * suave(1, 0.88, go), gotabaja: suave(0.35, 1, go), rubor: 0.12 + 0.45 * g * (1 - m), palido: 0.3 * suave(0.36, 0.55, m) + 0.55 * tr, iris: -0.06 * on - 0.24 * tr, estrella: (o.magia || 0) * (1 - tr) };
    for (const k of ['sonrie', 'triste', 'cejadentro', 'apena', 'cejaalta', 'abreojo']) B[k + 'R'] = B[k + 'L'];
    // parpadeo: más seguido cuanto más nerviosa; a veces, dos seguidos
    if ((this.guino -= dt) < 0 && this.par > 0.2) { this.par = 0; this.guino = az() < 0.16 ? 0.22 : entre(1.8, 4.6) / (1 + 1.4 * m); } this.par += dt; const pa = c('iris') < -0.3 ? 0 : suave(0, 0.055, this.par) * suave(0.17, 0.085, this.par), peso = c('peso'), W = this.W;
    for (const k in N) { const i = N[k], b0 = B[k] || 0; this.B[k] = k === 'gotabaja' ? b0 : near(this.B[k] ?? b0, b0, dt, 10); W[i] = this.B[k] * (1 - peso) + A.C[i] * peso; } const baja = clamp((this.cab[1] + this.ojo[1]) * 0.45, 0, 0.14); for (const l of ['L', 'R']) { const i = N['cierra' + l], f = W[N['feliz' + l]]; W[i] = clamp(Math.max(W[i], (1 - f) * pa) + baja * (1 - f), 0, 1 - f * 0.999); }
  }
  /** Luz: neutra, dorada con la magia y con un filo rojo cuando el pozo está a punto de rebosar. */
  luz() { const r = suave(0.5, 0.85, this.miedo) * (0.75 + 0.25 * Math.sin(this.t * 7)), d = this.o.magia || 0, M = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), lado = this.alta ? -1 : 0.2; return { l1: [-0.42, 0.62, 0.78], l3: this.alta ? [-1, 0.05, 0.35] : [0, -1, 0.5], c3: M(M([0, 0, 0], [1, 0.72, 0.2], d * 0.8), [0.9, 0.1, 0.12], r * 0.7), tono: M([1, 1, 1], [1.02, 0.97, 0.86], d), trazo: this.trazo || 2 }; }

  // ---------------------------------------------------------------- dibujo
  /** Dibuja en g (coordenadas de consola, W×H), a la resolución de verdad de la pantalla. */
  draw(g, W, H) {
    g.save(); g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); const M = E.M, A = this.A; if (!M || !A || !this.W) { g.restore(); return; }
    // si el aparato no da abasto, menos puntos; si ni así puede, sale el teatro de papel: lo primero es jugar
    const ya = performance.now(), dt = ya - this.antes; this.antes = ya; if (dt < 1000 && !this.firme) { this.lento = near(this.lento, dt, dt / 1000, 1.5); this.fijo += dt; if (this.fijo > 2500 && this.lento > 27) { if (E.q > 0.5) { E.q *= 0.8; this.fijo = 0; } else if (this.fijo > 6000 && this.lento > 90) agotado = true; } }
    // encuadre: de frente y entera de cintura para arriba en la pantalla alta; más cerca y hacia la derecha en la apaisada, con sitio para lo que dice
    const asp = W / H, alta = (this.alta = asp < 0.95), duelo = this.o.duelo, tenso = suave(0.5, 0.85, this.miedo), jub = A.gesto === 'arriba' ? 1 : 0; this.zoom = near(this.zoom, 1 - 0.13 * tenso + 0.09 * jub, Math.min(0.05, dt / 1000), 3); const al = (alta ? 0.86 : 0.65) * this.zoom, techo = 1.765 + ((21 + (alta ? 26 : 6) * (this.tit = near(this.tit || 0, this.o.titulo ? 1 : 0, Math.min(0.05, dt / 1000), 4))) / H) * al, cz = techo - al / 2, sx = alta ? (duelo ? 0.45 : 0.5) : 0.70, cx = (0.5 - sx) * al * asp, D = 3.4, tiem = still ? 0 : this.golpe * 0.008, px = cx + (az() - 0.5) * tiem, py = cz + (az() - 0.5) * tiem, tx = (al * asp) / 2 / D, ty = al / 2 / D;
    const N = g.getTransform().a, q = E.q * Math.min(1, 1500 / (W * N)), w = Math.round(W * N * q), h = Math.round(H * N * q), P = (this.P = (v) => [W * (0.5 + (v[0] - px) / (D - v[2]) / tx / 2), H * (0.5 - (v[1] - py) / (D - v[2]) / ty / 2)]), n = M.canal, c = (k) => this.W[n[k]] || 0; this.trazo = clamp(h / 330, 1.1, 2.6);
    const ab = (l) => 0.33 - 0.62 * clamp(c('cierra' + l) + c('apena' + l) * 0.25 + c('achina' + l) * 0.1), cab = A.donde('cabeza'), arr = A.eje('cabeza', 1); this.cara = P(cab.map((x, i) => x + arr[i] * 0.09)); this.coro = P(cab.map((x, i) => x + arr[i] * 0.2));
    const im = E.draw(w, h, { cam: { pos: [px, py, D], mira: [px, py, 0], tx, ty }, luz: this.luz(), actriz: A, cara: this.W, ojos: { rubor: c('rubor'), palido: c('palido'), iris: 1 + c('iris'), estrella: clamp(c('estrella')), llanto: clamp(c('llanto')), tiempo: this.t, parp: [ab('L'), ab('R')] } }); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H);
    this.adorna(g, W, H, H / al, c); if (this.velo > 0) { g.globalAlpha = this.velo; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); this.velo = Math.max(0, this.velo - dt / 350); } g.restore();
  }
  /** Los signos del manga alrededor de ella: destellos, rayas de susto, suspiro, las fichas que se van y el confeti. m: píxeles por metro. */
  adorna(g, W, H, m, c) {
    const [x, y] = this.cara, t = this.t, estr = Math.max(c('estrella'), this.fin === 'gana' ? 0.8 : 0); g.lineCap = 'round'; g.lineJoin = 'round'; const tinta = '#3a1d2c';
    if (estr > 0.05) for (let i = 0; i < 7; i++) { const f = (t * 0.55 + i * 0.37) % 1, a = -Math.PI * (0.5 + 0.62 * Math.sin(i * 2.4 + Math.floor(t * 0.55 + i * 0.37) * 1.7)), R = (0.27 + 0.05 * (i % 3)) * m, r = Math.sin(f * Math.PI) ** 0.7 * (0.016 + 0.01 * (i % 3)) * m * 1.6 * estr, X = x + Math.cos(a) * R, Y = y - 0.05 * m + Math.sin(a) * R * 0.85; g.beginPath(); for (let k = 0; k < 8; k++) { const z = k % 2 ? 0.26 : 1, b = (k * Math.PI) / 4; g[k ? 'lineTo' : 'moveTo'](X + Math.cos(b) * r * z, Y + Math.sin(b) * r * z); } g.closePath(); g.fillStyle = i % 3 ? '#ffd23e' : '#ff9ab8'; g.strokeStyle = '#a8602a'; g.lineWidth = 0.7; g.fill(); g.stroke(); }
    if (this.golpe > 0.02) { const k = 1 - this.golpe; g.strokeStyle = tinta; g.lineWidth = 1.5 * this.golpe + 0.3; g.beginPath(); for (let i = 0; i < 13; i++) { const a = -Math.PI * (0.06 + 0.88 * (i / 12)), r0 = (0.235 + 0.10 * k) * m, r1 = r0 + (i % 2 ? 0.045 : 0.075) * m; g.moveTo(x + Math.cos(a) * r0, y - 0.03 * m + Math.sin(a) * r0); g.lineTo(x + Math.cos(a) * r1, y - 0.03 * m + Math.sin(a) * r1); } g.stroke(); }
    if (this.soplo > 0.95 && this.soplo < 2.2) { const k = (this.soplo - 0.95) / 1.25, X = x - (0.10 + 0.13 * k) * m, Y = y + (0.085 + 0.03 * k) * m, r = (0.018 + 0.03 * k) * m; g.globalAlpha = 1 - k ** 3; g.fillStyle = '#fff'; g.strokeStyle = '#8a7a90'; g.lineWidth = 0.9; g.beginPath(); for (const [a, b, z] of [[-0.8, 0.1, 0.7], [0, -0.4, 0.9], [0.8, 0.1, 0.7], [0, 0.4, 0.7]]) { g.moveTo(X + a * r + z * r, Y + b * r); g.arc(X + a * r, Y + b * r, z * r, 0, 7); } g.stroke(); g.fill(); g.globalAlpha = 1; }
    for (const f of this.chorro) { if (f.t < 0) continue; const s = f.x < 0.5 ? -1 : 1, X = x + s * (0.24 * m + Math.abs(f.x - 0.5) * 2 * Math.max(10, (s < 0 ? x : W - x) - 0.24 * m)), Y = H + 10 - f.y; g.save(); g.translate(X, Y); g.rotate(f.a); g.imageSmoothingEnabled = false; g.drawImage(loose(f.k), -f.n / 2, -f.n / 2, f.n, f.n); g.restore(); }
    if (this.papel) for (let i = 0; i < 46; i++) { const z = ((i * 0.618) % 1) * W, q = (this.papel * (0.22 + 0.12 * ((i * 0.377) % 1)) - ((i * 0.271) % 1) * 0.7); if (q < 0) continue; const w = this.papel * (2 + (i % 4)) + i, X = z + Math.sin(w * 0.6) * 6, Y = (q % 1.1) * H; g.save(); g.translate(X, Y); g.rotate(w); g.scale(1, Math.abs(Math.cos(w * 1.3)) + 0.15); g.fillStyle = PAPEL[i % 5]; g.fillRect(-2, -1.3, 4, 2.6); g.restore(); }
  }
}
