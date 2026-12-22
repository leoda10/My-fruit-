// Reglas de Géiser, sin gráficos ni sonido (así se pueden probar solas).
//
// Todo lo apilado vive en "estructuras": el fondo (ground) y los grupos que flotan (rafts).
// Una estructura tiene, por columna, una lista de bloques seguidos que empieza en la fila off[c].
// La altura real de un bloque es S.y + S.off[c] + índice. Fila 0 = fondo del pozo.
import { KINDS, ROWS, LEVELS } from './worlds.js';

const STEP = 1 / 60;
const CARRY = 0.7;        // margen tras aterrizar para que siga la cadena
const FOAM_TIME = 1.6;    // la espuma tarda esto en volver a ser criatura
const WARN = 1.7;         // aviso antes de cada trampa
const FLY = 13;           // casillas/s con que sale un grupo disparado al cielo; luego acelera
const DOUBLE = 1.1;       // segundos para el segundo toque de una ficha especial
export const MAGIC_TIME = 10;
export const TRICKS = ['soplido', 'canon', 'baraja', 'tinta', 'hielo', 'prisa', 'ciclon', 'mordisco'];

export class Logic {
  constructor({ world, free = true, specials = true, level = LEVELS.facil, trick = null, rng = Math.random }) {
    Object.assign(this, { world, free, specials, level_: level, rng });
    this.grace = world.grace * level.grace;
    this.trickKind = trick; this.trickT = level.every * 0.8; this.nextTrick = null;
    this.ink = 0; this.rush = 0;
    this.W = world.W;
    this.H = ROWS;
    this.t = 0;
    this.ground = this.struct();
    this.ground.ground = true;
    this.rafts = [];
    this.loose = [];
    this.full = Array(this.W).fill(0);
    this.nextId = 1;
    this.spawnT = 0.6;
    this.garbage = 0;
    this.garbageT = 0;
    this.meter = 0;       // la barra mágica: se llena juntando fichas
    this.active = null;   // magia en marcha: { left, n: tríos hechos, bonus: puntos ganados }
    this.fast = false;
    this.held = null;
    this.over = false;
    this.score = 0;
    this.stats = { launched: 0, boosts: 0, chain: 0, raft: 0, magic: 0, rockets: 0 };
    this.events = [];
    this.acc = 0;
    this.sinceSpecial = 18; this.given = 0;
    this.first = Math.round(this.W * level.first);   // el pozo empieza vacío: estas caen seguidas
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }
  get level() { return 1 + Math.floor(this.stats.launched / 40 + this.t / 60); }
  get tide() { return this.world.tide ? Math.sin((this.t / this.world.tide) * Math.PI * 2) : 0; } // 1 ligera, -1 pesada

  struct() { return { y: 0, v: 0, boosts: 0, sent: 0, off: Array(this.W).fill(0), cols: Array.from({ length: this.W }, () => []) }; }

  pick() {
    const mix = this.world.mix;
    let r = this.rng() * mix.reduce((a, b) => a + b, 0);
    for (let i = 0; i < mix.length; i++) { r -= mix[i]; if (r < 0) return KINDS[i]; }
    return KINDS[mix.findIndex(Boolean)];
  }

  // dx, dy: desfase solo visual, que se va a cero (la lógica ya está en su sitio)
  block(c, kind = this.pick()) { return { id: this.nextId++, c, kind, foam: 0, y: 0, dx: 0, dy: 0, ice: 0, carry: 0, carryT: 0, armed: 0, s: null }; }

  wouldMatch(c, r, kind) {
    const is = (cc, rr) => { const b = this.ground.cols[cc]?.[rr]; return b && !b.foam && !b.ice && b.kind === kind; };
    return (is(c - 1, r) && is(c - 2, r)) || (is(c, r - 1) && is(c, r - 2)) || (is(c + 1, r) && is(c + 2, r)) || (is(c - 1, r) && is(c + 1, r));
  }

