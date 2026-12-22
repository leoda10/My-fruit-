// Las dos pantallas. «vista»: el teatrillo del cuento, con el marcador y lo que se va contando. «táctil»: el pozo, donde se juega.
// Lo que está en 3D se pinta al doble (o triple) de fino y encima van el texto y las ventanas, a la resolución de la consola.
import { TILE, DARK, canvas, bake, hex, mix, dither, text, width, word, wrap, panel, meter, tile, mini, skin } from './pixel.js';
import { seabed } from './art.js';
import { Teatro } from './teatro.js';
import { MAGIC_TIME } from './logic.js';

export const TW = 192, TH = 256, TOP = 32, BOT = 252;
const FR = 11;   // ancho de la barra mágica
const rand = (a, b) => a + Math.random() * (b - a), I = Math.round;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Scene {
  constructor(view, touch) {
    Object.assign(this, { view, touch, v: view.getContext('2d'), g: touch.getContext('2d'), VH: 128, world: null });
    this.teatro = new Teatro(); this.reset(); this.t = 0;
    this.bub = Array.from({ length: 14 }, () => ({ x: rand(0, TW), y: rand(0, TH), s: rand(8, 26), r: Math.random() < 0.4 ? 3 : 2 }));
  }
  reset() { this.parts = []; this.pops = []; this.rings = []; this.gotas = []; this.estelas = []; this.villano = null; this.villanoT = 0; this.shake = 0; this.flash = 0; this.nivel = 0; this.magia = 0; this.brillo = 0; }

  /** Elige pantallas apiladas o en libro. Si el aumento entero desperdicia sitio, amplía de más y deja que el navegador reduzca: así todos los píxeles miden igual. */
  layout(world) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(4, devicePixelRatio || 1), root = document.documentElement, sb = parseFloat(getComputedStyle(root).getPropertyValue('--sb')) || 0;
    const book = Math.min((W - 220) / 392, (H - 44) / TH), pile = Math.min((W - 4) / TW, (H - 92 - sb) / (TH + 104)), isBook = book >= pile;
    const fit = Math.max(0.5, dpr * Math.max(book, pile)), whole = Math.floor(fit), exact = (whole === 1 || whole % 2 === 0 || whole % 3 === 0) && whole >= 1 && whole / fit > 0.94, s = (exact ? whole : fit) / dpr, up = Math.ceil(fit) + 1, N = this.N = exact ? whole : up + (up % 2);
    this.f = N % 2 === 0 ? 2 : N % 3 === 0 ? 3 : 1;   // píxeles de 3D por píxel de consola
    this.VH = isBook ? TH : Math.max(96, Math.min(180, Math.floor((H - 92 - sb) / s) - TH - 4));
    this.s = s; this.hacia = isBook ? [-(TW + 8), 0] : [0, this.VH + 4 + 6 / s];   // dónde queda la pantalla táctil vista desde la de los personajes
    document.body.classList.toggle('book', isBook);
    root.style.setProperty('--s', s + 'px');
    for (const [c, w, h] of [[this.view, TW, this.VH], [this.touch, TW, TH]]) { if (c.width !== w * N || c.height !== h * N) { c.width = w * N; c.height = h * N; } c.style.imageRendering = exact ? 'pixelated' : 'auto'; c.style.width = w * s + 'px'; c.style.height = h * s + 'px'; c.getContext('2d').imageSmoothingEnabled = false; }
    this.setWorld(world, true);
  }

  setWorld(w, force) {
    if (this.world === w && !force) return;
    this.world = w; skin(w.id); this.bx = Math.max(FR + 1, Math.floor((TW - w.W * TILE) / 2));   // a la izquierda siempre cabe la barra mágica
    let s = 77 + w.key * 13; const r = (a = 0, b = 1) => a + ((s = (s * 16807) % 2147483647) / 2147483647) * (b - a);
    for (let i = 0; i < 9; i++) r();
    // táctil: mar abierto con decorado, y encima el pozo
    const [m, a] = canvas(TW, TH), deep = mix(w.sea[1], w.well, 0.5);
    dither(a, 0, 0, TW, TH, [mix(w.sea[0], '#ffffff', 0.12), w.sea[0], w.sea[1], deep], 9);
    a.fillStyle = hex(mix(w.sea[0], '#ffffff', 0.25)); for (let y = 0; y < 190; y++) for (const [x0, q] of [[20, 14], [70, 22], [140, 16], [186, 12]]) for (let x = 0; x < q; x++) if ((x + y) % 2 === 0 && (y < 90 || (x + y) % 4 === 0)) a.fillRect(x0 + x - (y >> 2), y, 1, 1);
    a.drawImage(seabed(w.decor, TW, 150, r), 0, TH - 156);
    a.drawImage(bake(TW, 26, (q) => { for (const [y, c1] of [[8, w.rock[1]], [15, w.rock[0]]]) { q.fillStyle = c1; q.beginPath(); q.moveTo(0, 30); q.lineTo(0, y); for (let x = 0; x <= TW; x += 24) q.quadraticCurveTo(x + 12, y - r(2, 9), x + 24, y); q.lineTo(TW + 30, 30); q.fill(); } }, null), 0, TH - 26);
    this.mbg = m;
    const [t, b] = canvas(TW, TH), x0 = this.bx, x1 = x0 + w.W * TILE; b.drawImage(m, 0, 0);
    b.globalAlpha = 0.62; b.fillStyle = w.well; b.fillRect(x0, 0, x1 - x0, TH); b.globalAlpha = 0.16; b.fillStyle = '#000000'; for (let i = 0; i < w.W; i += 2) b.fillRect(x0 + i * TILE, 0, TILE, TH); b.globalAlpha = 1;
    // paredes de roca, a píxel
    const wall = (side) => { const lim = Math.min(20, side ? TW - x1 : x0); if (lim < 1) return; for (let y = 0; y < TH; y++) { const q = Math.min(lim, I(lim * 0.72 + Math.sin(y * 0.16 + side) * 2 + Math.sin(y * 0.05 + side * 2) * 3)), at = (i, col) => { b.fillStyle = col; b.fillRect(side ? x1 + i : x0 - 1 - i, y, 1, 1); }; for (let i = 0; i < q; i++) at(i, i === 0 || i === q - 1 ? DARK : hex(i === 1 ? mix(w.rock[0], '#ffffff', 0.35) : (y + (i >> 1) * 5) % 23 < 2 ? mix(w.rock[1], DARK, 0.45) : i > q * 0.6 || ((i + y) % 2 && i > q * 0.35) ? w.rock[1] : w.rock[0])); } };
    wall(0); wall(1);
    b.fillStyle = DARK; b.fillRect(x0, BOT, x1 - x0, 4); for (let i = 0; i < w.W; i++) { const x = x0 + i * TILE; b.fillStyle = hex(w.rock[1]); b.fillRect(x + 1, BOT + 1, 18, 3); b.fillStyle = hex(w.rock[0]); b.fillRect(x + 1, BOT + 1, 5, 2); b.fillRect(x + 14, BOT + 1, 5, 2); b.fillStyle = '#e8ffff'; b.fillRect(x + 8, BOT + 1, 4, 1); }
    this.tbg = t;
    [this.vs, this.vg] = canvas(TW, this.VH); [this.ts, this.tg] = canvas(TW, TH);
  }

  px(c) { return this.bx + (c + 0.5) * TILE; }
  py(r) { return BOT - (r + 0.5) * TILE; }
  toBoard(x, y) { return [(x - this.bx) / TILE, (BOT - y) / TILE]; }
  /** El villano pone esa cara un rato. */
  gesto(m, s = 1.6) { this.villano = m; this.villanoT = s; }
  puff(x, y, n, v = 50, cols = ['#ffffff', '#a8f0ff', '#50c0e8']) { for (let i = 0; i < n && this.parts.length < 260; i++) { const a = rand(0, 6.3), q = rand(0.3, 1) * v; this.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, life: rand(0.25, 0.65), c: cols[i % cols.length] }); } }
  pop(s, x, y, size = 20, cols) { this.pops.push({ c: word(s, size, ...(cols || [])), x, y, t: 0 }); }

  /** Dónde está la acción: ahí mira quien esté viendo la partida. */
  mirar(x, y) { this.ve = [x, y]; this.veT = 1.1; }
  /** El punto que mira: la ficha que llevas, lo último que ha pasado o la columna más alta. */
  punto(L, dt) {
    const b = L.held; if (b) this.mirar(this.px(b.c), this.py(L.yOf(b))); else if ((this.veT = (this.veT || 0) - dt) < 0) { let c = 0; const h = L.ground.cols; h.forEach((l, i) => { if (l.length > h[c].length) c = i; }); this.ve = [this.px(c), this.py(h[c].length)]; }
    const q = (this.va ??= [...this.ve]), k = 1 - Math.exp(-dt * 7); q[0] += (this.ve[0] - q[0]) * k; q[1] += (this.ve[1] - q[1]) * k; return [q[0] + this.hacia[0], q[1] + this.hacia[1]];
  }

  onEvent(e, L) {
    if (e.type === 'finish' && e.sent) this.teatro.suceso('lanza', e.sent);   // la jugada entera, no cada puñado que sale
    if (e.type === 'ignite') {
      const ys = e.cells.map((b) => L.yOf(b)); this.mirar(this.px(e.cells[0].c), this.py(ys[0]));
      e.cells.forEach((b, i) => { this.puff(this.px(b.c), this.py(ys[i]), 6, 70); this.rings.push({ x: this.px(b.c), y: this.py(ys[i]), t: 0 }); });
      if (e.boosts > 1) { this.pop('×' + e.boosts, this.px(e.cells.reduce((s, b) => s + b.c, 0) / ys.length), this.py(ys.reduce((a, b) => a + b, 0) / ys.length), Math.min(46, 22 + e.boosts * 4)); }
      if (e.magic) this.pop('×' + (e.magic + 1), this.px(e.cells[0].c), this.py(ys[0]) - 10, Math.min(44, 24 + e.magic * 4), ['#fffff0', '#ffc030', '#9828a0']);
      else for (let i = 0; i < Math.min(14, e.cells.length * 2); i++) { const b = e.cells[i % e.cells.length]; this.gotas.push({ x: this.px(b.c), y: this.py(L.yOf(b)), t: -0.1 - i * 0.035, dx: rand(-30, 30), dy: rand(-46, -8), i }); }   // la energía vuela a la barra
      if (!still) this.shake = Math.min(5, 1 + e.boosts + e.size * 0.04);
    } else if (e.type === 'launch') {
      for (const b of e.blocks) this.puff(this.px(b.c), TOP, 2, 40); this.teatro.lanza(e.blocks.filter((b) => !b.special).map((b) => b.kind)); this.mirar(this.px(e.blocks[0].c), TOP);
    } else if (e.type === 'warn') { this.gesto('alegre', 2.6); this.teatro.suceso('aviso'); if (!still) this.shake = 2; } else if (e.type === 'trick') {
      for (const b of e.cells || []) this.puff(this.px(b.c), this.py(L.yOf(b)), 2, 60, e.trick === 'hielo' ? ['#ffffff', '#88e0ff'] : ['#ffffff', '#ffd850', '#f05060']); this.flash = 0.6; if (!still) this.shake = 6; this.teatro.rayo = 1; this.teatro.suceso('trampa');
    } else if (e.type === 'stuck') this.puff(this.px(e.b.c), this.py(L.yOf(e.b)), 4, 30, ['#ffffff', '#88e0ff']); else if (e.type === 'finish' && e.sent >= 12) this.pop(`¡${e.sent}!`, TW / 2, TOP + 34, 26, ['#ffffff', '#58d8ff', '#1848a0']);
    else if (e.type === 'touchdown') { for (const c of e.cols) this.puff(this.px(c), BOT - 4, 2, 30); if (!still) this.shake = Math.max(this.shake, 2); } else if (e.type === 'dye') for (const b of e.blocks) this.puff(this.px(b.c), this.py(L.yOf(b)), 3, 30, ['#f04078', '#ffb0c0']);
    else if (e.type === 'power') { this.flash = 0.8; this.teatro.suceso('magia'); this.pop('¡MAGIA!', TW / 2 + 5, 112, 44, ['#fffff0', '#ffc030', '#9828a0']); for (let i = 0; i < 60; i++) this.puff(this.bx - 6, 48 + i * 3.4, 1, 90, ORO); }
    else if (e.type === 'powerEnd') { if (e.bonus) this.pop('+' + e.bonus, TW / 2 + 5, 96, 28, ['#fffff0', '#ffc030', '#9828a0']); }
    else if (e.type === 'arm') this.puff(this.px(e.b.c), this.py(L.yOf(e.b)) + 8, 8, 40, ORO);
    else if (e.type === 'rocket') { const x = this.px(e.c); this.estelas.push({ c: e.c, t: 0 }); this.pop('¡Cohete!', Math.max(56, Math.min(TW - 56, x)), 90, 28, ['#ffffff', '#ff9048', '#a01838']); for (let i = 0; i < 9; i++) this.puff(x, BOT - 8 - i * 4, 5, 80, ['#ffffff', '#ffd850', '#ff8038', '#c0c8d8']); this.flash = 0.45; if (!still) this.shake = 6; }
    else if (e.type === 'over') { if (!still) this.shake = 7; }
  }

  /** o: { board, dim, menu, cuento (libro en escena), obra (estado del teatrillo), hud, foe (su pozo), dice (lo que se cuenta), cursor, hint, ready, base(g, f), view(g, alto), touch(g), fade } */
  draw(dt, L, o) {
    this.t += dt; if ((this.villanoT -= dt) < 0) this.villano = null; this.shake *= Math.exp(-dt * 8); this.magia += ((L.active && o.board ? 1 : 0) - this.magia) * (1 - Math.exp(-dt * 5)); this.nivel += ((L.active ? L.active.left / MAGIC_TIME : L.meter) - this.nivel) * (1 - Math.exp(-dt * 9)); this.brillo = Math.max(0, this.brillo - dt * 3); this.flash = Math.max(0, this.flash - dt * 3);
    this.teatro.set(o.cuento); this.teatro.update(dt * (1 - this.magia * 0.4), { ...o.obra, magia: this.magia, duelo: !!o.foe, villano: o.foe && (o.foe.alarm > 0.2 || o.foe.over) ? 'susto' : this.villano, punto: o.board ? this.punto(L, dt) : null, titulo: !!(o.view && o.board) });
    this.menu = !!o.menu; this.duelo = !!o.foe; this.drawView(L, o); this.drawTouch(dt, L, o);
    for (const [out, src, h, base] of [[this.v, this.vs, this.VH, (g) => this.teatro.draw(g, TW, this.VH, this.f)], [this.g, this.ts, TH, o.base]]) {
      out.setTransform(this.N, 0, 0, this.N, 0, 0); base?.(out, this.f); out.drawImage(src, 0, 0);
      if (o.fade > 0) this.turn(out, h, Math.min(1, o.fade));
      if (this.flash > 0.1) { out.globalAlpha = Math.ceil(this.flash * 4) / 5; out.fillStyle = '#ffffff'; out.fillRect(0, 0, TW, h); out.globalAlpha = 1; }
    }
  }

  /** Pasa página: una hoja de papel que se retira hacia la izquierda. */
  turn(g, h, k) {
    const w = I(TW * k * k * (3 - 2 * k)); if (w < 2) return;
    g.fillStyle = '#f8e8c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8b888'; for (let y = 14; y < h - 8; y += 9) g.fillRect(0, y, Math.max(0, w - 22 - ((y * 7) % 30)), 2);
    g.fillStyle = '#fffdf0'; g.fillRect(w - 9, 0, 5, h); g.fillStyle = '#c09868'; g.fillRect(w - 4, 0, 3, h); g.fillStyle = DARK; g.fillRect(w - 1, 0, 1, h); g.globalAlpha = 0.35; g.fillRect(w, 0, 6, h); g.globalAlpha = 1;
  }

  /** Lo que va encima del teatrillo: marcador arriba y la cinta del cuento abajo. */
  drawView(L, o) {
    const g = this.vg, { VH } = this; g.clearRect(0, 0, TW, VH); if (o.foe) this.drawFoe(g, o);
    if (o.hud) this.tira(g, o.hud.text, o.hud.right, o.hud.k); o.view?.(g, VH); if (o.dice) this.cinta(g, o.dice);
  }
  /** Franja del marcador. k: avance de la meta. */
  tira(g, a, b = '', k = null) { panel(g, 0, 0, TW, k === null ? 17 : 21); text(g, a, 6, 6, { out: DARK, low: '#ffe8a0' }); if (b) text(g, b, TW - 6, 6, { col: '#ffffff', low: '#88f0a0', out: DARK, at: 'r' }); if (k !== null) meter(g, 5, 14, TW - 10, 5, Math.max(0, Math.min(1, k)), ['#90f070', '#28a048'], 24); }
  /** Cinta de papel con la frase del cuento; entra desde abajo. */
  cinta(g, { s, quien = 'cuento', edad = 9 }) {
    if (this.teatro.cine) return this.globo(g, s, quien, edad);
    const l = wrap(s, 176), foe = quien === 'foe', h = l.length * 11 + 8, k = still ? 1 : Math.min(1, edad / 0.22), y = I(this.VH - (h + 3) * k), n = Math.max(...l.map((x) => width(x))) + 14, x = I((TW - n) / 2);
    panel(g, x, y, n, h, 'sand'); g.fillStyle = foe ? '#a01838' : quien === 'pista' ? '#1c6078' : '#b08850'; g.fillRect(x + 3, y + 3, 1, h - 6); g.fillRect(x + n - 4, y + 3, 1, h - 6); l.forEach((q, i) => text(g, q, TW / 2, y + 5 + i * 11, { col: foe ? '#a01838' : quien === 'pista' ? '#10485c' : '#403020', at: 'c' }));
  }
  /** Globo de tebeo. En la pantalla apaisada va a su izquierda; en la alta, debajo. Con rabillo si habla ella. */
  globo(g, s, quien, edad) {
    const alta = this.VH > TW, ella = quien === 'cuento' && !this.menu, foe = quien === 'foe'; let l = wrap(s, this.duelo ? 92 : 76), lado = !alta && l.length < 8; if (!lado) l = wrap(s, 170);
    const n = Math.max(...l.map((x) => width(x))) + 14, h = l.length * 11 + 9, k = still ? 1 : Math.min(1, edad / 0.14), x = lado ? 5 : I((TW - n) / 2), y = lado ? (this.duelo ? Math.min(72, this.VH - h - 3) : 28) + I((1 - k) * 5) : this.VH - h - 4 + I((1 - k) * 6), fo = foe ? '#a01838' : quien === 'pista' ? '#e2f4fb' : '#ffffff';
    g.fillStyle = DARK; g.fillRect(x + 2, y, n - 4, h); g.fillRect(x, y + 2, n, h - 4); g.fillRect(x + 1, y + 1, n - 2, h - 2); g.fillStyle = fo; g.fillRect(x + 2, y + 1, n - 4, h - 2); g.fillRect(x + 1, y + 2, n - 2, h - 4);
    if (ella) for (let i = 0; i < 6; i++) { if (lado) { const Y = y + Math.min(h - 10, 12); g.fillStyle = DARK; g.fillRect(x + n - 1 + i, Y - 1 + (i >> 1), 1, 8 - i); g.fillStyle = fo; g.fillRect(x + n - 1 + i, Y + (i >> 1), 1, Math.max(0, 6 - i)); } else { const X = I(Math.max(x + 4, Math.min(x + n - 14, (this.teatro.cine.cara?.[0] ?? TW / 2) - 4))); g.fillStyle = DARK; g.fillRect(X + (i >> 1), y - i, 9 - i, 1); g.fillStyle = fo; g.fillRect(X + 1 + (i >> 1), y - i, Math.max(0, 7 - i), 1); } }
    l.forEach((q, i) => text(g, q, x + n / 2, y + 6 + i * 11, { col: foe ? '#fff0c8' : quien === 'pista' ? '#10485c' : '#5a1c2c', at: 'c' }));
  }
  /** El pozo del rival, en pequeño. */
  drawFoe(g, o) {
    const F = o.foe, n = this.VH > 190 ? 6 : 4, w = F.W * n, h = 11 * n, x = this.teatro.cine && n < 6 ? 6 : TW - w - 5, y = 22;   // con Caperucita en la pantalla apaisada, a la izquierda: la derecha es de ella
    panel(g, x - 3, y - 3, w + 6, h + 6, 'grey'); g.fillStyle = hex(this.world.well); g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    F.full.forEach((f, c) => { if (f > 0 && Math.floor(this.t * 6) % 2) { g.fillStyle = '#f03838'; g.fillRect(x + c * n, y, n, h); } });
    const put = (b, r) => g.drawImage(mini(b.foam ? 'foam' : b.special || b.kind, n), x + b.c * n, I(y + h - (r + 1) * n));
    for (const S of F.all()) S.cols.forEach((l, c) => l.forEach((b, i) => put(b, S.y + S.off[c] + i))); for (const b of F.loose) put(b, b.y); g.restore();
  }

  drawTouch(dt, L, o) {
    const g = this.tg, t = this.t, dx = still ? 0 : I(rand(-1, 1) * this.shake), dy = still ? 0 : I(rand(-1, 1) * this.shake);
    if (o.base) { g.clearRect(0, 0, TW, TH); o.touch?.(g); return; } g.drawImage(o.board ? this.tbg : this.mbg, 0, 0);
    for (const b of this.bub) { b.y -= b.s * dt; if (b.y < 0) { b.y = TH; b.x = rand(0, TW); } g.fillStyle = hex(mix(this.world.sea[0], '#ffffff', 0.55)); const x = I(b.x + Math.sin(t * 2 + b.s) * 2), y = I(b.y); if (b.r === 2) g.fillRect(x, y, 2, 2); else { g.fillRect(x + 1, y, 2, 1); g.fillRect(x + 1, y + 3, 2, 1); g.fillRect(x, y + 1, 1, 2); g.fillRect(x + 3, y + 1, 1, 2); } }
    if (o.board) { g.save(); g.translate(dx, dy); this.well(g, L, o); g.restore(); if (L.ink > 0) this.ink(g, L.ink); if (!o.dim) { this.frasco(g, L, dt); this.gauge(g, L); } }
    if (o.dim) g.drawImage(SHADE, 0, 0);
    this.pops = this.pops.filter((p) => { p.t += dt; if (p.t > 0.9 || o.dim || o.menu) return false; if (p.t > 0.65 && Math.floor(p.t * 30) % 2) return true; const z = p.t < 0.05 ? 0.5 : p.t < 0.1 ? 1.5 : 1, w = I(p.c.width * z), h = I(p.c.height * z); g.drawImage(p.c, I(Math.max(2, Math.min(TW - w - 2, p.x - w / 2))), I(Math.max(TOP, p.y - h / 2 - p.t * 16)), w, h); return true; });
    o.touch?.(g);
    if (o.ready) { const c = word(o.ready, 34); g.drawImage(c, I((TW - c.width) / 2), 116); }
  }

  /** Tinta del pulpo: manchas que resbalan y se deshacen al final. */
  ink(g, left) {
    const age = 6.5 - left, k = Math.min(1, age * 5);
    [[34, 90, 34], [96, 120, 40], [158, 96, 34], [60, 178, 36], [130, 188, 38]].forEach(([x, y, r], i) => { const c = left < 1.2 ? BLOT[1] : BLOT[0], n = I(r * 2 * k); g.drawImage(c, I(x - n / 2 + Math.sin(this.t + i * 2) * 3), I(y - n / 2 + age * (3 + i % 3)), n, n); });
  }

  /** Franja de arriba: los puntos y, a la derecha, la cadena, la magia o la marea. */
  gauge(g, L) {
    const M = L.active, bl = Math.floor(this.t * 6) % 2; panel(g, 0, 0, TW, 30, M ? (bl ? 'gold' : 'red') : 'sea');
    text(g, String(L.score).padStart(7, '0'), 7, 8, { k: 2, out: DARK, col: '#ffffff', low: M ? '#fff080' : '#ffd848' });
    const best = Math.max(0, ...L.rafts.map((r) => r.boosts)), two = (a, b, col) => { text(g, a, TW - 7, 6, { out: DARK, col, at: 'r' }); text(g, b, TW - 7, 18, { out: DARK, col: '#ffffff', low: '#ffd848', at: 'r' }); };
    if (M) two('MAGIA', '×' + (M.n + 1), '#fffff0'); else if (best > 1) two('CADENA', '×' + best, '#88d8f8'); else if (L.world.tide) two('MAREA', L.tide > 0 ? 'Ligera' : 'Pesada', L.tide > 0 ? '#90f8a0' : '#ff9890'); else two('NIVEL', String(L.level), '#88d8f8');
    g.fillStyle = hex(mix(this.world.sea[0], '#ffffff', 0.7)); for (let x = 0; x < TW; x++) g.fillRect(x, 30 + I(Math.sin(x * 0.2 + this.t * 4) * 0.8 + 0.8), 1, 1);
  }

  /** La barra mágica: un tubo de cristal junto al pozo que se llena juntando fichas. */
  frasco(g, L, dt) {
    const x = this.bx - FR - 1, y0 = 50, y1 = BOT - 5, w = FR, t = this.t, M = L.active, k = Math.max(0, Math.min(1, this.nivel)), h = y1 - y0, top = I(y1 - h * k), hot = !M && k > 0.8, bl = Math.floor(t * (M ? 10 : 6)) % 2;
    g.fillStyle = DARK; g.fillRect(x, y0 - 3, w, h + 9); g.fillStyle = hot && bl ? '#604070' : '#241c48'; g.fillRect(x + 1, y0 - 1, w - 2, h + 1);
    for (let y = top; y < y1; y++) { const q = (y1 - y) / h, c = M ? ARCO[Math.floor(y / 7 + t * 14) % ARCO.length] : hot && bl ? '#fff4b0' : (y & 1 && q * 4 % 1 > 0.6) ? LLENO[Math.min(3, Math.floor(q * 4) + 1)] : LLENO[Math.min(3, Math.floor(q * 4))]; g.fillStyle = c; g.fillRect(x + 1, y, w - 2, 1); }
    if (k > 0.01) { g.fillStyle = '#ffffff'; for (let i = 0; i < w - 2; i++) g.fillRect(x + 1 + i, top + I(Math.sin(t * 7 + i) * 0.9), 1, 1); for (let i = 0; i < 6; i++) { const y = y1 - ((t * (14 + i * 5) + i * 37) % h); if (y > top + 3) g.fillRect(x + 3 + (i * 5) % (w - 6), I(y), i % 2 ? 2 : 1, i % 2 ? 2 : 1); } }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 2, y0, 1, h); g.fillStyle = 'rgba(0,0,30,.35)'; g.fillRect(x + w - 2, y0, 1, h); g.fillStyle = '#e8b040'; for (const q of [0.25, 0.5, 0.75]) { g.fillRect(x + 1, I(y1 - h * q), 3, 1); g.fillRect(x + w - 4, I(y1 - h * q), 3, 1); }
    for (const [a, b] of [[y0 - 5, 5], [y1, 7]]) { g.fillStyle = DARK; g.fillRect(x - 1, a, w + 1, b); g.fillStyle = '#e8b040'; g.fillRect(x, a + 1, w - 1, b - 2); g.fillStyle = '#fff0a0'; g.fillRect(x, a + 1, w - 1, 1); }
    // la estrella que se enciende
    const c = STAR[M || (hot && bl) || this.brillo > 0 ? 1 : 0], z = M ? 1 + Math.sin(t * 12) * 0.12 : 1 + this.brillo * 0.25, n = I(15 * z); g.drawImage(c, I(x + w / 2 - n / 2), I(39 - n / 2), n, n);
    this.gotas = this.gotas.filter((q) => { q.t += dt * 1.9; if (q.t < 0) return true; if (q.t >= 1) { this.brillo = 1; return false; } const e = q.t * q.t * (3 - 2 * q.t), X = q.x + (x + w / 2 - q.x) * e + q.dx * Math.sin(Math.PI * q.t), Y = q.y + (Math.max(y0, top) - q.y) * e + q.dy * Math.sin(Math.PI * q.t), m = q.i % 3 ? 2 : 3; g.fillStyle = ORO[q.i % 3]; g.fillRect(I(X), I(Y), m, m); g.fillStyle = '#ffffff'; g.fillRect(I(X), I(Y), 1, 1); return true; });
  }

  /** La barra sola, para la ayuda. */
  muestra(g, x, y) { const k = (this.t * 0.22) % 1.3, M = k > 1; g.save(); g.beginPath(); g.rect(58, 30, 76, 76); g.clip(); g.fillStyle = DARK; g.fillRect(x, y + 14, 13, 56); g.fillStyle = '#241c48'; g.fillRect(x + 1, y + 15, 11, 54); const h = Math.round(54 * (M ? 1 - (k - 1) / 0.3 : k)); for (let i = 0; i < h; i++) { g.fillStyle = M ? ARCO[Math.floor(i / 7 + this.t * 14) % 6] : LLENO[Math.min(3, Math.floor((i / 54) * 4))]; g.fillRect(x + 1, y + 69 - i, 11, 1); } g.drawImage(STAR[M ? 1 : 0], x - 1, y); g.restore(); }

  well(g, L, o) {
    const x0 = this.bx, t = this.t, tick = Math.floor(t * 12), top = o.dim ? 0 : TOP - 1;
    g.save(); g.beginPath(); g.rect(x0, top, L.W * TILE, BOT - top); g.clip();
    L.full.forEach((f, c) => { const n = L.ground.cols[c].length; if (f > 0 || n >= 9) { const x = x0 + c * TILE, hot = f > 0 && Math.floor(t * (4 + f * 2)) % 2; g.fillStyle = f > 0 ? '#e02838' : '#e08038'; for (let y = top; y < BOT; y++) for (let i = (y % 2) + (hot ? 0 : 0); i < TILE; i += hot ? 1 : 2) g.fillRect(x + i, y, 1, 1); } });
    if (this.magia > 0.03) { // la magia: cielo de estrellas que suben despacio por el pozo
      g.globalAlpha = Math.ceil(this.magia * 4) / 4 * 0.6; g.fillStyle = '#40207c'; g.fillRect(x0, top, L.W * TILE, BOT - top); g.globalAlpha = 1; const wd = L.W * TILE, ht = BOT - top;
      for (let i = 0; i < 46 * this.magia; i++) { const y = BOT - ((t * (9 + (i % 5) * 7) + i * 53) % ht), x = x0 + ((i * 71) % wd) + I(Math.sin(t + i) * 3), z = i % 7 === 0 ? 2 : 1; if (Math.sin(t * 4 + i * 1.9) < -0.5) continue; g.fillStyle = i % 3 ? '#ffe890' : i % 2 ? '#ffffff' : '#ff98e0'; g.fillRect(x, I(y), z, z); if (z > 1) { g.fillRect(x - 2, I(y), 6, 1); g.fillRect(x, I(y) - 2, 1, 6); } }
    }
    this.estelas = this.estelas.filter((q) => { q.t += dt60; if (q.t > 0.9) return false; const x = x0 + q.c * TILE, a = 1 - q.t / 0.9; for (let y = top; y < BOT; y += 2) { const w2 = I(9 * a + Math.sin(y * 0.4 + t * 30) * 2); if (w2 < 1 || ((y >> 1) + tick) % 4 === 0 && a < 0.6) continue; g.fillStyle = a > 0.75 ? '#ffffff' : a > 0.5 ? '#ffe070' : a > 0.25 ? '#ff9040' : '#a8a0b8'; g.fillRect(x + 10 - w2, y, w2 * 2, 2); } return true; });
    if (L.rush > 0) for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? '#ffd080' : '#ffffff'; g.fillRect(x0 + ((i * 47) % (L.W * TILE)), top + ((t * 420 + i * 61) % (BOT - top)), 1, 16); }
    // chorros
    for (const R of L.rafts) for (let c = 0; c < L.W; c++) {
      const i = R.cols[c].findIndex((b) => b.foam); if (i < 0 || R.v < 0) continue;
      const x = x0 + c * TILE + 10, y = I(BOT - (R.y + R.off[c] + i) * TILE), n = Math.min(BOT - y, I(14 + R.v * (R.fly ? 14 : 7))), F = R.fly ? ['#ffffff', '#ffe070', '#ff80c8'] : ['#ffffff', '#a8f0ff', '#40a8e0'];
      for (let j = 0; j < n; j += 2) { const k = j / n, w = I(8 - k * 4) + (((j >> 1) + tick) % 3 === 0 ? 1 : 0); if (k > 0.6 && ((j >> 1) + tick) % 2) continue; g.fillStyle = F[k < 0.25 ? 0 : k < 0.55 ? 1 : 2]; g.fillRect(x - w, y + j, w * 2, 2); if (k < 0.5) { g.fillStyle = '#ffffff'; g.fillRect(x - 2, y + j, 4, 2); } }
    }
    const put = (b, r, mood) => { let x = x0 + (b.c + b.dx) * TILE; const y = BOT - (r + 1 + b.dy) * TILE; if (b.foam > 0 && b.foam < 0.6) x += (tick % 2) * 2 - 1; g.drawImage(tile(b.foam > 0 ? 'foam' : b.special || b.kind, b.foam > 0 ? 0 : mood), I(x), I(y)); if (b.special && !(b.foam > 0)) { const arm = b.armed > L.t; if (arm) { frame(g, I(x), I(y), tick % 2 ? '#ffffff' : '#ff5030', 1); for (let i = 0; i < 5; i++) { g.fillStyle = ORO[(i + tick) % 3]; g.fillRect(I(x) + 9 + ((i * 7 + tick * 3) % 9) - 4, I(y) + 17 + ((i * 5 + tick) % 6), 2, 2); } } else if (tick % 8 < 4) frame(g, I(x), I(y), '#ffffff'); } if (b.ice > 0) g.drawImage(FROST, I(x) + (b.ice < 1 ? (tick % 2) * 2 - 1 : 0), I(y)); };
    const wink = (b) => ((t + b.id * 0.73) % 4.3 < 0.13 ? 1 : 0);
    L.ground.cols.forEach((l, c) => l.forEach((b, i) => put(b, i, L.full[c] > 0 || l.length >= 10 ? 2 : wink(b)))); for (const b of L.loose) put(b, b.y, wink(b));
    for (const R of L.rafts) R.cols.forEach((l, c) => l.forEach((b, i) => put(b, R.y + R.off[c] + i, R.v > 0 ? 3 : 0)));
    if (L.held) { const b = L.held, r = L.yOf(b); put(b, r, 3); frame(g, I(x0 + (b.c + b.dx) * TILE), I(BOT - (r + 1 + b.dy) * TILE), tick % 2 ? '#ffffff' : '#ffe040', 1); }
    this.rings = this.rings.filter((r) => { r.t += dt60; const k = Math.floor(r.t * 24); if (k > 5) return false; const n = 4 + k * 4; g.fillStyle = k < 2 ? '#ffffff' : k < 4 ? '#fff080' : '#58d8ff'; const x = I(r.x), y = I(r.y), z = Math.max(1, 5 - k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) g.fillRect(I(x + a * n - z / 2), I(y + b * n - z / 2), z, z); return true; });
    g.restore();
    for (const p of this.parts) { p.t += dt60; p.vy -= 40 * dt60; p.x += p.vx * dt60; p.y += p.vy * dt60; const z = p.t < p.life * 0.5 ? 2 : 1; g.fillStyle = p.c; g.fillRect(I(p.x), I(p.y), z, z); } this.parts = this.parts.filter((p) => p.t < p.life);
    if (o.hint?.S.cols[o.hint.c]?.[o.hint.i]) { const m = o.hint, b0 = m.S.y + m.S.off[m.c], k = (t * 0.8) % 1, e = k < 0.2 ? 0 : k > 0.8 ? 1 : (k - 0.2) / 0.6, x = x0 + m.c * TILE; frame(g, x, I(BOT - (b0 + m.i + 1) * TILE), tick % 4 < 2 ? '#ffffff' : '#ffe040', 1); g.drawImage(HAND, x + 8, I(BOT - (b0 + m.i + (m.j - m.i) * e + 0.6) * TILE)); }
    if (o.cursor) frame(g, x0 + o.cursor.c * TILE, I(BOT - (o.cursor.y + 1) * TILE), '#ffffff', 1);
  }
}
const dt60 = 1 / 60, ORO = ['#ffffff', '#ffe070', '#ffb030'], LLENO = ['#8048d8', '#d048b8', '#ff7868', '#ffc838'], ARCO = ['#ff6888', '#ffa048', '#ffe858', '#80f080', '#60d0ff', '#b080ff'];
const STAR = ['#706088', '#ffe040'].map((c, i) => bake(15, 15, (g) => { g.translate(7.5, 7.8); g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, q = k % 2 ? 3 : 6.6; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); g.fillStyle = i ? '#fffff0' : '#a898c0'; g.fillRect(-2, -3, 2, 2); }, DARK));
function frame(g, x, y, c, o = 0) { const n = TILE + o * 2; x -= o; y -= o; g.fillStyle = c; for (const [a, b, w, h] of [[0, 0, 7, 2], [0, 0, 2, 7], [n - 7, 0, 7, 2], [n - 2, 0, 2, 7], [0, n - 2, 7, 2], [0, n - 7, 2, 7], [n - 7, n - 2, 7, 2], [n - 2, n - 7, 2, 7]]) g.fillRect(x + a, y + b, w, h); }
const [SHADE, sg] = canvas(TW, TH); sg.fillStyle = DARK; for (let y = 0; y < TH; y++) for (let x = y % 2; x < TW; x += 2) sg.fillRect(x, y, 1, 1);
const FROST = (() => { const [c, g] = canvas(TILE, TILE); g.globalAlpha = 0.55; g.fillStyle = '#b8f0ff'; g.fillRect(1, 1, 18, 18); g.globalAlpha = 1; g.fillStyle = '#ffffff'; for (const [x, y, w, h] of [[1, 1, 18, 1], [1, 1, 1, 18], [4, 4, 5, 1], [4, 4, 1, 5], [12, 14, 3, 1], [14, 12, 1, 3]]) g.fillRect(x, y, w, h); g.fillStyle = '#3890d0'; g.fillRect(1, 18, 18, 1); g.fillRect(18, 1, 1, 18); return c; })();
const BLOT = [0, 1].map((half) => { const c = bake(80, 80, (g) => { g.fillStyle = '#181028'; for (const [x, y, r] of [[40, 40, 30], [16, 34, 11], [64, 28, 13], [58, 62, 12], [26, 64, 9], [36, 10, 7], [8, 56, 4], [74, 52, 5], [48, 76, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#483868'; g.beginPath(); g.ellipse(30, 26, 9, 5, -0.6, 0, 7); g.fill(); }), g = c.getContext('2d'); if (half) for (let y = 0; y < 80; y++) for (let x = y % 2; x < 80; x += 2) g.clearRect(x, y, 1, 1); return c; });
const HAND = bake(18, 20, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = DARK; g.lineWidth = 2; const p = new Path2D('M5 9V3Q6.5 1 8 3V9L13 10Q16 11 15 14L13 18H6L2 13Q2 10 5 11Z'); g.stroke(p); g.fill(p); }, DARK);
