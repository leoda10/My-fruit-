import { tile } from './fruits.js';
import { PIECES } from './logic.js';

// Botones, marcador, letreros y gestos del minijuego.
const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const HTML = `
  <div class="fr-alarm"></div>
  <div class="fr-score">
    <div class="fr-next"><small>Sigue</small><canvas width="192" height="192"></canvas></div>
    <dl>
      <div class="pts"><dt>Puntos</dt><dd data-k="score">0</dd></div>
      <div><dt>Filas</dt><dd data-k="rows">0</dd></div>
      <div><dt>Nivel</dt><dd data-k="level">1</dd></div>
      <div class="rec"><dt>Récord</dt><dd data-k="record">0</dd></div>
    </dl>
  </div>
  <div class="fr-top">
    <button data-a="pause" aria-label="Pausa">${icon('M8 5v14M16 5v14')}</button>
    <button data-a="exit" aria-label="Volver a la casa">${icon('M6 6l12 12M18 6 6 18')}</button>
  </div>
  <div class="fr-pad left">
    <button data-hold="-1" aria-label="Izquierda">${icon('M15 5l-7 7 7 7')}</button>
    <button data-hold="soft" aria-label="Bajar más rápido">${icon('M5 9l7 7 7-7')}</button>
    <button data-hold="1" aria-label="Derecha">${icon('M9 5l7 7-7 7')}</button>
  </div>
  <div class="fr-pad right">
    <button data-tap="turn" class="turn" aria-label="Girar">${icon('M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5')}</button>
    <button data-tap="drop" class="drop" aria-label="Soltar de golpe">${icon('M12 3v11M6 9l6 6 6-6M5 20h14')}</button>
  </div>
  <div class="fr-say" role="status"></div>
  <div class="fr-pops" aria-live="polite"></div>
  <div class="fr-flash"></div>
  <div class="overlay fr-card hidden" role="dialog" aria-modal="true"><div class="card"></div></div>`;

const CARDS = {
  menu: () => `
    <h2>Frutiderrumbe</h2>
    <p>Acomoda las cajitas de fruta. Si llenas una fila de lado a lado, ¡se hace jugo!</p>
    <ul class="fr-how">
      <li><span>En iPad</span> Desliza para mover, toca para girar y desliza rápido hacia abajo para soltar. También hay botones.</li>
      <li><span>Con teclado</span> Flechas para mover y girar, espacio para soltar, P para pausar.</li>
      <li><span>Semilla dorada</span> Revienta todo lo que tiene alrededor.</li>
    </ul>
    <p>No dejes que el montón llegue hasta arriba… tu fresa se asusta.</p>
    <div class="fr-row"><button class="go" data-a="start">Jugar</button><button data-a="exit">Volver</button></div>`,
  pause: () => `
    <h2>Pausa</h2>
    <div class="fr-row"><button class="go" data-a="resume">Seguir</button><button data-a="exit">Volver a la casa</button></div>`,
};

