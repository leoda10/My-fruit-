// Las dos pantallas. «vista»: la superficie, con Nilo y el marcador. «táctil»: el pozo, donde se juega.
import { TILE, DARK, canvas, bake, hex, mix, dither, text, width, word, wrap, panel, meter, tile, loose, mini, skin } from './pixel.js';
import { nilo, villain, cloud, land, seabed, hall } from './art.js';

export const TW = 192, TH = 256, TOP = 32, BOT = 252;
const rand = (a, b) => a + Math.random() * (b - a), I = Math.round;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Scene {
  constructor(view, touch) {
    Object.assign(this, { view, touch, v: view.getContext('2d'), g: touch.getContext('2d'), VH: 128, world: null });
    this.reset(); this.t = 0;
    this.bub = Array.from({ length: 14 }, () => ({ x: rand(0, TW), y: rand(0, TH), s: rand(8, 26), r: Math.random() < 0.4 ? 3 : 2 }));
  }
  reset() { this.parts = []; this.fly = []; this.pops = []; this.rings = []; this.mood = this.foeMood = 'calma'; this.moodT = this.foeT = 0; this.shake = 0; this.flash = 0; }

  /** Elige pantallas apiladas o en libro. Si el aumento entero desperdicia sitio, amplía de más y deja que el navegador reduzca: así todos los píxeles miden igual. */
  layout(world) {
    const W = innerWidth, H = innerHeight, dpr = Math.min(4, devicePixelRatio || 1), root = document.documentElement, sb = parseFloat(getComputedStyle(root).getPropertyValue('--sb')) || 0;
    const book = Math.min((W - 220) / 392, (H - 44) / TH), pile = Math.min((W - 4) / TW, (H - 92 - sb) / (TH + 104)), isBook = book >= pile;
    const fit = Math.max(0.5, dpr * Math.max(book, pile)), whole = Math.floor(fit), exact = whole >= 1 && whole / fit > 0.94, s = (exact ? whole : fit) / dpr, N = this.N = exact ? whole : Math.ceil(fit) + 1;
    this.VH = isBook ? TH : Math.max(96, Math.min(180, Math.floor((H - 92 - sb) / s) - TH - 4));
    this.s = s;
    document.body.classList.toggle('book', isBook);
    root.style.setProperty('--s', s + 'px');
    for (const [c, w, h] of [[this.view, TW, this.VH], [this.touch, TW, TH]]) { if (c.width !== w * N || c.height !== h * N) { c.width = w * N; c.height = h * N; } c.style.imageRendering = exact ? 'pixelated' : 'auto'; c.style.width = w * s + 'px'; c.style.height = h * s + 'px'; c.getContext('2d').imageSmoothingEnabled = false; }
    this.setWorld(world, true);
  }

  setWorld(w, force) {
    if (this.world === w && !force) return;
    this.world = w; skin(w.id); this.bx = Math.floor((TW - w.W * TILE) / 2);
    let s = 77 + w.key * 13; const r = (a = 0, b = 1) => a + ((s = (s * 16807) % 2147483647) / 2147483647) * (b - a);
    for (let i = 0; i < 9; i++) r();
    // vista: cielo, astro, tierra y mar
    const VH = this.VH, hz = VH - (VH > 190 ? 88 : 38), [c, g] = canvas(TW, VH), night = w.decor === 'arcos' || w.decor === 'libros';
    dither(g, 0, 0, TW, hz, w.sky, 8);
    if (night) for (let i = 0; i < 40; i++) { g.fillStyle = i % 4 ? '#c8c8f8' : '#ffffff'; g.fillRect(I(r(0, TW)), I(r(0, hz - 20)), 1, 1); }
    g.drawImage(bake(48, 48, (q) => { q.fillStyle = mix(w.sky[1], '#ffffff', 0.35); q.beginPath(); q.arc(24, 24, 22, 0, 7); q.fill(); q.fillStyle = night ? '#f8f0ff' : '#fff8c8'; q.beginPath(); q.arc(24, 24, 16, 0, 7); q.fill(); if (night) { q.fillStyle = '#c8b8e8'; for (const [x, y, z] of [[18, 18, 4], [30, 26, 3], [20, 31, 2.4]]) { q.beginPath(); q.arc(x, y, z, 0, 7); q.fill(); } } }), 20, hz - 62);
    g.drawImage(land(w.decor), 50, hz - 66);
    dither(g, 0, hz, TW, VH - hz, [mix(w.sea[0], '#ffffff', 0.3), w.sea[0], w.sea[1]], 6);
    this.vbg = c; this.hz = hz;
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
    const wall = (side) => { const lim = Math.max(5, Math.min(20, x0)); for (let y = 0; y < TH; y++) { const q = Math.min(lim, I(lim * 0.72 + Math.sin(y * 0.16 + side) * 2 + Math.sin(y * 0.05 + side * 2) * 3)), at = (i, col) => { b.fillStyle = col; b.fillRect(side ? x1 + i : x0 - 1 - i, y, 1, 1); }; for (let i = 0; i < q; i++) at(i, i === 0 || i === q - 1 ? DARK : hex(i === 1 ? mix(w.rock[0], '#ffffff', 0.35) : (y + (i >> 1) * 5) % 23 < 2 ? mix(w.rock[1], DARK, 0.45) : i > q * 0.6 || ((i + y) % 2 && i > q * 0.35) ? w.rock[1] : w.rock[0])); } };
    wall(0); wall(1);
    b.fillStyle = DARK; b.fillRect(x0, BOT, x1 - x0, 4); for (let i = 0; i < w.W; i++) { const x = x0 + i * TILE; b.fillStyle = hex(w.rock[1]); b.fillRect(x + 1, BOT + 1, 18, 3); b.fillStyle = hex(w.rock[0]); b.fillRect(x + 1, BOT + 1, 5, 2); b.fillRect(x + 14, BOT + 1, 5, 2); b.fillStyle = '#e8ffff'; b.fillRect(x + 8, BOT + 1, 4, 1); }
    this.tbg = t;
    [this.vs, this.vg] = canvas(TW, VH); [this.ts, this.tg] = canvas(TW, TH);
  }

  px(c) { return this.bx + (c + 0.5) * TILE; }
  py(r) { return BOT - (r + 0.5) * TILE; }
  toBoard(x, y) { return [(x - this.bx) / TILE, (BOT - y) / TILE]; }
  feel(m, s = 1.4) { this.mood = m; this.moodT = s; }
  foeFeel(m, s = 1.6) { this.foeMood = m; this.foeT = s; }
  puff(x, y, n, v = 50, cols = ['#ffffff', '#a8f0ff', '#50c0e8']) { for (let i = 0; i < n && this.parts.length < 260; i++) { const a = rand(0, 6.3), q = rand(0.3, 1) * v; this.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, life: rand(0.25, 0.65), c: cols[i % cols.length] }); } }
  pop(s, x, y, size = 20, cols) { this.pops.push({ c: word(s, size, ...(cols || [])), x, y, t: 0 }); }

  onEvent(e, L) {
    if (e.type === 'ignite') {
      const ys = e.cells.map((b) => L.yOf(b));
      e.cells.forEach((b, i) => { this.puff(this.px(b.c), this.py(ys[i]), 6, 70); this.rings.push({ x: this.px(b.c), y: this.py(ys[i]), t: 0 }); });
      if (e.boosts > 1) { this.pop('×' + e.boosts, this.px(e.cells.reduce((s, b) => s + b.c, 0) / ys.length), this.py(ys.reduce((a, b) => a + b, 0) / ys.length), Math.min(46, 22 + e.boosts * 4)); this.feel('alegre', 1.2); }
      if (!still) this.shake = Math.min(5, 1 + e.boosts + e.size * 0.04);
    } else if (e.type === 'launch') {
      for (const b of e.blocks) { this.puff(this.px(b.c), TOP, 2, 40); if (this.fly.length < 40) this.fly.push({ k: b.foam ? 'foam' : b.special || b.kind, x: this.px(b.c), vx: rand(-34, 34), y: this.hz + 14, vy: -Math.sqrt(2 * 190 * (this.hz * rand(0.35, 0.8))), r: rand(0, 4) }); }
      if (e.raft.sent >= 10) this.feel('alegre');
    } else if (e.type === 'warn') { this.foeFeel('alegre', 2.6); if (!still) this.shake = 2; } else if (e.type === 'trick') {
      for (const b of e.cells || []) this.puff(this.px(b.c), this.py(L.yOf(b)), 2, 60, e.trick === 'hielo' ? ['#ffffff', '#88e0ff'] : ['#ffffff', '#ffd850', '#f05060']); this.flash = 0.6; if (!still) this.shake = 6; this.feel('susto', 1.4);
    } else if (e.type === 'stuck') this.puff(this.px(e.b.c), this.py(L.yOf(e.b)), 4, 30, ['#ffffff', '#88e0ff']); else if (e.type === 'finish' && e.sent >= 12) this.pop(`¡${e.sent}!`, TW / 2, TOP + 34, 26, ['#ffffff', '#58d8ff', '#1848a0']);
    else if (e.type === 'touchdown') { for (const c of e.cols) this.puff(this.px(c), BOT - 4, 2, 30); if (!still) this.shake = Math.max(this.shake, 2); } else if (e.type === 'dye') for (const b of e.blocks) this.puff(this.px(b.c), this.py(L.yOf(b)), 3, 30, ['#f04078', '#ffb0c0']);
    else if (e.type === 'power') { this.flash = 1; this.feel('alegre', 2); } else if (e.type === 'over') { this.feel('susto', 99); if (!still) this.shake = 7; }
  }

  /** o: { board, dim, menu, hall, hud, foe (su pozo), who (villano), talk: { who, s }, cursor, hint, ready, view(g), touch(g), fade } */
  draw(dt, L, o) {
    this.t += dt; if ((this.moodT -= dt) < 0) this.mood = L.alarm > 0.25 && o.board ? 'susto' : 'calma';
    if ((this.foeT -= dt) < 0) this.foeMood = o.foe && (o.foe.alarm > 0.2 || o.foe.over) ? 'susto' : 'calma';
    this.shake *= Math.exp(-dt * 8); this.flash = Math.max(0, this.flash - dt * 3);
    this.drawView(dt, L, o); this.drawTouch(dt, L, o);
    for (const [out, src, h] of [[this.v, this.vs, this.VH], [this.g, this.ts, TH]]) {
      out.setTransform(this.N, 0, 0, this.N, 0, 0); out.drawImage(src, 0, 0);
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

  drawView(dt, L, o) {
    const g = this.vg, { VH, hz, t, world: w } = this, big = VH > 190, tick = Math.floor(t * 8);
    if (o.hall) { this.library(g, o); return; }
    g.drawImage(this.vbg, 0, 0);
    const cc = mix(w.sky[1], '#ffffff', 0.7); [[0, 0.12, 46, 5], [90, 0.26, 34, 3.4], [150, 0.06, 28, 2.4]].forEach(([x, y, n, s]) => g.drawImage(cloud(n, cc), I(((x + (still ? 0 : t * s)) % (TW + 60)) - 50), I(22 + hz * y * 1.4)));
    // olas: guiones que se desplazan
    for (let r = 0; r * 6 < VH - hz - 2; r++) { g.fillStyle = hex(mix(w.sea[0], '#ffffff', Math.max(0.12, 0.65 - r * 0.09))); for (let i = 0; i < 7; i++) g.fillRect(I(((i * 31 + r * 13 + (r % 2 ? 1 : -1) * t * (4 + r * 2)) % 210 + 210) % 210) - 10, hz + 1 + r * 6, 5 + r * 2, 1); }
    this.fly = this.fly.filter((f) => { f.vy += 190 * dt; f.y += f.vy * dt; f.x += f.vx * dt; if (f.y > hz + 16 && f.vy > 0) return false; g.save(); g.translate(I(f.x), I(f.y)); g.rotate((Math.floor(f.r + t * 5) % 4) * Math.PI / 2); g.drawImage(loose(f.k), -9, -9); g.restore(); if (f.y > hz + 4) { g.fillStyle = '#ffffff'; for (let i = -2; i < 3; i++) g.fillRect(I(f.x) + i * 4, hz + 12 - Math.abs(i) * -1 - (tick % 3), 2, 3); } return true; });
    const nh = big ? 116 : Math.min(94, VH - (o.hud || !o.menu ? 34 : 50)), bob = still ? 0 : I(Math.sin(t * 1.8) * 1.5), hop = this.mood === 'alegre' ? (tick % 2) * 2 : 0, sp = nilo(nh, this.mood, t % 3.6 < 0.14, w.id), nx = o.nx ?? (big ? -6 : -4);
    g.drawImage(sp, nx, VH - nh + 2 + bob - hop);
    if (o.foe) this.drawFoe(g, o, big); else if (o.who) { const n = big ? 102 : Math.min(86, VH - 34), a = this.foeMood === 'alegre' && !still ? (tick % 2) * 2 - 1 : 0; g.drawImage(villain(n, o.who, this.foeMood, t % 4.1 < 0.14), TW - n + (big ? 2 : 6) + a, VH - n + 6 + (still ? 0 : I(Math.sin(t * 1.4 + 2) * 1.6))); }
    // cresta delante de la barca
    for (let x = 0; x < TW; x++) { const y = VH - 5 + I(Math.sin(x * 0.11 + t * 2.4) * 1.6); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); g.fillStyle = hex(w.sea[0]); g.fillRect(x, y + 1, 1, VH - y); }
    if (o.hud) {
      const h = o.hud; panel(g, 0, 0, TW, 18); text(g, 'PUNTOS', 6, 6, { col: '#88d8f8', out: DARK }); text(g, String(L.score).padStart(7, '0'), 48, 6, { col: '#ffffff', low: '#ffd848', out: DARK }); text(g, h.right || '', TW - 6, 6, { col: '#ffffff', low: '#88f0a0', out: DARK, at: 'r' });
      panel(g, 0, 19, o.foe ? width(h.text) + 12 : TW, h.k === null ? 16 : 24); text(g, h.text, 6, 24, { out: DARK }); if (h.k !== null) meter(g, 6, 34, TW - 12, 6, Math.min(1, h.k), ['#90f070', '#28a048'], 24);
    }
    if (o.talk) this.bubble(g, o, big);
    o.view?.(g, VH);
  }

  /** Bocadillo de Nilo (a la izquierda) o del villano (a la derecha). */
  bubble(g, o, big) {
    const foe = o.talk.who === 'foe', duel = !!o.foe, wd = big ? (duel ? 176 - o.foe.W * 8 : 150) : duel ? 88 : 108, x = foe || duel ? (big ? 6 : 3) : big ? 26 : TW - wd - 3, l = wrap(o.talk.s, wd - 11), hh = l.length * 11 + 8, y = Math.max(20, big ? 52 : Math.min(46, this.VH - hh - 2));
    panel(g, x, y, wd, hh, 'sand'); const side = !big && (foe || !duel), tx = side ? (foe ? x + wd - 1 : x - 3) : foe ? x + wd - 40 : x + 28, ty = side ? y + Math.min(hh - 12, 26) : y + hh;
    g.fillStyle = DARK; g.fillRect(tx, ty, side ? 4 : 7, side ? 5 : 4); g.fillStyle = '#fff0c8'; g.fillRect(tx + (side ? (foe ? -1 : 1) : 1), ty + (side ? 1 : -1), side ? 4 : 5, side ? 3 : 4);
    l.forEach((s, i) => text(g, s, x + 6, y + 5 + i * 11, { col: foe ? '#a01838' : '#403020' }));
  }

  /** La sala de lectura, con Nilo leyendo. */
  library(g, o) {
    const { VH, t } = this, big = VH > 190, n = o.nh ?? (big ? 116 : Math.min(92, VH - 26));
    g.drawImage(hall(TW, VH), 0, 0);
    for (let i = 0; i < 9; i++) { const y = VH - ((t * (6 + i * 1.7) + i * 37) % (VH + 10)); g.fillStyle = '#90e8f0'; g.fillRect(I(12 + i * 21 + Math.sin(t + i) * 3), I(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    if (n) g.drawImage(nilo(n, this.mood === 'susto' ? 'calma' : this.mood, t % 3.6 < 0.14, 'biblioteca'), o.nx ?? 0, VH - n + 3 + (still ? 0 : I(Math.sin(t * 1.5) * 1.4)));
    o.view?.(g, VH);
  }

  drawFoe(g, o, big) {
    const F = o.foe, n = big ? 8 : 6, w = F.W * n, h = 11 * n, x = TW - w - 5, y = big ? 44 : 23, rh = big ? 104 : 72;
    panel(g, x - 3, y - 3, w + 6, h + 6, 'grey'); g.fillStyle = hex(this.world.well); g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    F.full.forEach((f, c) => { if (f > 0 && Math.floor(this.t * 6) % 2) { g.fillStyle = '#f03838'; g.fillRect(x + c * n, y, n, h); } });
    const put = (b, r) => g.drawImage(mini(b.foam ? 'foam' : b.special || b.kind, n), x + b.c * n, I(y + h - (r + 1) * n));
    for (const S of F.all()) S.cols.forEach((l, c) => l.forEach((b, i) => put(b, S.y + S.off[c] + i))); for (const b of F.loose) put(b, b.y);
    g.restore();
    g.drawImage(villain(rh, o.who, this.foeMood, this.t % 4.1 < 0.14), big ? TW - rh + 2 : Math.min(x - rh + 5, 74), this.VH - rh + 5 + (Math.floor(this.t * 2) % 2));
  }

  drawTouch(dt, L, o) {
    const g = this.tg, t = this.t, dx = still ? 0 : I(rand(-1, 1) * this.shake), dy = still ? 0 : I(rand(-1, 1) * this.shake);
    g.drawImage(o.board ? this.tbg : this.mbg, 0, 0);
    for (const b of this.bub) { b.y -= b.s * dt; if (b.y < 0) { b.y = TH; b.x = rand(0, TW); } g.fillStyle = hex(mix(this.world.sea[0], '#ffffff', 0.55)); const x = I(b.x + Math.sin(t * 2 + b.s) * 2), y = I(b.y); if (b.r === 2) g.fillRect(x, y, 2, 2); else { g.fillRect(x + 1, y, 2, 1); g.fillRect(x + 1, y + 3, 2, 1); g.fillRect(x, y + 1, 1, 2); g.fillRect(x + 3, y + 1, 1, 2); } }
    if (o.board) { g.save(); g.translate(dx, dy); this.well(g, L, o); g.restore(); if (L.ink > 0) this.ink(g, L.ink); if (!o.dim) this.gauge(g, L); }
    if (o.dim) g.drawImage(SHADE, 0, 0);
    this.pops = this.pops.filter((p) => { p.t += dt; if (p.t > 0.9 || o.dim || o.menu) return false; if (p.t > 0.65 && Math.floor(p.t * 30) % 2) return true; const z = p.t < 0.05 ? 0.5 : p.t < 0.1 ? 1.5 : 1, w = I(p.c.width * z), h = I(p.c.height * z); g.drawImage(p.c, I(Math.max(2, Math.min(TW - w - 2, p.x - w / 2))), I(Math.max(TOP, p.y - h / 2 - p.t * 16)), w, h); return true; });
    o.touch?.(g);
    if (o.ready) { const c = word(o.ready, 34); g.drawImage(c, I((TW - c.width) / 2), 116); }
  }

  /** Tinta del capitán Nemo: manchas que resbalan y se deshacen al final. */
  ink(g, left) {
    const age = 6.5 - left, k = Math.min(1, age * 5);
    [[34, 90, 34], [96, 120, 40], [158, 96, 34], [60, 178, 36], [130, 188, 38]].forEach(([x, y, r], i) => { const c = left < 1.2 ? BLOT[1] : BLOT[0], n = I(r * 2 * k); g.drawImage(c, I(x - n / 2 + Math.sin(this.t + i * 2) * 3), I(y - n / 2 + age * (3 + i % 3)), n, n); });
  }

  /** Franja de arriba: el frasco del poder y la cadena. */
  gauge(g, L) {
    const on = L.meter >= 1 && !L.active, bl = Math.floor(this.t * 6) % 2;
    panel(g, 0, 0, TW, 30, on && bl ? 'red' : 'sea');
    text(g, on ? '¡TOCA!' : L.active ? '¡EN MARCHA!' : 'PODER', 6, 6, { out: DARK, col: on || L.active ? '#fff080' : '#88d8f8' }); text(g, o2(L.power), 116, 6, { out: DARK, at: 'r' });
    meter(g, 6, 17, 110, 8, L.active ? L.active.left / 10 : L.meter, L.active ? ['#fff080', '#f09818'] : on ? ['#ffffff', '#ffb0a0'] : ['#58e8ff', '#1880d8'], 11);
    const best = Math.max(0, ...L.rafts.map((r) => r.boosts));
    text(g, 'CADENA', TW - 6, 6, { out: DARK, col: '#88d8f8', at: 'r' }); text(g, best > 1 ? '×' + best : '-', TW - 6, 18, { out: DARK, col: '#ffffff', low: '#ffd848', at: 'r' });
    if (L.world.tide) text(g, L.tide > 0 ? 'Ligera' : 'Pesada', 124, 18, { out: DARK, col: L.tide > 0 ? '#90f8a0' : '#ff9890' });
    g.fillStyle = hex(mix(this.world.sea[0], '#ffffff', 0.7)); for (let x = 0; x < TW; x++) g.fillRect(x, 30 + I(Math.sin(x * 0.2 + this.t * 4) * 0.8 + 0.8), 1, 1);
  }

  well(g, L, o) {
    const x0 = this.bx, t = this.t, tick = Math.floor(t * 12), top = o.dim ? 0 : TOP - 1;
    g.save(); g.beginPath(); g.rect(x0, top, L.W * TILE, BOT - top); g.clip();
    L.full.forEach((f, c) => { const n = L.ground.cols[c].length; if (f > 0 || n >= 9) { const x = x0 + c * TILE, hot = f > 0 && Math.floor(t * (4 + f * 2)) % 2; g.fillStyle = f > 0 ? '#e02838' : '#e08038'; for (let y = top; y < BOT; y++) for (let i = (y % 2) + (hot ? 0 : 0); i < TILE; i += hot ? 1 : 2) g.fillRect(x + i, y, 1, 1); } });
    if (L.rush > 0) for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? '#ffd080' : '#ffffff'; g.fillRect(x0 + ((i * 47) % (L.W * TILE)), top + ((t * 420 + i * 61) % (BOT - top)), 1, 16); }
    // chorros
    for (const R of L.rafts) for (let c = 0; c < L.W; c++) {
      const i = R.cols[c].findIndex((b) => b.foam); if (i < 0 || R.v < 0) continue;
      const x = x0 + c * TILE + 10, y = I(BOT - (R.y + R.off[c] + i) * TILE), n = Math.min(BOT - y, I(14 + R.v * 7));
      for (let j = 0; j < n; j += 2) { const k = j / n, w = I(8 - k * 4) + (((j >> 1) + tick) % 3 === 0 ? 1 : 0); if (k > 0.6 && ((j >> 1) + tick) % 2) continue; g.fillStyle = k < 0.25 ? '#ffffff' : k < 0.55 ? '#a8f0ff' : '#40a8e0'; g.fillRect(x - w, y + j, w * 2, 2); if (k < 0.5) { g.fillStyle = '#ffffff'; g.fillRect(x - 2, y + j, 4, 2); } }
    }
    const put = (b, r, mood) => { let x = x0 + (b.c + b.dx) * TILE; const y = BOT - (r + 1 + b.dy) * TILE; if (b.foam > 0 && b.foam < 0.6) x += (tick % 2) * 2 - 1; g.drawImage(tile(b.foam > 0 ? 'foam' : b.special || b.kind, b.foam > 0 ? 0 : mood), I(x), I(y)); if (b.special && tick % 6 < 3) frame(g, I(x), I(y), '#ffffff'); if (b.ice > 0) g.drawImage(FROST, I(x) + (b.ice < 1 ? (tick % 2) * 2 - 1 : 0), I(y)); };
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
const dt60 = 1 / 60, NAMES = { calma: 'Calma', brio: 'Brío', marea: 'Marea' }, o2 = (k) => NAMES[k];
function frame(g, x, y, c, o = 0) { const n = TILE + o * 2; x -= o; y -= o; g.fillStyle = c; for (const [a, b, w, h] of [[0, 0, 7, 2], [0, 0, 2, 7], [n - 7, 0, 7, 2], [n - 2, 0, 2, 7], [0, n - 2, 7, 2], [0, n - 7, 2, 7], [n - 7, n - 2, 7, 2], [n - 2, n - 7, 2, 7]]) g.fillRect(x + a, y + b, w, h); }
const [SHADE, sg] = canvas(TW, TH); sg.fillStyle = DARK; for (let y = 0; y < TH; y++) for (let x = y % 2; x < TW; x += 2) sg.fillRect(x, y, 1, 1);
const FROST = (() => { const [c, g] = canvas(TILE, TILE); g.globalAlpha = 0.55; g.fillStyle = '#b8f0ff'; g.fillRect(1, 1, 18, 18); g.globalAlpha = 1; g.fillStyle = '#ffffff'; for (const [x, y, w, h] of [[1, 1, 18, 1], [1, 1, 1, 18], [4, 4, 5, 1], [4, 4, 1, 5], [12, 14, 3, 1], [14, 12, 1, 3]]) g.fillRect(x, y, w, h); g.fillStyle = '#3890d0'; g.fillRect(1, 18, 18, 1); g.fillRect(18, 1, 1, 18); return c; })();
const BLOT = [0, 1].map((half) => { const c = bake(80, 80, (g) => { g.fillStyle = '#181028'; for (const [x, y, r] of [[40, 40, 30], [16, 34, 11], [64, 28, 13], [58, 62, 12], [26, 64, 9], [36, 10, 7], [8, 56, 4], [74, 52, 5], [48, 76, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#483868'; g.beginPath(); g.ellipse(30, 26, 9, 5, -0.6, 0, 7); g.fill(); }), g = c.getContext('2d'); if (half) for (let y = 0; y < 80; y++) for (let x = y % 2; x < 80; x += 2) g.clearRect(x, y, 1, 1); return c; });
const HAND = bake(18, 20, (g) => { g.fillStyle = '#ffffff'; g.strokeStyle = DARK; g.lineWidth = 2; const p = new Path2D('M5 9V3Q6.5 1 8 3V9L13 10Q16 11 15 14L13 18H6L2 13Q2 10 5 11Z'); g.stroke(p); g.fill(p); }, DARK);