  at(S, c, r) { return c < 0 || c >= this.W ? undefined : S.cols[c][r - S.off[c]]; }
  yOf(b) { return b.s ? b.s.y + b.s.off[b.c] + b.s.cols[b.c].indexOf(b) : b.y; }
  size(S) { return S.cols.reduce((n, l) => n + l.length, 0); }
  all() { return [this.ground, ...this.rafts]; }

  // ------------------------------------------------------------ tríos y chorros
  lines(S) {
    const out = [], ok = (b) => b && !b.foam && !b.special && !b.ice;
    for (let c = 0; c < this.W; c++) {
      const col = S.cols[c];
      for (let i = 0; i < col.length; i++) {
        const b = col[i];
        if (!ok(b)) continue;
        const r = S.off[c] + i, same = (o) => ok(o) && o.kind === b.kind;
        if (!same(col[i - 1])) {
          let n = 1;
          while (same(col[i + n])) n++;
          if (n >= 3) out.push({ dir: 'v', cells: col.slice(i, i + n) });
        }
        if (!same(this.at(S, c - 1, r))) {
          const cells = [b];
          while (same(this.at(S, c + cells.length, r))) cells.push(this.at(S, c + cells.length, r));
          if (cells.length >= 3) out.push({ dir: 'h', cells });
        }
      }
    }
    return out;
  }

  /** Busca tríos en S y los enciende. Devuelve true si encendió alguno. */
  check(S) {
    const lines = this.lines(S);
    if (!lines.length) return false;
    if (!S.ground) { this.ignite(S, lines); return true; }
    // en el fondo, los tríos que no comparten columna salen como grupos separados
    const groups = [];
    for (const l of lines) {
      const cols = new Set(l.cells.map((b) => b.c)), hit = groups.filter((g) => [...cols].some((c) => g.cols.has(c)));
      const g = { lines: [l, ...hit.flatMap((x) => x.lines)], cols: new Set([...cols, ...hit.flatMap((x) => [...x.cols])]) };
      for (const x of hit) groups.splice(groups.indexOf(x), 1);
      groups.push(g);
    }
    for (const g of groups) this.ignite(S, g.lines);
    return true;
  }

  ignite(S, lines, extra = null) {
    const w = this.world, cells = [...new Set(lines.flatMap((l) => l.cells))];
    let raft = S, boosts = S.boosts + 1;
    if (S.ground) {
      const from = new Map(extra || []);
      for (const b of cells) from.set(b.c, Math.min(from.get(b.c) ?? 99, S.cols[b.c].indexOf(b)));
      raft = this.struct();
      let carry = 0;
      for (const [c, r] of from) {
        raft.off[c] = r;
        raft.cols[c] = S.cols[c].splice(r);
        for (const b of raft.cols[c]) { b.s = raft; if (b.carryT > this.t) carry = Math.max(carry, b.carry); b.carry = 0; }
      }
      boosts = carry + 1;
      this.rafts.push(raft);
    }
    const power = lines.map((l) => (l.dir === 'h' ? w.h : w.v) * (l.k || 1) * (1 + 0.22 * (l.cells.length - 3))).sort((a, b) => b - a)
      .reduce((s, p, i) => s + p * (i ? 0.6 : 1), 0);
    const k = (boosts === 1 ? w.first : 1 + w.grow * (boosts - 1)) * (1 + this.tide * 0.3);
    raft.boosts = boosts;
    raft.v = Math.max(0, raft.v) * 0.6 + (power * k) / (1 + this.size(raft) * w.load);
    for (const b of cells) { b.foam = 99; b.jet = this.t; if (this.held === b) this.release(); }
    const M = this.active; let mult = boosts;
    if (M) {   // con la magia, cada trío sale disparado, cuenta como empujón y vale más que el anterior
      M.n++; this.stats.magic++; this.stats.boosts++; mult = boosts + M.n; M.bonus += cells.length * 10 * M.n; this.fly(raft);
    } else {
      if (boosts > 1) this.stats.boosts++;
      this.fill(lines.reduce((n, l) => n + l.cells.length, 0) * 0.015 + (boosts > 1 ? 0.04 + 0.02 * boosts : 0));
    }
    this.stats.chain = Math.max(this.stats.chain, boosts);
    this.score += cells.length * 10 * mult;
    this.emit('ignite', { raft, cells, boosts, dir: lines[0].dir, size: this.size(raft), magic: M ? M.n : 0 });
  }