export class Panel {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('mini');
    this.el.innerHTML = HTML;
    const $ = (s) => this.el.querySelector(s);
    this.card = $('.fr-card');
    this.pops = $('.fr-pops');
    this.sayEl = $('.fr-say');
    this.sayT = 0;
    this.next = $('.fr-next canvas');
    this.out = Object.fromEntries([...this.el.querySelectorAll('[data-k]')].map((e) => [e.dataset.k, e]));
    this.shown = {};
    this.buttons();
    this.gestures();
    this.keys();
  }

  buttons() {
    const g = this.game;
    this.el.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'start') g.start();
      if (a === 'resume') g.pause(false);
      if (a === 'pause') g.pause(true);
      if (a === 'exit') g.exit();
    });
    for (const b of this.el.querySelectorAll('[data-hold], [data-tap]')) {
      const { hold, tap } = b.dataset;
      const up = () => {
        b.classList.remove('on');
        if (hold === 'soft') g.soft(false); else if (hold) g.release(+hold);
      };
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        b.setPointerCapture?.(e.pointerId);
        b.classList.add('on');
        if (hold === 'soft') g.soft(true);
        else if (hold) g.hold(+hold);
        else if (tap === 'turn') g.turn(1);
        else g.drop();
      });
      b.addEventListener('pointerup', up);
      b.addEventListener('pointercancel', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  /** Deslizar = mover, tocar = girar, deslizar rápido hacia abajo = soltar. */
  gestures() {
    const g = this.game;
    let d = null;
    this.el.addEventListener('pointerdown', (e) => {
      if (d || g.mode !== 'play' || e.target.closest('button, .overlay')) return;
      this.el.setPointerCapture?.(e.pointerId);
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false, piece: g.logic.pieceId };
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      const step = Math.max(20, g.unit * 0.8);
      while (Math.abs(e.clientX - d.x) >= step) {
        const s = Math.sign(e.clientX - d.x);
        d.x += s * step;
        d.moved = true;
        g.slide(s);
      }
      const slow = performance.now() - d.t > 230;
      // arrastrar despacio hacia abajo la baja más rápido (solo a la pieza con la que empezó)
      g.soft(slow && e.clientY - d.y0 > step * 1.2 && Math.abs(e.clientX - d.x0) < step * 3 && d.piece === g.logic.pieceId);
    });
    const end = (e) => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0, ms = performance.now() - d.t;
      g.soft(false);
      if (e.type === 'pointerup' && d.piece === g.logic.pieceId) {
        if (dy > 55 && dy > Math.abs(dx) * 1.4 && ms < 300) g.drop();
        else if (!d.moved && Math.hypot(dx, dy) < 14 && ms < 350) g.turn(1);
      }
      d = null;
    };
    this.el.addEventListener('pointerup', end);
    this.el.addEventListener('pointercancel', end);
  }

  keys() {
    const g = this.game;
    window.addEventListener('keydown', (e) => {
      if (!g.active || e.ctrlKey || e.metaKey) return;
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'p') { if (!e.repeat) g.pause(g.mode === 'play'); return; }
      if (g.mode !== 'play') return;
      const act = {
        arrowleft: () => g.hold(-1), a: () => g.hold(-1), arrowright: () => g.hold(1), d: () => g.hold(1),
        arrowdown: () => g.soft(true), s: () => g.soft(true), arrowup: () => g.turn(1), w: () => g.turn(1), x: () => g.turn(1),
        z: () => g.turn(-1), ' ': () => g.drop(),
      }[k];
      if (!act) return;
      e.preventDefault();
      if (!e.repeat) act();
    });
    window.addEventListener('keyup', (e) => {
      if (!g.active) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') g.release(-1);
      if (k === 'arrowright' || k === 'd') g.release(1);
      if (k === 'arrowdown' || k === 's') g.soft(false);
    });
    window.addEventListener('blur', () => { if (g.active) g.pause(g.mode === 'play'); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && g.active && g.mode === 'play') g.pause(true); });
  }

  // ------------------------------------------------------------ marcador
  stats(L, record) {
    const v = { score: L.score, rows: L.rows, level: L.level, record: Math.max(record, L.score) };
    for (const k in v) {
      if (this.shown[k] === v[k]) continue;
      this.shown[k] = v[k];
      this.out[k].textContent = v[k].toLocaleString('es');
    }
    if (this.shown.next !== L.pieceId + L.next) {
      this.shown.next = L.pieceId + L.next;
      this.drawNext(L.next);
    }
  }

  drawNext(type) {
    const x = this.next.getContext('2d'), p = PIECES[type], s = 52;
    x.clearRect(0, 0, 192, 192);
    const xs = p.cells.map((c) => c[0]), ys = p.cells.map((c) => c[1]);
    const ox = 96 - ((Math.min(...xs) + Math.max(...xs) + 1) / 2) * s, oy = 96 + ((Math.min(...ys) + Math.max(...ys) + 1) / 2) * s;
    for (const [cx, cy] of p.cells) x.drawImage(tile(p.fruit), ox + cx * s, oy - (cy + 1) * s, s, s);
  }

  // ------------------------------------------------------------ letreros
  show(id) {
    this.card.classList.toggle('hidden', !id);
    this.el.classList.toggle('playing', !id);
    if (id) { this.card.firstElementChild.innerHTML = CARDS[id](); this.focus(); }
  }

  focus() { this.card.querySelector('.go')?.focus({ preventScroll: true }); }

  result(L, record, isNew) {
    const n = (v) => v.toLocaleString('es');
    this.card.classList.remove('hidden');
    this.el.classList.remove('playing');
    this.card.firstElementChild.innerHTML = `
      <h2>${isNew ? '¡Nuevo récord!' : '¡Se derrumbó todo!'}</h2>
      <p class="fr-total${isNew ? ' new' : ''}">${n(L.score)}<small> puntos</small></p>
      <p>${L.rows} ${L.rows === 1 ? 'fila' : 'filas'} de jugo · nivel ${L.level}${L.best > 1 ? ` · combo ×${L.best}` : ''}${isNew ? '' : ` · récord ${n(record)}`}</p>
      <div class="fr-row"><button class="go" data-a="start">Otra vez</button><button data-a="exit">Volver a la casa</button></div>`;
    this.focus();
  }

  pop(text, kind = '') {
    const e = document.createElement('div');
    e.className = 'fr-pop ' + kind;
    e.textContent = text;
    this.pops.append(e);
    setTimeout(() => e.remove(), 1150);
    while (this.pops.children.length > 2) this.pops.firstChild.remove();
  }

  float([x, y], text) {
    const e = document.createElement('div');
    e.className = 'fr-float';
    e.style.left = x + '%';
    e.style.top = y + '%';
    e.textContent = text;
    this.el.append(e);
    setTimeout(() => e.remove(), 1000);
  }

  say(text) { if (!text) { this.sayT = 0; this.sayEl.classList.remove('on'); return; } this.sayEl.textContent = text; this.sayEl.classList.add('on'); this.sayT = 1.7; }

  tick(dt) {
    if (this.sayT > 0) {
      const [x, y] = this.game.project(this.game.berry.head());
      this.sayEl.style.left = Math.min(x, 100 - (this.sayEl.offsetWidth / 2 + 8) / this.el.offsetWidth * 100) + '%';
      this.sayEl.style.top = y + '%';
      this.sayT -= dt;
      if (this.sayT <= 0) this.sayEl.classList.remove('on');
    }
  }

  alarm(on) { this.el.classList.toggle('alarm', on); }
  center(x) { this.pops.style.left = x - 50 + '%'; this.pops.style.right = 50 - x + '%'; }
  playing(on) { this.el.classList.toggle('playing', on); }
  fallen(on) { this.el.classList.toggle('fallen', on); }
  flash() {
    const f = this.el.querySelector('.fr-flash');
    f.classList.remove('on');
    void f.offsetWidth;
    f.classList.add('on');
  }
}
