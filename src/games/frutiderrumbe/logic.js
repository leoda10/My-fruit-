// Frutiderrumbe: reglas del juego, sin nada de gráficos (así se pueden probar solas).
//
// Caen paquetes de cajitas de fruta. Una fila llena se exprime y se hace jugo.
// Lo que queda suelto encima se derrumba en bloque y puede llenar otras filas
// (combo). Cada ciertas filas llega una semilla dorada que revienta a su alrededor.

export const W = 8;
export const H = 14;
const ROWS = H + 4;          // filas de sobra por encima del borde
const ROWS_PER_LEVEL = 7;
const ROWS_PER_SEED = 6;
const LOCK_DELAY = 0.45;     // tiempo para acomodar la pieza cuando ya tocó fondo
const MAX_RESETS = 12;
const CLEAR_TIME = 0.55;
const FALL_TIME = 0.34;
const SPAWN_TIME = 0.1;
const POINTS = [0, 100, 260, 480, 800, 1200];

// Paquetes propios, de 2 a 5 cajitas. n = lado del cuadro en el que giran.
export const PIECES = {
  par: { n: 2, fruit: 'limon', cells: [[0, 0], [1, 0]], w: 3, from: 1 },
  palito: { n: 3, fruit: 'naranja', cells: [[0, 1], [1, 1], [2, 1]], w: 4, from: 1 },
  codo: { n: 2, fruit: 'kiwi', cells: [[0, 0], [1, 0], [0, 1]], w: 5, from: 1 },
  caja: { n: 2, fruit: 'fresa', cells: [[0, 0], [1, 0], [0, 1], [1, 1]], w: 3, from: 1 },
  copa: { n: 3, fruit: 'uva', cells: [[0, 1], [0, 0], [1, 0], [2, 0], [2, 1]], w: 2, from: 2 },
  escalera: { n: 3, fruit: 'mora', cells: [[0, 2], [0, 1], [1, 1], [1, 0], [2, 0]], w: 1.4, from: 3 },
  estrella: { n: 3, fruit: 'durazno', cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], w: 0.9, from: 4 },
  semilla: { n: 1, fruit: 'dorada', cells: [[0, 0]], w: 0, from: 1 },
};

export const fallInterval = (level) => Math.max(0.085, 0.8 * Math.pow(0.84, level - 1));