  /** Llena la barra mágica. */
  fill(k) { if (!this.active) this.meter = Math.min(1, this.meter + k * (this.level_.fill || 1)); }
  /** Un grupo sale derecho al cielo: ya no lo frena nada. */
  fly(R) { R.fly = true; R.v = Math.max(R.v, FLY); }

  // ------------------------------------------------------------ mano del jugador
  find(x, y) {
    const c = Math.floor(x);
    if (c < 0 || c >= this.W) return null;
    let best = null, gap = 0.9;
    for (const S of this.all()) {
      for (let i = 0; i < S.cols[c].length; i++) {
        const d = Math.abs(S.y + S.off[c] + i + 0.5 - y);
        if (d < gap) { gap = d; best = S.cols[c][i]; }
      }
    }
    return best;
  }

  grab(x, y) {
    if (this.over) return null;
    const near = this.all().flatMap((S) => S.cols.flat()).find((o) => o.special && o.armed > this.t && Math.abs(o.c + 0.5 - x) < 1 && Math.abs(this.yOf(o) + 0.5 - y) < 1.4);
    const b = near || this.find(x, y);   // el segundo toque perdona si la ficha se ha movido un poco
    if (!b) return null;
    if (b.ice) { this.emit('stuck', { b }); return null; }
    // las especiales se arrastran como las demás; con dos toques seguidos se encienden
    if (b.special) { if (b.armed > this.t) { this.useSpecial(b); return null; } b.armed = this.t + DOUBLE; this.emit('arm', { b }); }
    this.held = b;
    this.emit('grab', { b });
    return b;
  }

  release() { if (this.held) { this.held = null; this.emit('release'); } }

  /** Lleva el bloque agarrado hacia (x, y), intercambiando de uno en uno y encendiendo lo que pase. */
  drag(x, y) {
    for (let n = 0; n < 16 && this.held; n++) {
      const b = this.held, S = b.s;
      if (!S) return this.release();
      const col = S.cols[b.c], i = col.indexOf(b);
      const ti = Math.max(0, Math.min(col.length - 1, Math.floor(y - S.y - S.off[b.c])));
      const tc = this.free ? Math.max(0, Math.min(this.W - 1, Math.floor(x))) : b.c;
      if (ti !== i) { if (col[i + Math.sign(ti - i)].ice) return; this.swap(S, b.c, i, b.c, i + Math.sign(ti - i)); }
      else if (tc !== b.c) { if (!this.side(S, b, i, Math.sign(tc - b.c))) return; }
      else return;
      this.emit('swap', { b });
      this.check(S);
    }
  }

  swap(S, c1, i1, c2, i2) {
    const a = S.cols[c1][i1], b = S.cols[c2][i2];
    const dy = S.off[c1] + i1 - S.off[c2] - i2, dx = c1 - c2;
    S.cols[c1][i1] = b; S.cols[c2][i2] = a;
    a.c = c2; b.c = c1; a.armed = b.armed = 0;
    a.dx += dx; a.dy += dy; b.dx -= dx; b.dy -= dy;
  }

