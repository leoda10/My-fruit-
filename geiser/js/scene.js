// La escena: un corte del mar. Arriba el cielo y la barca de Nilo; debajo, el pozo donde se juega.
import { Sprites, creature, nilo, rival, COLORS } from './art.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Scene {
  constructor(canvas) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    this.bg = document.createElement('canvas');
    this.sprites = new Sprites(); this.mini = new Sprites();
    this.parts = []; this.fly = []; this.pops = [];
    this.t = 0; this.mood = 'calma'; this.moodT = 0; this.shake = 0; this.flash = 0;
    this.bubbles = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), r: rand(1.5, 5), s: rand(0.02, 0.06) }));
  }

  /** menu: el pozo se aparta para dejar sitio al menú. duel: hace falta sitio para el pozo del rival. */
  layout(world, { menu = false, duel = false } = {}) {
    const vw = innerWidth, vh = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), wide = vw > vh * 1.02 && vw > 640;
    const css = getComputedStyle(document.documentElement), sb = parseFloat(css.getPropertyValue('--sb')) || 0;
    let sky = Math.max(118, Math.min(vh * 0.2, 190)); const foot = wide ? 34 : (menu ? 40 : 104) + sb;
    const maxW = wide ? vw * 0.5 : vw - 40;
    const cell = Math.floor(Math.min((vh - sky - foot) / 11, maxW / world.W));
    if (!wide) sky = Math.min(vh - foot - cell * 11, vh * 0.34);   // el alto que sobra es cielo
    const w = cell * world.W, h = cell * 11, cx = wide ? vw * (menu ? 0.7 : 0.5) : vw / 2;
    Object.assign(this, { vw, vh, dpr, wide, sky, cell, world, menu, duel, x: Math.round(cx - w / 2), y: Math.round(sky), w, h });
    for (const c of [this.canvas, this.bg]) { c.width = vw * dpr; c.height = vh * dpr; }
    this.sprites.resize(cell * dpr);
    const mc = wide ? Math.floor(Math.min((vw - this.x - w - 90) / world.W, h * 0.62 / 11)) : Math.floor(Math.min((sky - 34) / 11, 110 / world.W));
    this.m = { cell: mc, w: mc * world.W, h: mc * 11 };
    this.m.x = wide ? Math.round((this.x + w + vw) / 2 - this.m.w / 2 + 10) : vw - this.m.w - 14;
    this.m.y = wide ? Math.round(this.y + h - this.m.h - 6) : 14;
    this.mini.resize(mc * dpr);
    const st = document.documentElement.style;
    for (const [k, v] of Object.entries({ x: this.x, y: this.y, w, h, sky })) st.setProperty('--b' + k, v + 'px');
    document.body.classList.toggle('wide', wide);
    document.body.classList.toggle('night', world.decor === 'fosa');
    this.paint();
  }

  // ------------------------------------------------------------ fondo fijo
  paint() {
    const g = this.bg.getContext('2d'), { vw, vh, sky, world: w, x, y, h } = this, W = this.w;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    let s = 1234; const r = (a = 0, b = 1) => a + ((s = (s * 16807) % 2147483647) / 2147483647) * (b - a);
    let q = g.createLinearGradient(0, 0, 0, sky); q.addColorStop(0, w.sky[0]); q.addColorStop(1, w.sky[1]); g.fillStyle = q; g.fillRect(0, 0, vw, sky + 4);
    // sol o luna, nubes, islas
    g.fillStyle = '#ffffff55'; g.beginPath(); g.arc(vw * 0.8, sky * 0.62, sky * 0.36, 0, TAU); g.fill();
    g.fillStyle = w.decor === 'fosa' ? '#f3ecff' : '#fff8e2'; g.beginPath(); g.arc(vw * 0.8, sky * 0.62, sky * 0.24, 0, TAU); g.fill();
    g.fillStyle = '#ffffff88';
    for (let i = 0; i < 4; i++) { const cx = vw * (0.08 + i * 0.27 + r(0, 0.08)), cy = sky * r(0.16, 0.42), k = sky * r(0.1, 0.17); g.beginPath(); g.roundRect(cx - k * 2, cy, k * 4, k * 0.8, k * 0.4); g.arc(cx - k * 0.5, cy + 2, k * 0.8, Math.PI, 0); g.arc(cx + k * 0.7, cy + 2, k * 0.55, Math.PI, 0); g.fill(); }
    for (const [k, col, n] of [[0.3, w.sea[0] + '55', 3], [0.17, w.sea[0] + '99', 5]]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, sky);
      for (let i = 0; i <= n * 2; i++) { const px = (vw * i) / (n * 2), nx = (vw * (i + 0.5)) / (n * 2); g.quadraticCurveTo(px, sky - (i % 2 ? r(0.6, 1) : 0.05) * sky * k, nx, sky - 0.3 * sky * k); }
      g.lineTo(vw, sky); g.fill();
    }
    // mar
    q = g.createLinearGradient(0, sky, 0, vh); q.addColorStop(0, w.sea[0]); q.addColorStop(1, w.sea[1]); g.fillStyle = q; g.fillRect(0, sky, vw, vh - sky);
    g.fillStyle = '#ffffff12'; for (let i = 0; i < 5; i++) { const a = vw * (i * 0.24 - 0.05 + r(0, 0.08)), k = vw * r(0.05, 0.11); g.beginPath(); g.moveTo(a, sky); g.lineTo(a + k, sky); g.lineTo(a + k * 0.4 - vh * 0.18, vh); g.lineTo(a - k - vh * 0.18, vh); g.fill(); }
    // fondo marino en capas, más pálido lejos
    const hill = (base, amp, col, n) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, vh); g.lineTo(0, base); for (let i = 0; i < n; i++) { const a = (vw * i) / n, b = (vw * (i + 1)) / n; g.bezierCurveTo(a + (b - a) * 0.3, base - amp * r(0.3, 1.4), a + (b - a) * 0.7, base - amp * r(0.3, 1.4), b, base); } g.lineTo(vw, vh); g.fill(); };
    hill(vh * 0.8, vh * 0.16, w.sea[1] + '77', 4);
    hill(vh * 0.9, vh * 0.1, w.sea[1] + 'cc', 5);
    this.decor(g, r);
    hill(vh - 26, 26, w.rock[1], 6); hill(vh - 10, 16, w.rock[0], 7);
    // pozo de roca
    const t = Math.max(12, Math.min(22, this.cell * 0.42));
    g.fillStyle = w.rock[1]; g.beginPath(); g.moveTo(x - t * 0.6, y + 10);
    for (let i = 0; i <= 6; i++) g.quadraticCurveTo(x - t * r(1.1, 1.9), y + 10 + (h * (i + 0.5)) / 7, x - t * r(0.8, 1.1), y + 10 + (h * (i + 1)) / 7);
    g.lineTo(x - t * 1.6, y + h + t + 14); g.lineTo(x + W + t * 1.6, y + h + t + 14);
    for (let i = 6; i >= 0; i--) g.quadraticCurveTo(x + W + t * r(1.1, 1.9), y + 10 + (h * (i + 0.5)) / 7, x + W + t * r(0.8, 1.1), y + 10 + (h * i) / 7);
    g.closePath(); g.fill();
    g.fillStyle = w.rock[0]; for (let i = 0; i < 7; i++) { const yy = y + 16 + (h * i) / 7; g.beginPath(); g.ellipse(x - t * 0.62, yy + r(8, 26), t * 0.36, h * 0.05, 0.1, 0, TAU); g.ellipse(x + W + t * 0.5, yy + r(8, 26), t * 0.3, h * 0.045, -0.1, 0, TAU); g.fill(); }
    q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, w.well + 'd0'); q.addColorStop(0.25, w.well); q.addColorStop(1, w.well); g.fillStyle = q; g.beginPath(); g.roundRect(x - 4, y, W + 8, h + 5, [0, 0, 12, 12]); g.fill();
    g.fillStyle = '#ffffff0b'; for (let c = 0; c < w.W; c += 2) g.fillRect(x + c * this.cell, y, this.cell, h);
    hill(vh - 4, 11, w.rock[0], 6);
    g.fillStyle = w.rock[0]; for (let c = 0; c < w.W; c++) { const cx = x + (c + 0.5) * this.cell; g.beginPath(); g.moveTo(cx - this.cell * 0.34, y + h + 13); g.quadraticCurveTo(cx - this.cell * 0.2, y + h + 3, cx - this.cell * 0.12, y + h + 3); g.lineTo(cx + this.cell * 0.12, y + h + 3); g.quadraticCurveTo(cx + this.cell * 0.2, y + h + 3, cx + this.cell * 0.34, y + h + 13); g.fill(); }
  }

  decor(g, r) {
    const { vw, vh, world: w, sky } = this, base = vh - 22, H = vh - sky, spots = [0.03, 0.1, 0.17, 0.24, 0.76, 0.83, 0.9, 0.97];
    g.lineCap = g.lineJoin = 'round';
    spots.forEach((sx, i) => {
      const x = vw * (sx + r(-0.02, 0.02)), k = H * r(0.14, 0.34);
      g.save(); g.translate(x, base);
      if (w.decor === 'arena' || w.decor === 'algas') { const n = w.decor === 'algas' ? 1.9 : 0.8; g.strokeStyle = i % 2 ? '#2f8a5a' : '#1d6b52'; g.lineWidth = Math.max(6, k * 0.07); for (const d of [-1, 0, 1]) { g.beginPath(); g.moveTo(d * k * 0.1, 0); g.bezierCurveTo(d * k * 0.1 + k * 0.2, -k * n * 0.35, d * k * 0.14 - k * 0.22, -k * n * 0.65, d * k * 0.18, -k * n * (d ? 0.8 : 1)); g.stroke(); } } else if (w.decor === 'coral') {
        g.strokeStyle = ['#ff8d74', '#ffd05c', '#f58fc4'][i % 3]; const br = (l, d) => { g.lineWidth = Math.max(5, l * 0.26); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l); g.stroke(); if (d) for (const a of [-0.55, 0.5]) { g.save(); g.translate(0, -l * 0.85); g.rotate(a); br(l * 0.68, d - 1); g.restore(); } }; br(k * 0.42, 2);
      } else if (w.decor === 'hielo') { g.fillStyle = i % 2 ? '#dff3fb' : '#a9d8ec'; g.beginPath(); g.moveTo(-k * 0.24, 0); g.lineTo(-k * 0.05, -k * 1.1); g.lineTo(k * 0.05, -k * 1.1); g.lineTo(k * 0.26, 0); g.fill(); g.fillStyle = '#ffffff88'; g.beginPath(); g.moveTo(-k * 0.16, 0); g.lineTo(-k * 0.03, -k); g.lineTo(0, 0); g.fill(); } else if (w.decor === 'chimenea') {
        g.fillStyle = '#ffb45c33'; g.beginPath(); g.ellipse(0, -k * 1.25, k * 0.24, k * 0.5, 0, 0, TAU); g.fill(); g.fillStyle = i % 2 ? '#4a3038' : '#38242c'; g.beginPath(); g.moveTo(-k * 0.34, 0); g.quadraticCurveTo(-k * 0.13, -k * 0.5, -k * 0.13, -k); g.lineTo(k * 0.13, -k); g.quadraticCurveTo(k * 0.13, -k * 0.5, k * 0.34, 0); g.fill(); g.fillStyle = '#ff8a4c'; g.beginPath(); g.ellipse(0, -k, k * 0.13, k * 0.035, 0, 0, TAU); g.fill();
      } else if (w.decor === 'barco') { g.fillStyle = i % 2 ? '#6e4a35' : '#583a2a'; g.save(); g.rotate(i < 4 ? 0.22 : -0.2); g.fillRect(-k * 0.05, -k * 1.7, k * 0.1, k * 1.8); g.fillRect(-k * 0.42, -k * 1.2, k * 0.84, k * 0.06); g.fillStyle = '#e8d9bd55'; g.beginPath(); g.moveTo(-k * 0.38, -k * 1.15); g.lineTo(k * 0.36, -k * 1.15); g.quadraticCurveTo(k * 0.2, -k * 0.8, k * 0.3, -k * 0.55); g.lineTo(-k * 0.3, -k * 0.6); g.fill(); g.restore(); } else {
        const c = w.decor === 'fosa' ? ['#7fe0d8', '#b99cf5'] : ['#ffb7d9', '#ffe28a']; g.strokeStyle = w.rock[1]; g.lineWidth = Math.max(4, k * 0.05); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * 0.12, -k * 0.5, 0, -k); g.stroke(); g.fillStyle = c[i % 2] + '33'; g.beginPath(); g.arc(0, -k, k * 0.3, 0, TAU); g.fill(); g.fillStyle = c[i % 2]; g.beginPath(); g.arc(0, -k, k * 0.13, 0, TAU); g.fill();
      }
      g.restore();
    });
  }

  // ------------------------------------------------------------ reacciones
  px(c) { return this.x + (c + 0.5) * this.cell; }
  py(r) { return this.y + this.h - (r + 0.5) * this.cell; }
  feel(mood, s = 1.4) { this.mood = mood; this.moodT = s; }
  puff(x, y, n, v = 60, col = '#eafcff') { if (this.parts.length < 420) for (let i = 0; i < n; i++) { const a = rand(0, TAU); this.parts.push({ x, y, vx: Math.cos(a) * rand(0.2, 1) * v, vy: Math.sin(a) * rand(0.2, 1) * v, r: rand(1.5, this.cell * 0.11), life: rand(0.3, 0.8), t: 0, col }); } }
  pop(text, x, y, size = 1) { this.pops.push({ text, x, y, size, t: 0 }); }

  onEvent(e, L) {
    const C = this.cell;
    if (e.type === 'ignite') {
      const bs = e.cells, y = (b) => L.yOf(b);
      for (const b of bs) this.puff(this.px(b.c), this.py(y(b)), 7, C * 2.2);
      const mx = bs.reduce((s, b) => s + this.px(b.c), 0) / bs.length, my = this.py(Math.min(9, bs.reduce((s, b) => s + y(b), 0) / bs.length));
      if (e.boosts > 1) { this.pop(`×${e.boosts}`, mx, my, 1 + e.boosts * 0.13); this.feel('alegre', 1.2); }
      if (!still) this.shake = Math.min(7, 1.5 + e.boosts * 1.1 + e.size * 0.05);
    } else if (e.type === 'launch') {
      for (const b of e.blocks) if (this.fly.length < 60) { const side = rand(-1, 1); this.fly.push({ kind: b.foam ? 'foam' : b.special || b.kind, x: this.px(b.c), y: this.y + 4, vx: side * this.vw * 0.22, vy: -Math.sqrt(2 * 520 * this.sky * rand(0.45, 0.95)), a: 0, va: rand(-5, 5) }); }
      for (const b of e.blocks) this.puff(this.px(b.c), this.y + 2, 3, C * 1.6);
      if (e.raft.sent >= 10) this.feel('alegre');
    } else if (e.type === 'finish' && e.sent >= 12) this.pop(`${e.sent} de un salto`, this.x + this.w / 2, this.y + this.cell * 1.4, 0.62);
    else if (e.type === 'touchdown') { for (const c of e.cols) this.puff(this.px(c), this.py(0), 2, C); if (!still) this.shake = Math.max(this.shake, 2); } else if (e.type === 'dye') for (const b of e.blocks) this.puff(this.px(b.c), this.py(L.yOf(b)), 3, C, COLORS.pulpo[2]);
    else if (e.type === 'power') { this.flash = 1; this.feel('alegre', 2); } else if (e.type === 'over') { this.feel('susto', 99); if (!still) this.shake = 12; }
  }

  // ------------------------------------------------------------ cuadro
  draw(dt, L, { foe = null, foeId = null, cursor = null, hint = null } = {}) {
    const { g, dpr, vw, vh, x, y, w, h, cell: C, sky } = this;
    this.t += dt;
    if ((this.moodT -= dt) < 0) this.mood = L.alarm > 0.25 ? 'susto' : 'calma';
    this.shake *= Math.exp(-dt * 9);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.bg, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, rand(-1, 1) * this.shake * dpr * 0.6, rand(-1, 1) * this.shake * dpr * 0.6);
    // burbujas del mar abierto
    g.fillStyle = '#ffffff38';
    for (const b of this.bubbles) { b.y -= b.s * dt; if (b.y < 0) b.y = 1; g.beginPath(); g.arc(b.x * vw + Math.sin(this.t + b.r * 9) * 6, sky + b.y * (vh - sky), b.r, 0, TAU); g.fill(); }
    // barca de Nilo
    const bob = still ? 0 : Math.sin(this.t * 1.5) * 3, bu = Math.min(sky * 0.98, vw * 0.27), bx = this.wide ? (this.menu ? x - bu * 0.75 : Math.min(x - bu * 0.4, Math.max(x * 0.7, 300))) : this.menu ? vw * 0.78 : foe ? vw * 0.5 : vw * 0.8;
    g.save(); g.translate(bx, sky + bob); g.rotate(still ? 0 : Math.sin(this.t * 1.1) * 0.03); nilo(g, bu, this.t, this.mood); g.restore();
    this.well(g, L, x, y, C, this.sprites, false);
    if (cursor) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + cursor.c * C + 2, y + h - (cursor.y + 1) * C + 2, C - 4, C - 4, 10); g.stroke(); }
    if (hint) this.hint(g, L, hint);
    // criaturas que saltan al cielo
    this.fly = this.fly.filter((f) => {
      f.vy += 520 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt;
      if (f.y > this.y + 12 && f.vy > 0) { this.puff(f.x, this.y, 4, C * 1.3); return false; }
      const k = C * 0.82; g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.drawImage(this.sprites.get(f.kind, f.kind === 'foam' ? 0 : 3), -k / 2, -k / 2, k, k); g.restore();
      return true;
    });
    this.waves(g);
    for (const p of this.parts) { p.t += dt; p.vy -= 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.life; if (k > 0) { g.globalAlpha = k * 0.85; g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.r * (0.5 + k * 0.5), 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
    this.parts = this.parts.filter((p) => p.t < p.life);
    if (foe) this.foe(g, foe, foeId);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    this.pops = this.pops.filter((p) => {
      p.t += dt; const k = Math.min(1, p.t * 9), a = Math.min(1, (1.1 - p.t) * 4); if (a <= 0) return false;
      g.globalAlpha = a; g.font = `${Math.round(C * 0.92 * p.size * (1.25 - 0.25 * k))}px "Titan One", system-ui`; const yy = p.y - p.t * C * 0.7, tw = g.measureText(p.text).width / 2, xx = Math.max(tw + 8, Math.min(vw - tw - 8, p.x));
      g.strokeStyle = '#0b3540'; g.lineWidth = C * 0.17; g.strokeText(p.text, xx, yy); g.fillStyle = '#fff3c9'; g.fillText(p.text, xx, yy); g.globalAlpha = 1; return true;
    });
    if (this.flash > 0) { this.flash -= dt * 2.5; g.fillStyle = `rgba(255,255,255,${Math.max(0, this.flash) * 0.5})`; g.fillRect(0, 0, vw, vh); }
  }

  well(g, L, x, y, C, sprites, mini) {
    const h = C * 11, w = C * L.W, t = this.t, pad = C * 0.06;
    g.save(); g.beginPath(); g.rect(x - 3, y, w + 6, h + 4); g.clip();
    // columnas a punto de rebosar
    L.full.forEach((f, c) => { const n = L.ground.cols[c].length; if (f > 0 || n >= 9) { g.fillStyle = f > 0 ? `rgba(255,86,66,${0.3 + 0.3 * Math.sin(t * (8 + f * 3))})` : 'rgba(255,160,90,.16)'; g.fillRect(x + c * C, y, C, h); if (f > 0) { g.fillStyle = '#ff5642'; g.fillRect(x + c * C, y, C, h * (f / L.world.grace)); } } });
    if (!mini) {
      if (L.active) { g.fillStyle = { calma: '#8fe3ff', brio: '#ffd45c', marea: '#ff9fd0' }[L.active.type] + '30'; g.fillRect(x, y, w, h); }
      if (L.world.tide) { g.strokeStyle = '#ffffff30'; g.lineWidth = 3; g.lineCap = 'round'; const d = L.tide > 0 ? -1 : 1; for (let i = 0; i < 6; i++) { const yy = y + (((i / 6 + t * 0.12 * -d * -1) % 1 + 1) % 1) * h, xx = x + ((i * 0.37 + 0.1) % 1) * w, k = Math.abs(L.tide) * C * 0.32; g.beginPath(); g.moveTo(xx - k, yy - d * k); g.lineTo(xx, yy); g.lineTo(xx + k, yy - d * k); g.stroke(); } }
      // chorros
      for (const R of L.rafts) for (let c = 0; c < L.W; c++) {
        const i = R.cols[c].findIndex((b) => b.foam); if (i < 0 || R.v < -0.2) continue;
        const px = x + (c + 0.5) * C, top = y + h - (R.y + R.off[c] + i) * C, len = Math.min(y + h - top + C, C * (0.8 + Math.max(0, R.v) * 0.34));
        const q = g.createLinearGradient(0, top, 0, top + len); q.addColorStop(0, '#ffffffd0'); q.addColorStop(1, '#ffffff00'); g.fillStyle = q;
        const k = C * (0.26 + 0.05 * Math.sin(t * 40 + c)); g.beginPath(); g.moveTo(px - k, top - 4); g.quadraticCurveTo(px - k * 0.9, top + len * 0.6, px - k * 1.5, top + len); g.lineTo(px + k * 1.5, top + len); g.quadraticCurveTo(px + k * 0.9, top + len * 0.6, px + k, top - 4); g.fill();
        if (R.v > 0 && Math.random() < 0.35) this.puff(px, top + C * 0.4, 1, C * 0.8);
      }
    }
    const put = (b, r, mood) => {
      const held = !mini && L.held === b, k = C * 1.12 * (held ? 1.14 : 1), foam = b.foam > 0;
      let dx = 0;
      if (!mini && foam && b.foam < 0.6) dx = Math.sin(t * 50) * C * 0.05;
      const cx = x + (b.c + 0.5 + b.dx) * C + dx, cy = y + h - (r + 0.5 + b.dy) * C;
      if (held) { g.fillStyle = '#ffffff40'; g.beginPath(); g.arc(cx, cy, C * 0.66, 0, TAU); g.fill(); }
      if (b.special && !mini) { g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, C * 0.05); g.globalAlpha = 0.55 + 0.4 * Math.sin(t * 6); g.beginPath(); g.roundRect(cx - C / 2 + pad, cy - C / 2 + pad, C - pad * 2, C - pad * 2, C * 0.24); g.stroke(); g.globalAlpha = 1; }
      g.drawImage(sprites.get(foam ? 'foam' : b.special || b.kind, foam || mini ? 0 : mood), cx - k / 2, cy - k / 2, k, k);
    };
    const blink = (b) => ((t * 1.0 + b.id * 0.73) % 4.3 < 0.13 ? 1 : 0);
    L.ground.cols.forEach((col, c) => col.forEach((b, i) => put(b, i, L.full[c] > 0 || col.length >= 10 ? 2 : blink(b))));
    for (const b of L.loose) put(b, b.y, blink(b));
    for (const R of L.rafts) R.cols.forEach((col, c) => col.forEach((b, i) => put(b, R.y + R.off[c] + i, R.v > 0 ? 3 : 0)));
    if (!mini && L.held) put(L.held, L.yOf(L.held), 3);
    g.restore();
  }

  waves(g) {
    const { vw, sky, world: w } = this, t = still ? 0 : this.t;
    for (const [dy, amp, len, sp, col] of [[-3, 3.5, 74, 0.9, '#ffffff77'], [2, 3, 58, -1.2, w.sea[0] + 'dd']]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(-20, sky + 16);
      for (let x = -20; x <= vw + 20; x += 12) g.lineTo(x, sky + dy + Math.sin(x / len * 3 + t * sp * 2) * amp);
      g.lineTo(vw + 20, sky + 9); g.lineTo(-20, sky + 9); g.fill();
    }
  }

  foe(g, L, id) {
    const { m, wide, world: w } = this, p = wide ? 9 : 5;
    g.fillStyle = w.rock[1]; g.beginPath(); g.roundRect(m.x - p, m.y - (wide ? 0 : p), m.w + p * 2, m.h + p * (wide ? 1 : 2), 10); g.fill();
    g.fillStyle = w.well; g.fillRect(m.x, m.y, m.w, m.h);
    this.well(g, L, m.x, m.y, m.cell, this.mini, true);
    const u = wide ? Math.min(150, m.w * 0.8, m.y - this.sky - 6) : 54;
    g.save(); g.translate(wide ? m.x + m.w / 2 : m.x - 34, wide ? m.y - u * 0.4 : this.sky - 34); rival(g, id, u, this.t, L.alarm > 0.2 || L.over ? 'susto' : 'calma'); g.restore();
  }

  /** Mano de ayuda: enseña un movimiento posible. */
  hint(g, L, m) {
    if (!m || !m.S.cols[m.c][m.i]) return;
    const base = m.S.y + m.S.off[m.c], k = (this.t * 0.8) % 1, e = k < 0.2 ? 0 : k > 0.8 ? 1 : (k - 0.2) / 0.6, C = this.cell;
    const cx = this.px(m.c), y0 = this.py(base + m.i), y1 = this.py(base + m.j), cy = y0 + (y1 - y0) * e;
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.roundRect(cx - C / 2 + 2, y0 - C / 2 + 2, C - 4, C - 4, 10); g.stroke();
    g.strokeStyle = '#ffffffaa'; g.lineWidth = 4; g.setLineDash([3, 9]); g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, y0); g.lineTo(cx, y1); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#0b3540'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, C * 0.2, 0, TAU); g.fill(); g.stroke();
  }
}

/** Pinta una criatura o rival en un canvas suelto (menús). */
export function stamp(canvas, kind, isRival = false) {
  const n = canvas.width, g = canvas.getContext('2d');
  g.translate(n / 2, n / 2);
  if (isRival) rival(g, kind, n * 0.92, 1, 'calma'); else { g.scale(n * 0.92, n * 0.92); creature(g, kind, 0); }
}