export class Logic {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.reset();
  }

  reset() {
    this.grid = Array.from({ length: ROWS }, () => Array(W).fill(null)); // grid[fila][columna], fila 0 = abajo
    this.score = 0;
    this.rows = 0;
    this.level = 1;
    this.chain = 0;
    this.best = 0;       // mejor combo de la partida
    this.seedAt = ROWS_PER_SEED;
    this.pieceId = 0;
    this.last = null;
    this.piece = null;
    this.next = this.draw();
    this.phase = 'spawn';
    this.timer = 0.4;
    this.soft = false;
    this.events = [];
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  drain() { const e = this.events; this.events = []; return e; }

  draw() {
    if (this.rows >= this.seedAt) { this.seedAt = this.rows + ROWS_PER_SEED; return 'semilla'; }
    const bag = Object.entries(PIECES).filter(([k, p]) => p.w && p.from <= this.level).map(([k, p]) => [k, k === this.last ? p.w * 0.35 : p.w]);
    let r = this.rng() * bag.reduce((s, b) => s + b[1], 0);
    for (const [k, w] of bag) { r -= w; if (r <= 0) return (this.last = k); }
    return (this.last = bag[0][0]);
  }

  // ------------------------------------------------------------ pieza activa
  cellsOf(p = this.piece) { return p.cells.map(([x, y]) => [p.x + x, p.y + y]); }

  fits(cells, x, y) {
    return cells.every(([cx, cy]) => {
      const gx = x + cx, gy = y + cy;
      return gx >= 0 && gx < W && gy >= 0 && gy < ROWS && !this.grid[gy][gx];
    });
  }

  spawn() {
    const type = this.next, def = PIECES[type];
    this.next = this.draw();
    const cells = def.cells.map((c) => [...c]);
    const top = Math.max(...cells.map((c) => c[1]));
    const p = { type, fruit: def.fruit, n: def.n, cells, x: Math.floor((W - def.n) / 2), y: H - 1 - top, id: ++this.pieceId };
    this.fallT = 0;
    this.lockT = 0;
    this.resets = 0;
    if (!this.fits(p.cells, p.x, p.y)) { this.piece = null; this.lose(p); return; }
    this.piece = p;
    this.phase = 'play';
    this.emit('spawn', { piece: p });
  }

  grounded() { const p = this.piece; return !this.fits(p.cells, p.x, p.y - 1); }

  touched() { if (this.lockT > 0 && this.resets < MAX_RESETS) { this.lockT = 0; this.resets++; } }

  move(dx) {
    const p = this.piece;
    if (this.phase !== 'play' || !this.fits(p.cells, p.x + dx, p.y)) return false;
    p.x += dx;
    this.touched();
    this.emit('move', { dx });
    return true;
  }

  /** dir = 1: hacia la derecha (reloj); -1: al revés. Si no cabe, prueba a hacerse a un lado. */
  rotate(dir = 1) {
    const p = this.piece;
    if (this.phase !== 'play') return false;
    if (p.type === 'semilla') return false;
    const m = p.n - 1;
    const cells = p.cells.map(([x, y]) => (dir > 0 ? [y, m - x] : [m - y, x]));
    for (const [kx, ky] of [[0, 0], [1, 0], [-1, 0], [0, -1], [0, 1], [1, 1], [-1, 1], [2, 0], [-2, 0]]) {
      if (this.fits(cells, p.x + kx, p.y + ky)) {
        p.cells = cells;
        p.x += kx;
        p.y += ky;
        this.touched();
        this.emit('rotate', { dir });
        return true;
      }
    }
    return false;
  }

  dropDistance() {
    const p = this.piece;
    let d = 0;
    while (this.fits(p.cells, p.x, p.y - d - 1)) d++;
    return d;
  }

  hardDrop() {
    if (this.phase !== 'play') return false;
    const d = this.dropDistance();
    this.piece.y -= d;
    this.score += d;
    this.lock(d);
    return true;
  }

  lock(drop = 0) {
    const p = this.piece, cells = [];
    for (const [x, y] of this.cellsOf(p)) cells.push((this.grid[y][x] = { x, y, fruit: p.fruit, id: p.id }));
    this.piece = null;
    this.chain = 0;
    this.emit('lock', { cells, drop });
    if (p.type === 'semilla') this.burst(cells[0]);
    else if (!this.checkRows()) this.settle();
  }

  // ------------------------------------------------------------ jugo, semillas y derrumbes
  remove(cells, data) {
    for (const c of cells) this.grid[c.y][c.x] = null;
    this.phase = 'clear';
    this.timer = CLEAR_TIME;
    this.emit('clear', { cells, chain: this.chain, ...data });
  }

  burst(seed) {
    const cells = [];
    for (let y = seed.y - 1; y <= seed.y + 1; y++) {
      for (let x = seed.x - 1; x <= seed.x + 1; x++) if (this.grid[y]?.[x]) cells.push(this.grid[y][x]);
    }
    const pts = 40 * cells.length * this.level;
    this.score += pts;
    this.remove(cells, { kind: 'seed', at: seed, count: 0, pts });
  }

  checkRows() {
    const full = [];
    for (let y = 0; y < ROWS; y++) if (this.grid[y].every(Boolean)) full.push(y);
    if (!full.length) return false;
    this.chain++;
    this.best = Math.max(this.best, this.chain);
    const pts = POINTS[Math.min(full.length, POINTS.length - 1)] * this.chain * this.level;
    this.score += pts;
    this.rows += full.length;
    this.remove(full.flatMap((y) => [...this.grid[y]]), { kind: 'rows', rows: full, count: full.length, pts });
    const level = 1 + Math.floor(this.rows / ROWS_PER_LEVEL);
    if (level > this.level) { this.level = level; this.emit('level', { level }); }
    return true;
  }

  /** Grupos de cajitas del mismo paquete que siguen pegadas: caen juntas. */
  groups() {
    const seen = new Set(), out = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < W; x++) {
        const c = this.grid[y][x];
        if (!c || seen.has(c)) continue;
        const g = [], stack = [c];
        seen.add(c);
        while (stack.length) {
          const k = stack.pop();
          g.push(k);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const o = this.grid[k.y + dy]?.[k.x + dx];
            if (o && o.id === k.id && !seen.has(o)) { seen.add(o); stack.push(o); }
          }
        }
        out.push(g);
      }
    }
    return out;
  }

  collapse() {
    const groups = this.groups(), from = new Map();
    for (let moved = true; moved;) {
      moved = false;
      for (const g of groups) {
        for (const c of g) this.grid[c.y][c.x] = null;
        const free = g.every((c) => c.y > 0 && !this.grid[c.y - 1][c.x]);
        if (free) {
          for (const c of g) { if (!from.has(c)) from.set(c, c.y); c.y--; }
          moved = true;
        }
        for (const c of g) this.grid[c.y][c.x] = c;
      }
    }
    return from;
  }

  settle() {
    for (let y = H; y < ROWS; y++) if (this.grid[y].some(Boolean)) { this.lose(null); return; }
    this.phase = 'spawn';
    this.timer = SPAWN_TIME;
  }

  lose(piece) { this.phase = 'over'; this.emit('over', { piece }); }

  /** Qué tan lleno está (0 a 1), contando la columna más alta de las del centro y el promedio. */
  danger() {
    let max = 0;
    for (let x = 0; x < W; x++) for (let y = ROWS - 1; y >= 0; y--) if (this.grid[y][x]) { max = Math.max(max, y + 1); break; }
    return Math.min(1, max / H);
  }

  update(dt) {
    if (this.phase === 'over') return;
    if (this.phase === 'play') {
      const p = this.piece;
      if (this.grounded()) {
        this.fallT = 0;
        this.lockT += this.soft ? dt * 2.5 : dt;
        if (this.lockT >= LOCK_DELAY) this.lock();
        return;
      }
      this.fallT += dt;
      const step = this.soft ? Math.min(0.045, fallInterval(this.level)) : fallInterval(this.level);
      while (this.fallT >= step && !this.grounded()) {
        this.fallT -= step;
        p.y--;
        this.lockT = 0;
        if (this.soft) this.score++;
        this.emit('step', { soft: this.soft });
      }
      return;
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    if (this.phase === 'clear') {
      const from = this.collapse();
      if (from.size) { this.phase = 'fall'; this.timer = FALL_TIME; this.emit('fall', { cells: [...from.keys()] }); }
      else if (!this.checkRows()) this.settle();
    } else if (this.phase === 'fall') {
      if (!this.checkRows()) this.settle();
    } else if (this.phase === 'spawn') this.spawn();
  }
}