  side(S, b, i, d) {
    const c = b.c + d, j = S.off[b.c] + i - S.off[c];
    if (S.cols[c][j]?.ice) return false;
    if (S.cols[c][j]) { this.swap(S, b.c, i, c, j); return true; }
    if (!S.ground || j < S.cols[c].length || S.cols[c].length >= this.H) return false;
    // la columna de al lado es más baja: el bloque se deja caer encima
    S.cols[b.c].splice(i, 1);
    for (const o of S.cols[b.c].slice(i)) o.dy += 1;
    b.dx -= d; b.dy += i - S.cols[c].length; b.armed = 0;
    b.c = c;
    S.cols[c].push(b);
    return true;
  }

  useSpecial(b) {
    const S = b.s, i = S.cols[b.c].indexOf(b), r = S.off[b.c] + i;
    this.release(); this.emit('special', { b, kind: b.special });
    if (b.special === 'cohete') {   // se lleva su columna entera, de abajo arriba
      const R = this.struct(), l = S.cols[b.c]; Object.assign(R, { y: S.y, boosts: S.boosts + 1 }); R.off[b.c] = S.off[b.c]; R.cols[b.c] = l; S.cols[b.c] = [];
      for (const o of l) { o.s = R; o.foam = 99; o.jet = this.t; o.ice = 0; o.carry = 0; }
      b.special = null; this.rafts.push(R); this.fly(R); this.stats.rockets++; this.score += l.length * 20; this.fill(0.05); this.emit('rocket', { c: b.c, r, cells: l, n: l.length });
    } else if (b.special === 'globo') {
      const from = [];
      for (let c = b.c - 1; c <= b.c + 1; c++) if (this.at(S, c, r)) from.push([c, r - S.off[c]]);
      b.special = null;
      this.ignite(S, [{ dir: 'h', cells: [b], k: 3 }], from);
    } else {
      // el pulpo tiñe: todas las del tipo de abajo pasan a ser como las de arriba (o como las más comunes)
      const count = {};
      for (const o of S.cols.flat()) if (!o.foam && !o.special) count[o.kind] = (count[o.kind] || 0) + 1;
      const common = Object.keys(count).sort((p, q) => count[q] - count[p]);
      const near = [S.cols[b.c][i - 1], S.cols[b.c][i + 1]].find((o) => o && !o.foam && !o.special);
      const to = near?.kind || common[0], src = common.find((k) => k !== to);
      b.special = null;
      b.kind = to || this.pick();
      const changed = S.cols.flat().filter((o) => !o.foam && !o.special && o.kind === src);
      for (const o of changed) o.kind = to;
      this.emit('dye', { blocks: [b, ...changed] });
      this.check(S);
    }
  }

  /** La barra se llenó: diez segundos en los que todo cae despacio y cada trío sale disparado. */
  magic() {
    this.meter = 0; this.active = { left: MAGIC_TIME, n: 0, bonus: 0 };
    for (const R of this.rafts) this.fly(R);   // lo que estaba en el aire también se va
    this.emit('power');
  }

  // ------------------------------------------------------------ paso del tiempo
  update(dt) {
    this.acc = Math.min(this.acc + dt, 0.2);
    while (this.acc >= STEP && !this.over) { this.acc -= STEP; this.step(STEP); }
  }

  step(dt) {
    this.t += dt;
    if (this.active && (this.active.left -= dt) <= 0) { const { n, bonus } = this.active; this.active = null; this.emit('powerEnd', { n, bonus }); }
    if (this.meter >= 1 && !this.active) this.magic();
    const ease = Math.exp(-dt * 24);
    for (const S of this.all()) for (const col of S.cols) for (const b of col) { b.dx *= ease; b.dy *= ease; if (b.ice > 0) b.ice = Math.max(0, b.ice - dt); }
    if (this.ink > 0) this.ink -= dt;
    if (this.rush > 0) this.rush -= dt;
    if (this.trickKind && !this.active) this.plot(dt);   // la magia también detiene al villano
    this.spawn(dt);
    this.moveRafts(dt);
    this.moveLoose(dt);
    this.foam(dt);
    this.danger(dt);
  }

  spawn(dt) {
    const calm = this.active ? 0.55 : 1, top = this.H + 0.2;
    const room = (c) => this.ground.cols[c].length + this.loose.filter((b) => b.c === c).length < this.H && !this.loose.some((b) => b.c === c && b.y > top - 1.05);
    const put = (foam) => {
      const cols = [...Array(this.W).keys()].filter(room);
      if (!cols.length) return false;
      // las columnas bajas reciben un poco más
      const ws = cols.map((c) => 1 + (this.H - this.ground.cols[c].length) * 0.12);
      let r = this.rng() * ws.reduce((a, b) => a + b, 0), c = cols[0];
      for (let i = 0; i < cols.length; i++) { r -= ws[i]; if (r <= 0) { c = cols[i]; break; } }
      const b = this.block(c);
      if (this.wouldMatch(c, this.ground.cols[c].length, b.kind)) b.kind = this.pick();
      if (foam) b.foam = 99;
      else if (this.specials && ++this.sinceSpecial > 45 && this.rng() < 0.08) { const k = this.rng(); b.special = !this.given++ || k < 0.64 ? 'cohete' : k < 0.82 ? 'globo' : 'pulpo'; this.sinceSpecial = 0; }
      b.y = top;
      this.loose.push(b);
      return true;
    };
    this.spawnT -= dt * calm * (this.fast ? 4 : 1) * (this.rush > 0 ? 2.4 : 1);
    if (this.spawnT <= 0) {
      put(false);
      if (this.first > 0) { this.first--; this.spawnT += 0.13 + this.rng() * 0.08; } else this.spawnT += (0.7 + this.rng() * 0.6) / (this.world.rate * this.level_.rate * (1 + (this.level - 1) * this.level_.ramp));
      if (this.spawnT < 0) this.spawnT = 0;
    }
    if (this.garbage > 0 && (this.garbageT -= dt) <= 0) { this.garbageT = 0.11; if (put(true)) this.garbage--; }
  }

  moveLoose(dt) {
    const speed = this.world.fall * (this.active ? 0.4 : 1) * (this.fast ? 2.6 : 1) * (this.rush > 0 ? 1.8 : 1) * (1 + (this.level_.rate - 1) * 0.5);
    this.loose.sort((a, b) => a.y - b.y);
    const dirty = new Set();
    this.loose = this.loose.filter((b) => {
      b.y -= speed * dt;
      let S = null, top = -1;
      for (const X of this.all()) {
        const n = X.cols[b.c].length;
        if (!X.ground && !n) continue;
        const base = X.y + X.off[b.c], t = base + n;
        if (b.y <= t && (X.ground || b.y >= base) && t > top) { top = t; S = X; }
      }
      if (!S) return true;
      b.dy = b.y - top;
      b.s = S;
      if (!S.cols[b.c].length) S.off[b.c] = Math.round(top - S.y);
      S.cols[b.c].push(b);
      if (b.foam) b.foam = FOAM_TIME + 0.6;
      dirty.add(S);
      this.emit('land', { b });
      return false;
    });
    for (const S of dirty) this.check(S);
  }

  moveRafts(dt) {
    const w = this.world, calm = !!this.active, heavy = 1 - this.tide * 0.45;
    for (const R of this.rafts) {
      if (R.fly) R.v += 34 * dt;
      else if (R.v > 0) R.v -= w.g * heavy * dt * (R.v < 1.2 ? 0.6 : 1);   // se queda un momento arriba
      else R.v = Math.max(-w.sink * heavy * (calm ? 0.4 : 1), R.v - w.g * heavy * 0.5 * dt);
      R.y += R.v * dt;
      const out = [];
      for (let c = 0; c < this.W; c++) {
        const col = R.cols[c];
        while (col.length && R.y + R.off[c] + col.length - 1 >= this.H) out.push(col.pop());
      }
      if (out.length) this.launch(R, out);
    }
    this.rafts = this.rafts.filter((R) => { if (this.size(R)) return true; this.finish(R); return false; });
    this.dock();
    for (const R of [...this.rafts]) if (R.v < 0) this.touchdown(R);
  }

  launch(R, out) {
    R.sent += out.length;
    this.stats.launched += out.length;
    this.stats.raft = Math.max(this.stats.raft, R.sent);
    this.score += out.length * 25 * (R.boosts + (this.active?.n || 0));
    if (this.active) this.active.bonus += out.length * 25 * this.active.n;
    this.fill(out.length * 0.0015);
    for (const b of out) if (b === this.held) this.release();
    this.emit('launch', { blocks: out, raft: R });
  }

  /** Un grupo se acabó (salió entero o aterrizó): se cuenta lo que mandó. */
  finish(R) {
    if (!R.sent) return;
    const foam = Math.floor(Math.max(0, R.sent - 3) * 0.45 + (R.boosts - 1) * 2);
    this.emit('finish', { sent: R.sent, boosts: R.boosts, foam });
    R.sent = 0;
  }

  /** Un grupo que sube alcanza a otro: se juntan y siguen como uno solo. */
  dock() {
    for (const A of this.rafts) {
      for (const B of this.rafts) {
        if (A === B || A.v <= B.v || A.gone || B.gone) continue;
        const hit = A.cols.some((l, c) => l.length && B.cols[c].length && A.y + A.off[c] < B.y + B.off[c] && A.y + A.off[c] + l.length >= B.y + B.off[c]);
        if (!hit) continue;
        const na = this.size(A), nb = this.size(B);
        for (let c = 0; c < this.W; c++) {
          const list = B.cols[c];
          if (!list.length) continue;
          const base = B.y + B.off[c];
          if (!A.cols[c].length) A.off[c] = Math.round(base - A.y);
          const start = A.y + A.off[c] + A.cols[c].length;
          list.forEach((b, i) => { b.dy += base + i - (start + i); b.s = A; });
          A.cols[c].push(...list);
          B.cols[c] = [];
        }
        A.v = (A.v * na + B.v * nb) / (na + nb); if (A.fly || B.fly) this.fly(A);
        A.boosts = Math.max(A.boosts, B.boosts);
        A.sent += B.sent;
        B.gone = true;
        this.emit('dock', { raft: A });
        this.check(A);
      }
    }
    this.rafts = this.rafts.filter((R) => !R.gone);
  }

  touchdown(R) {
    const G = this.ground, cols = [...Array(this.W).keys()].filter((c) => R.cols[c].length);
    const hit = cols.filter((c) => R.y + R.off[c] <= G.cols[c].length);
    if (!hit.length) return;
    this.rafts.splice(this.rafts.indexOf(R), 1);
    for (const c of cols) {
      const list = R.cols[c];
      if (hit.includes(c)) {
        const base = R.y + R.off[c], start = G.cols[c].length;
        for (const b of list) { b.dy += base - start; b.s = G; b.carry = R.boosts; b.carryT = this.t + CARRY; if (b.foam) b.foam = FOAM_TIME; }
        G.cols[c].push(...list);
      } else {
        const S = this.struct();
        Object.assign(S, { y: R.y, v: R.v, boosts: R.boosts });
        S.off[c] = R.off[c];
        S.cols[c] = list;
        for (const b of list) b.s = S;
        this.rafts.push(S);
      }
    }
    this.finish(R);
    this.emit('touchdown', { cols: hit });
    this.check(G);
  }

  foam(dt) {
    let woke = false;
    this.ground.cols.forEach((col, c) => col.forEach((b, r) => {
      if (!b.foam) return;
      if (b.foam > FOAM_TIME + 1) b.foam = FOAM_TIME;
      if ((b.foam -= dt) > 0) return;
      b.foam = 0;
      b.kind = this.pick();
      for (let k = 0; k < 2 && this.wouldMatch(c, r, b.kind); k++) b.kind = this.pick();
      woke = true;
    }));
    if (woke) this.check(this.ground);
  }

  danger(dt) {
    for (let c = 0; c < this.W; c++) {
      if (this.ground.cols[c].length < this.H) { this.full[c] = 0; continue; }
      this.full[c] += dt * (this.active ? 0.3 : 1);
      if (this.full[c] >= this.grace) { this.over = true; this.release(); this.emit('over', { col: c }); return; }
    }
  }

  /** 0 = tranquilo, 1 = a punto de perder. */
  get alarm() { return Math.max(...this.full) / this.grace; }
  /** 0 = pozo vacío, 1 = lleno. Mezcla la columna más alta con la media; manda sobre la música. */
  get pressure() {
    const h = this.ground.cols.map((l) => l.length / this.H), top = Math.max(...h), avg = h.reduce((a, b) => a + b, 0) / this.W;
    return Math.max(this.alarm > 0 ? 0.85 + this.alarm * 0.15 : 0, Math.min(0.9, Math.max(0, (top * 0.5 + avg * 0.5 - 0.3) / 0.6)));
  }
  // ------------------------------------------------------------ trampas del villano
  plot(dt) {
    const was = this.trickT; this.trickT -= dt;
    if (was > WARN && this.trickT <= WARN) { this.nextTrick = this.trickKind === 'todas' ? TRICKS[Math.floor(this.rng() * TRICKS.length)] : this.trickKind; this.emit('warn', { trick: this.nextTrick }); }
    if (this.trickT <= 0) { this.trickT = this.level_.every * (0.85 + this.rng() * 0.3); this.trick(this.nextTrick); }
  }

  trick(kind) {
    const G = this.ground, rnd = (n) => Math.floor(this.rng() * n), W = this.W;
    this.release();
    const some = (n) => { const l = G.cols.flat().filter((b) => !b.foam && !b.special && !b.ice), out = []; while (out.length < n && l.length) out.push(l.splice(rnd(l.length), 1)[0]); return out; };
    let hit = [];
    if (kind === 'soplido') { // las tres de arriba de cada columna cambian de sitio
      const at = []; G.cols.forEach((l, c) => { for (let i = Math.max(0, l.length - 3); i < l.length; i++) at.push([c, i]); });
      for (let i = at.length - 1; i > 0; i--) { const j = rnd(i + 1); if (i !== j) this.swap(G, ...at[i], ...at[j]); }
      hit = at.map(([c, i]) => G.cols[c][i]);
    } else if (kind === 'baraja') { // tres columnas se dan la vuelta
      const cs = [...Array(W).keys()].sort(() => this.rng() - 0.5).slice(0, 3);
      for (const c of cs) { const l = G.cols[c], n = l.length - 1; l.forEach((b, i) => { b.dy += i - (n - i); }); l.reverse(); hit.push(...l); }
    } else if (kind === 'ciclon') { // todas las columnas dan un paso a la derecha
      G.cols.unshift(G.cols.pop()); G.cols.forEach((l, c) => l.forEach((b) => { b.dx += b.c - c; b.c = c; })); this.full.unshift(this.full.pop()); hit = G.cols.flat();
    } else if (kind === 'canon') this.receive(W + 2);
    else if (kind === 'tinta') this.ink = 6.5;
    else if (kind === 'prisa') this.rush = 6;
    else if (kind === 'hielo') { hit = some(W); for (const b of hit) b.ice = 8; } else if (kind === 'mordisco') { hit = some(W); for (const b of hit) b.foam = FOAM_TIME + 0.9; }
    this.emit('trick', { trick: kind, cells: hit });
    this.check(G);
  }

  receive(n) { this.garbage = Math.min(40, this.garbage + n); }
}
