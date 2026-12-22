import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { boxUV, TEX } from '../../world/paint.js';
import { Particles } from '../../world/Particles.js';
import { toonify } from '../../world/toon.js';
import { Berry, outlineSkeleton } from './Berry.js';
import { Bones } from './Bones.js';
import { FRUITS, material } from './fruits.js';
import { H, Logic, W } from './logic.js';
import { Panel } from './Panel.js';

// Frutiderrumbe: junta las reglas (logic.js), la escena 3D, la fresa que
// reacciona (Berry.js) y los botones y letreros (Panel.js).
// 1 unidad = 1 cajita. El tablero va de x=-4 a 4 y de y=0 a 14.

const FLOOR = -0.57;
const ease = (k) => k * k * (3 - 2 * k);
const back = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
const cx = (x) => x - W / 2 + 0.5;
const rand = (a, b) => a + Math.random() * (b - a);
const QUARTER = Math.PI / 2;

// ritmo propio de 32 pasos (corcheas) y su bajo; 0 = silencio
const MELODY = [659, 0, 784, 659, 587, 0, 523, 0, 440, 523, 587, 0, 659, 0, 0, 0, 698, 0, 880, 698, 659, 0, 523, 0, 587, 494, 523, 0, 392, 0, 0, 0];
const BASS = [131, 196, 165, 196, 110, 165, 131, 165, 175, 262, 220, 262, 98, 147, 123, 147];

export class Frutiderrumbe {
  constructor({ gltfScene, petRoot, footY, audio, state, onExit }) {
    this.audio = audio;
    this.state = state;
    this.petRoot = petRoot;
    this.footY = footY;
    this.onExit = onExit;
    this.active = false;
    this.mode = 'menu'; // menu | ready | play | pause | losing | over
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 1, 160);
    this.look = new THREE.Vector3();
    this.eye = new THREE.Vector3();
    this.shake = 0;
    this.calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
    this.fx = new Particles(this.scene);
    this.logic = new Logic();
    this.cells = new Set();   // cajitas colocadas: { x, y, fruit, v: { mesh, y, vy, sq, delay } }
    this.dying = [];
    this.bodies = [];
    this.pool = [];
    this.geo = new RoundedBoxGeometry(0.98, 0.98, 0.98, 2, 0.09);
    this.white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.v = new THREE.Vector3();
    this.buildScene(gltfScene);
    this.stoolBox = new THREE.Box3();
    this.bones = new Bones(this.skel, {
      fx: this.fx, audio,
      world: { scene: this.scene, ground: (x, z, y, r) => this.groundAt(x, z, y, r), bounds: () => this.bounds, shove: (p, r) => this.shove(p, r) },
    });
    this.panel = new Panel(this);
  }

  /** El cráneo, al rodar, avienta las cajitas que tiene encima o enfrente. */
  shove(p, r) {
    for (const b of this.bodies) {
      if (!b.cell || !b.rest || (b.shoved || 0) > 2) continue;
      const q = b.mesh.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
      if (d > r + 0.45 || q.y < p.y - r * 0.45) continue;
      b.shoved = (b.shoved || 0) + 1;
      b.rest = false;
      b.bounce = 1;
      b.slips = 0;
      this.heap.set(b.heapKey, this.heap.get(b.heapKey) - 1);
      b.vel.set((dx / d) * 4.5, 3.4, (dz / d) * 3);
      b.spin.set((dz / d) * 6, 0, (-dx / d) * 6);
    }
  }

  /** Altura del piso en un punto: el banquito, el montón de cajitas o el pasto. */
  groundAt(x, z, y, r) {
    const s = this.stoolBox;
    if (this.stool.visible && y > s.max.y - 0.3 && x > s.min.x && x < s.max.x && z > s.min.z && z < s.max.z) return s.max.y;
    // un hueso ancho se apoya en la segunda más alta que toca: ni enterrado ni flotando sobre una torre
    const under = [];
    const d = Math.min(r * 0.75, 1.5);
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      under.push(this.heap?.get(Math.round((x + i * d) / 1.05) + ',' + Math.round((z + j * d) / 1.05)) || 0);
    }
    const n = under.sort((a, b) => b - a)[1];
    return FLOOR + n * 0.94 + (n ? 0.55 : 0);
  }

  // ------------------------------------------------------------ escena
  buildScene(g) {
    const s = this.scene;
    toonify(g, { shadows: false });
    const get = (n) => g.getObjectByName(n);
    s.background = skyTexture();
    s.add(new THREE.HemisphereLight(0xffffff, 0xd9e8b8, 1.75));
    const sun = new THREE.DirectionalLight(0xfff2dc, 1.7);
    sun.position.set(-5, 14, 16);
    s.add(sun);

    // madera con vetas, como los muebles de la casa
    const wood = {};
    const woody = (m, su, sv) => {
      boxUV(m, su, sv, true);
      wood[m.material.name] ??= new THREE.MeshLambertMaterial({ color: m.material.color, map: this.wood });
      m.material = wood[m.material.name];
    };
    this.wood = TEX.wood();
    this.skel = get('Skel');
    this.skel.removeFromParent();
    outlineSkeleton(this.skel);

    this.frame = get('Frame');
    this.frame.removeFromParent();
    s.add(this.frame);
    this.parts = [];
    this.frame.traverse((o) => {
      if (!o.isMesh) return;
      if (/^(Post|Base|Back)/.test(o.name)) woody(o, 0.6, 0.22);
      this.parts.push({ mesh: o, p: o.position.clone(), r: o.rotation.clone(), name: o.name });
    });
    this.brass = this.parts.find((p) => /^Cap/.test(p.name)).mesh.material;
    this.brassColor = this.brass.color.clone();

    // fondo oscuro detrás de las tablas, para que no se cuele el cielo
    this.backdrop = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 14.1), new THREE.MeshBasicMaterial({ color: 0x2a1512 }));
    this.backdrop.position.set(0, 7.05, -0.74);
    s.add(this.backdrop);

    // suelo, colinas, árboles y cerca
    const grass = TEX.leaf();
    grass.repeat.set(16, 10);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 70), new THREE.MeshLambertMaterial({ color: 0x7fd05c, map: grass }));
    ground.rotation.x = -QUARTER;
    ground.position.set(0, FLOOR, -8);
    s.add(ground);
    const hillGeo = new THREE.SphereGeometry(1, 28, 14);
    for (const [x, z, r, h, c] of [[-24, -42, 20, 8, 0x8edb6c], [6, -46, 26, 10, 0x79cf5c], [32, -42, 18, 8.5, 0x99e079]]) {
      const m = new THREE.Mesh(hillGeo, new THREE.MeshLambertMaterial({ color: c }));
      m.position.set(x, FLOOR - 1, z);
      m.scale.set(r, h, 7);
      s.add(m);
    }
    const put = (name, x, z, k, ry = 0) => {
      const o = get(name).clone(true);
      o.position.set(x, FLOOR, z);
      o.scale.setScalar(k);
      o.rotation.y = ry;
      s.add(o);
      return o;
    };
    this.trees = [put('Tree', -15, -13, 1.35), put('Tree', 17, -15, 1.5, 0.6), put('Tree', -26, -22, 1.4, 1.2), put('Tree', 28, -24, 1.5, 2)];
    for (let i = -5; i <= 5; i++) put('Fence', i * 5.6, -9.5, 1);
    this.stool = put('Stool', 0, 0, 1);
    this.stool.traverse((o) => { if (o.isMesh) woody(o, 0.5, 0.5); });

    // sombras redondas pintadas
    const blob = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false });
    const shadow = (w, d) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blob);
      m.rotation.x = -QUARTER;
      m.position.y = FLOOR + 0.02;
      s.add(m);
      return m;
    };
    shadow(13, 5);
    this.stoolShadow = shadow(6, 4.6);

    // nubes que pasan
    this.clouds = [[-20, 17, 0.5], [4, 22, 0.35], [24, 15, 0.6]].map(([x, y, sp]) => {
      const c = new THREE.Group();
      for (const [dx, dy, r] of [[-2.2, 0, 1.5], [0, 0.6, 2.1], [2.3, 0, 1.6]]) {
        const m = new THREE.Mesh(hillGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        m.position.set(dx, dy, 0);
        m.scale.set(r, r * 0.72, 0.6);
        c.add(m);
      }
      c.position.set(x, y, -50);
      c.userData.speed = sp;
      s.add(c);
      return c;
    });

    // pieza activa y su huella (dónde va a caer)
    this.active3 = new THREE.Group();
    s.add(this.active3);
    this.activeMeshes = [];
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
    this.ghosts = Array.from({ length: 5 }, () => {
      const m = new THREE.Mesh(this.geo, this.ghostMat);
      m.visible = false;
      s.add(m);
      return m;
    });
  }

  mesh(fruit) {
    const m = this.pool.pop() || new THREE.Mesh(this.geo);
    m.material = material(fruit);
    m.scale.setScalar(1);
    m.rotation.set(0, 0, 0);
    m.visible = true;
    this.scene.add(m);
    return m;
  }

  free(m) { m.removeFromParent(); this.pool.push(m); }

  /** Acomoda la cámara y a la fresa según la forma de la pantalla. */
  layout(w = this.w, h = this.h) {
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    const a = w / h, c = this.camera;
    c.aspect = a;
    let height, x, y, berry;
    if (a > 1.1) {                       // horizontal: la fresa a la derecha
      height = Math.max(18.2, 23.5 / a);
      x = 0.6; y = 6.75;
      berry = { x: 8.7, y: FLOOR + 1.45, z: 0.6, s: 7.6, stool: 1 };
    } else if (a > 0.58) {               // tableta en vertical: más chica, al lado
      height = Math.max(21, 15.4 / a);
      x = 2.45; y = 6.9;
      berry = { x: 7.5, y: FLOOR + 1.45, z: 0.6, s: 6.3, stool: 1 };
    } else {                             // teléfono: parada encima del marco
      height = Math.max(25.4, 10.2 / a);
      x = 0; y = 8.6;
      berry = { x: 2.3, y: 14.25, z: -0.1, s: 3.9, stool: 0 };
    }
    this.place = berry;
    c.updateProjectionMatrix();
    const dist = height / 2 / Math.tan(THREE.MathUtils.degToRad(c.fov / 2));
    this.look.set(x, y, 0);
    this.eye.set(x - 1.2, y + 2.6, dist);
    this.unit = h / height;              // píxeles por cajita (para los gestos)
    this.stool.visible = this.stoolShadow.visible = !!berry.stool;
    this.stool.position.x = this.stoolShadow.position.x = berry.x;
    this.stool.position.z = this.stoolShadow.position.z = berry.z;
    this.stool.scale.setScalar(berry.s / 7.6);
    this.stoolBox.setFromObject(this.stool);
    const wide = (height / 2) * a * 0.86; // hasta dónde se ve, a la altura de los huesos
    this.bounds = { x0: x - wide, x1: x + wide, z1: 3.6 };
    if (this.berry) this.seat();
  }

  seat() {
    const b = this.place;
    this.berry.root.scale.setScalar(b.s);
    const fallen = ['losing', 'over'].includes(this.mode) && !b.stool;
    this.berry.home = new THREE.Vector3(b.x, fallen ? this.berry.home?.y ?? FLOOR + 2.7 : b.stool ? FLOOR + 1.45 * b.s / 7.6 : b.y, fallen ? 3.4 : b.z);
    this.panel?.center(50 - (this.look.x / (this.h / this.unit * this.camera.aspect)) * 100);
  }

  // ------------------------------------------------------------ abrir, jugar, salir
  open() {
    this.active = true;
    // se copia a la fresa tal como está ahora (si trae gorrito, juega con gorrito)
    if (this.berry) this.scene.remove(this.berry.root);
    this.berry = new Berry(this.petRoot, this.footY, this.skel, this.bones, {
      fx: this.fx, audio: this.audio, say: (t) => this.panel.say(t),
    });
    this.scene.add(this.berry.root);
    this.mode = 'menu';
    this.panel.fallen(false);
    this.panel.alarm(false);
    this.layout();
    this.clearBoard();
    this.logic.reset();
    this.panel.show('menu');
    this.panel.stats(this.logic, this.record);
  }

  get record() { return this.state.recordDerrumbe || 0; }

  start() {
    const again = this.mode === 'over';
    this.logic.reset();
    this.panel.fallen(false);
    this.panel.show(null);
    this.panel.stats(this.logic, this.record);
    this.newRecord = false;
    this.beat = 0;
    this.beatT = 0;
    this.mode = 'ready';
    this.readyT = again ? 1.7 : 1.0;
    if (again) this.rebuild(); else this.clearBoard();
    this.seat();
    if (again) this.berry.revive();
    this.panel.pop('¿Listos?', 'big');
    this.audio.play('ui');
  }

  pause(on = this.mode === 'play') {
    if (on && this.mode === 'play') {
      this.mode = 'pause';
      this.release();
      this.panel.show('pause');
      this.audio.play('ui');
    } else if (!on && this.mode === 'pause') {
      this.mode = 'play';
      this.panel.show(null);
      this.audio.play('ui');
    }
  }

  exit() {
    if (!this.active) return;
    this.active = false;
    this.release();
    this.mode = 'menu'; // se limpia todo al volver a abrir
    this.onExit();
  }

  clearBoard() {
    for (const c of this.cells) this.free(c.v.mesh);
    this.cells.clear();
    for (const d of this.dying) this.free(d.mesh);
    this.dying.length = 0;
    for (const b of this.bodies) if (b.cell) this.free(b.mesh);
    this.bodies.length = 0;
    for (const m of this.extra || []) this.free(m);
    this.extra = [];
    this.dropActive();
    for (const p of this.parts) { p.mesh.position.copy(p.p); p.mesh.rotation.copy(p.r); }
    this.rebuildT = undefined;
    this.heap = null;
    this.backdrop.visible = true;
    this.brass.color.copy(this.brassColor);
  }

  dropActive() {
    this.activeMeshes.forEach((m) => this.free(m));
    this.activeMeshes = [];
    this.ghosts.forEach((g) => { g.visible = false; });
  }

  // ------------------------------------------------------------ controles
  /** Mantener presionado izquierda/derecha repite el movimiento. */
  hold(dx) {
    if (this.mode !== 'play') return;
    this.dir = dx;
    this.dirT = 0.19;
    if (this.logic.move(dx)) this.audio.play('fMove');
  }

  release(dx) { if (dx === undefined || dx === this.dir) this.dir = 0; if (dx === undefined) this.logic.soft = false; }
  soft(on) { this.logic.soft = on && this.mode === 'play'; }
  turn(dir = 1) { if (this.mode === 'play' && this.logic.rotate(dir)) this.audio.play('fTurn'); }
  slide(dx) { if (this.mode === 'play' && this.logic.move(dx)) this.audio.play('fMove'); }
  drop() { if (this.mode === 'play') this.logic.hardDrop(); }

  // ------------------------------------------------------------ cada frame
  update(dt, time) {
    this.panel.tick(dt);
    for (const c of this.clouds) { c.position.x += c.userData.speed * dt; if (c.position.x > 42) c.position.x = -42; }
    this.trees.forEach((t, i) => { t.rotation.z = Math.sin(time * 1.1 + i * 1.7) * 0.015; });
    if (this.mode === 'pause') { this.moveCamera(dt, time); return; }

    if (this.mode === 'ready') {
      this.readyT -= dt;
      if (this.readyT <= 0) { this.mode = 'play'; this.panel.pop('¡Ya!', 'big'); this.audio.play('serve'); }
    }
    if (this.mode === 'play') {
      if (this.dir) {
        this.dirT -= dt;
        while (this.dirT <= 0) { this.dirT += 0.05; if (this.logic.move(this.dir)) this.audio.play('fMove'); else break; }
        this.dirT = Math.max(this.dirT, 0);
      }
      this.logic.update(dt);
      this.music(dt);
    }
    for (const e of this.logic.drain()) this.on(e);

    const danger = this.mode === 'play' ? this.logic.danger() : 0;
    if (this.mode === 'play' && this.logic.phase !== 'clear') this.berry.setDanger(danger);
    const alarm = this.mode === 'play' && this.berry.mood === 'scared';
    this.panel.alarm(alarm);
    this.brass.color.copy(this.brassColor);
    if (alarm) this.brass.color.lerp(RED, 0.5 + Math.sin(time * 9) * 0.5);
    if (this.mode !== 'losing' && this.mode !== 'over' && this.rebuildT === undefined) {
      this.frame.position.x = alarm ? Math.sin(time * 38) * 0.025 * this.calm : 0;
    }

    this.updateActive(dt);
    this.updateCells(dt, time, alarm);
    this.updateDying(dt);
    if (this.mode === 'losing' || this.mode === 'over') this.updateLosing(dt);
    if (this.rebuildT !== undefined) this.updateRebuild(dt);
    this.berry.update(dt, time);
    this.fx.update(dt);
    this.moveCamera(dt, time);
    if (this.mode === 'play') this.panel.stats(this.logic, this.record);
  }

  moveCamera(dt, time) {
    this.shake = Math.max(0, this.shake - dt * (1.2 + this.shake * 2.5));
    const k = this.shake * this.calm;
    this.camera.position.set(
      this.eye.x + Math.sin(time * 0.35) * 0.7 + Math.sin(time * 71) * k * 0.45,
      this.eye.y + Math.sin(time * 0.5) * 0.25 + Math.sin(time * 83) * k * 0.45, this.eye.z);
    this.camera.lookAt(this.v.copy(this.look).add(TMP.set(Math.sin(time * 67) * k * 0.3, Math.sin(time * 91) * k * 0.3, 0)));
  }

  render(renderer) { renderer.render(this.scene, this.camera); }

  music(dt) {
    this.beatT -= dt;
    if (this.beatT > 0) return;
    const fast = this.berry.mood === 'scared' ? 0.72 : this.berry.mood === 'worried' ? 0.87 : 1;
    this.beatT += Math.max(0.12, 0.2 - this.logic.level * 0.006) * fast;
    if (this.beatT < 0) this.beatT = 0;
    const n = this.beat++;
    const m = MELODY[n % 32];
    if (m) this.audio.note(m, 0.13, 'square', 0.013);
    if (n % 2 === 0) this.audio.note(BASS[(n / 2) % 16], 0.17, 'triangle', 0.04);
    if (n % 4 === 2) this.audio.note(2400, 0.02, 'square', 0.006);
  }

  // ------------------------------------------------------------ lo que pasa en el juego
  on(e) {
    const { fx, audio, panel, berry } = this;
    if (e.type === 'spawn') {
      const p = e.piece;
      this.activeMeshes = p.cells.map(() => { const m = this.mesh(p.fruit); this.active3.add(m); return m; });
      this.active3.position.set(p.x + p.n / 2 - W / 2, p.y + p.n / 2 + 0.6, 0);
      this.active3.rotation.z = 0;
      this.popT = 0;
    } else if (e.type === 'rotate') {
      this.active3.rotation.z += e.dir * QUARTER;
    } else if (e.type === 'lock') {
      e.cells.forEach((c, i) => {
        const mesh = this.activeMeshes[i];
        this.scene.attach(mesh);
        c.v = { mesh, y: e.drop ? c.y + e.drop : c.y, vy: e.drop ? 75 : 0, sq: e.drop ? 0 : 1 };
        mesh.position.set(cx(c.x), c.v.y + 0.5, 0);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.setScalar(1);
        this.cells.add(c);
      });
      this.activeMeshes = [];
      this.ghosts.forEach((g) => { g.visible = false; });
      if (e.drop > 1) {
        this.shake = Math.max(this.shake, 0.25 + e.drop * 0.02);
        for (const c of e.cells) fx.emit('puff', new THREE.Vector3(cx(c.x), c.y, 0.6), 1, { size: 0.7, spread: 0.6, vy: 1.2, vx: 3, life: 0.4 });
        audio.play('fDrop');
      } else audio.play('fLock');
    } else if (e.type === 'clear') this.onClear(e);
    else if (e.type === 'fall') audio.play('hop');
    else if (e.type === 'level') { panel.pop(`¡Nivel ${e.level}!`, 'level'); audio.play('fLevel'); }
    else if (e.type === 'over') this.lose(e.piece);
    if (e.type === 'clear' && e.kind === 'rows') berry.cheer(e.count >= 3 || e.chain >= 2);
  }

  onClear(e) {
    const seed = e.kind === 'seed';
    const mid = seed ? cx(e.at.x) : 0;
    let sy = 0;
    for (const c of e.cells) {
      this.cells.delete(c);
      const m = c.v.mesh;
      m.position.y = c.y + 0.5; // por si todavía venía cayendo
      sy += c.y;
      const d = seed ? Math.hypot(c.x - e.at.x, c.y - e.at.y) * 0.07 : Math.abs(m.position.x) * 0.05;
      this.dying.push({ mesh: m, fruit: c.fruit, t: -d - 0.05, burst: false });
    }
    const pos = new THREE.Vector3(mid, sy / e.cells.length + 0.5, 1);
    const names = ['', '¡Jugo!', '¡Jugo doble!', '¡Jugo triple!', '¡SÚPER JUGO!', '¡MEGA JUGO!'];
    this.panel.float(this.project(pos), '+' + e.pts);
    if (seed) { this.audio.play('fSeed'); this.shake = 0.7; this.panel.pop('¡Semilla dorada!', 'gold'); this.berry.cheer(false); return; }
    this.audio.juice(e.chain, e.count);
    this.shake = Math.max(this.shake, 0.2 + e.count * 0.14 + e.chain * 0.08);
    if (e.chain > 1) this.panel.pop(`¡Combo ×${e.chain}!`, 'gold');
    else this.panel.pop(names[Math.min(e.count, 5)], e.count > 2 ? 'gold' : '');
  }

  project(p) {
    const v = p.clone().project(this.camera);
    return [((v.x + 1) / 2) * 100, ((1 - v.y) / 2) * 100];
  }

  updateActive(dt) {
    const p = this.logic.piece;
    if (!p || !this.activeMeshes.length || this.mode === 'losing' || this.mode === 'over') return;
    const g = this.active3, f = 1 - Math.exp(-dt * 30);
    g.position.x += (p.x + p.n / 2 - W / 2 - g.position.x) * f;
    g.position.y += (p.y + p.n / 2 - g.position.y) * (1 - Math.exp(-dt * 24));
    g.rotation.z *= Math.exp(-dt * 24);
    this.popT += dt;
    const k = back(Math.min(1, this.popT / 0.18));
    p.cells.forEach(([x, y], i) => {
      const m = this.activeMeshes[i];
      m.position.set(x + 0.5 - p.n / 2, y + 0.5 - p.n / 2, 0);
      m.scale.setScalar(p.type === 'semilla' ? k * (1 + Math.sin(this.popT * 12) * 0.06) : k);
    });
    if (p.type === 'semilla' && Math.random() < dt * 14) this.fx.emit('sparkle', g.position.clone().setZ(0.8), 1, { size: 0.5, spread: 1.2, vy: 1.2, life: 0.6 });
    const d = this.logic.dropDistance();
    this.ghostMat.color.setHex(FRUITS[p.fruit].juice).lerp(WHITE, 0.45);
    this.ghosts.forEach((m, i) => {
      const c = p.cells[i];
      m.visible = !!c && d > 0;
      if (c) { m.position.set(cx(p.x + c[0]), p.y + c[1] - d + 0.5, 0); m.scale.setScalar(0.92); }
    });
  }

  updateCells(dt, time, alarm) {
    if (this.mode === 'losing' && this.collapsed) return;
    let thud = false;
    for (const c of this.cells) {
      const v = c.v, m = v.mesh;
      if (v.y > c.y) {
        v.vy += 75 * dt;
        v.y -= v.vy * dt;
        if (v.y <= c.y) { v.y = c.y; if (v.vy < 70) thud = true; v.vy = 0; v.sq = 1; }
      }
      v.sq = Math.max(0, v.sq - dt * 5);
      const q = Math.sin(v.sq * Math.PI) * 0.16;
      m.scale.set(1 + q, 1 - q, 1 + q);
      const tremble = alarm && c.y > 7 ? Math.sin(time * 40 + c.x * 3 + c.y) * 0.025 * this.calm : 0;
      m.position.set(cx(c.x) + tremble, v.y + 0.5 - q * 0.5, 0);
    }
    if (thud) { this.audio.play('fLock'); this.shake = Math.max(this.shake, 0.22); }
  }

  /** Cajitas que se exprimen: se inflan, brillan y revientan en jugo. */
  updateDying(dt) {
    for (let i = this.dying.length - 1; i >= 0; i--) {
      const d = this.dying[i], m = d.mesh;
      d.t += dt;
      if (d.t < 0) continue;
      if (d.t < 0.12) { m.material = this.white; m.scale.setScalar(1 + (d.t / 0.12) * 0.18); m.position.z = d.t * 3; continue; }
      if (!d.burst) {
        d.burst = true;
        m.material = material(d.fruit);
        this.fx.emit('drop', m.position.clone().setZ(0.8), 4, { size: 0.34, spread: 0.7, vy: 4.5, vx: 8, g: 17, life: 0.85, color: FRUITS[d.fruit].juice });
      }
      const k = (d.t - 0.12) / 0.2;
      if (k >= 1) { this.free(m); this.dying.splice(i, 1); continue; }
      m.scale.set((1 - k) * 1.2, (1 - k) * (1 - k), (1 - k) * 1.2);
      m.rotation.z += dt * 5;
    }
  }

  // ------------------------------------------------------------ perder: todo se derrumba
  lose(piece) {
    this.mode = 'losing';
    this.loseT = 0;
    this.collapsed = false;
    this.zapped = false;
    this.release();
    this.panel.alarm(false);
    this.panel.playing(false);
    // la pieza que ya no cupo también se cae
    this.extra = piece ? piece.cells.map(([x, y]) => {
      const m = this.mesh(piece.fruit);
      m.position.set(cx(piece.x + x), piece.y + y + 1.2, 0.3);
      return m;
    }) : [];
    this.dropActive();
    this.berry.shock();
    this.audio.play('lose');
    this.shake = 0.5;
    const s = this.state, L = this.logic;
    if (L.score > this.record) { s.recordDerrumbe = L.score; this.newRecord = true; }
    s.alegria = Math.min(100, s.alegria + Math.min(25, 4 + L.rows));
    s.energia = Math.max(0, s.energia - 3);
  }

  updateLosing(dt) {
    this.loseT += dt;
    const t = this.loseT;
    if (!this.collapsed && t > 0.3) this.frame.position.x = Math.sin(t * 60) * 0.06 * this.calm; // cruje antes de caer
    if (!this.zapped && t > 0.75) { this.zapped = true; this.berry.zap(); this.panel.flash(); }
    if (!this.collapsed && t > 1.35) this.collapse();
    if (this.collapsed) this.updateBodies(dt);
    if (this.collapsed && !this.place.stool) { // en teléfono cae con el marco y queda encima del montón
      const h = this.berry.home;
      this.berryV = (this.berryV || 0) + 26 * dt;
      h.y = Math.max(FLOOR + 2.7, h.y - this.berryV * dt);
      h.x += (0 - h.x) * Math.min(1, dt * 3);
    }
    if (this.mode === 'losing' && t > 5.4) {
      this.mode = 'over';
      this.panel.result(this.logic, this.record, this.newRecord);
      if (this.newRecord) this.audio.play('happy');
    }
  }

  collapse() {
    this.collapsed = true;
    this.berryV = -6;
    this.backdrop.visible = false;
    this.shake = 1.5;
    this.audio.play('crash');
    this.panel.fallen(true);
    this.frame.position.x = 0;
    this.heap = new Map();
    this.bodies = [];
    const add = (mesh, half, opt) => this.bodies.push({
      mesh, half, bounce: 0, rest: false, delay: 0, vel: new THREE.Vector3(), spin: new THREE.Vector3(), ...opt,
    });
    // primero ceden las de abajo y el resto se viene encima
    for (const c of this.cells) {
      add(c.v.mesh, 0.5, {
        cell: true, delay: c.y * 0.035 + Math.random() * 0.12,
        vel: new THREE.Vector3(cx(c.x) * rand(0.3, 1.1) + rand(-1.5, 1.5), rand(0, 3.5), rand(1.5, 6)),
        spin: new THREE.Vector3(rand(-6, 6), rand(-5, 5), rand(-6, 6)),
      });
    }
    this.cells.clear();
    for (const m of this.extra) add(m, 0.5, { cell: true, vel: new THREE.Vector3(rand(-3, 3), 4, rand(2, 5)), spin: new THREE.Vector3(rand(-7, 7), 3, rand(-7, 7)) });
    this.extra = [];
    for (const p of this.parts) {
      const side = Math.sign(p.p.x) || 1, long = /^(Post|Back|Base)/.test(p.name), rear = /^Back/.test(p.name);
      if (/^Base/.test(p.name)) continue; // la base aguanta y recoge los escombros
      add(p.mesh, /^Post/.test(p.name) ? 0.34 : long ? 0.1 : 0.25, {
        long, delay: 0.1 + (14 - p.p.y) * 0.012 + Math.random() * 0.25,
        vel: rear ? new THREE.Vector3(rand(-2, 2), rand(0, 2), rand(-7, -2)) : new THREE.Vector3(side * rand(0.8, 3.4), rand(0, 3), rand(-3, 1.5)),
        spin: long ? new THREE.Vector3(rear ? rand(-3, -1.4) : rand(-0.6, 0.6), rand(-0.8, 0.8), rear ? rand(-1.2, 1.2) : -side * rand(1, 2.4)) : new THREE.Vector3(rand(-6, 6), rand(-4, 4), rand(-6, 6)),
      });
    }
    this.seat(); // en teléfono, la fresa cae con el marco
    for (let i = 0; i < 16; i++) {
      this.fx.emit('puff', new THREE.Vector3(rand(-5, 5), rand(-0.3, 5), rand(0.6, 3)), 1, { size: rand(2, 3.6), spread: 1, vy: 1.6, vx: 5, life: rand(0.8, 1.7), color: 0xf3e3c8 });
    }
  }

  updateBodies(dt) {
    let hit = 0;
    for (const b of this.bodies) {
      if (b.rest) continue;
      if (b.delay > 0) { b.delay -= dt; continue; }
      const m = b.mesh, p = m.position;
      b.vel.y -= 26 * dt;
      p.addScaledVector(b.vel, dt);
      m.rotation.x += b.spin.x * dt;
      m.rotation.y += b.spin.y * dt;
      m.rotation.z += b.spin.z * dt;
      const key = Math.round(p.x / 1.05) + ',' + Math.round(p.z / 1.05);
      const pile = b.long ? 0 : (this.heap.get(key) || 0) * 0.94;
      const y0 = FLOOR + b.half + pile;
      if (p.y > y0 || b.vel.y > 0) continue;
      p.y = y0;
      if (b.bounce < 2 && b.vel.y < -4) {
        b.bounce++;
        hit = Math.max(hit, -b.vel.y);
        b.vel.set(b.vel.x * 0.55, -b.vel.y * 0.3, b.vel.z * 0.55);
        b.spin.multiplyScalar(0.55);
        if (Math.random() < 0.3) this.fx.emit('puff', p.clone(), 1, { size: 1.1, spread: 0.6, vy: 0.8, vx: 3, life: 0.5, color: 0xf3e3c8 });
      } else if (!b.long && (b.slips = (b.slips || 0) + 1) < 5 && this.slip(b, p, pile)) {
        continue; // resbala del montón hacia donde hay lugar
      } else {
        b.rest = true;
        b.heapKey = key;
        if (b.cell) this.heap.set(key, (this.heap.get(key) || 0) + 1);
        // queda plana (las tablas, acostadas)
        const q = (a) => Math.round(a / QUARTER) * QUARTER;
        b.to = b.long
          ? new THREE.Euler(b.spin.x < -0.35 || Math.abs(b.spin.x) > Math.abs(b.spin.z) ? -QUARTER : 0, 0, 0)
          : new THREE.Euler(q(m.rotation.x), m.rotation.y, q(m.rotation.z));
        if (b.long && b.to.x === 0) b.to.z = Math.sign(m.rotation.z || 1) * QUARTER;
        if (b.long) b.to[b.to.x === 0 ? 'y' : 'z'] = m.rotation.y * 0.5 || 0.1;
        b.setT = 0;
      }
    }
    for (const b of this.bodies) {
      if (!b.rest || b.setT >= 1) continue;
      b.setT = Math.min(1, b.setT + dt * 5);
      const k = b.setT, r = b.mesh.rotation;
      r.x += (b.to.x - r.x) * k; r.y += (b.to.y - r.y) * k; r.z += (b.to.z - r.z) * k;
    }
    this.thudT = (this.thudT || 0) - dt;
    if (hit > 5 && this.thudT < 0) { this.thudT = 0.07; this.audio.play('fLock'); this.shake = Math.max(this.shake, 0.45); }
  }

  /** Si la cajita cayó sobre una torre, la empuja hacia el vecino más bajo. */
  slip(b, p, pile) {
    let best = null, low = pile / 0.94 - 1;
    const i = Math.round(p.x / 1.05), j = Math.round(p.z / 1.05);
    for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const n = this.heap.get((i + dx) + ',' + (j + dz)) || 0;
      if (n < low && j + dz < 7) { low = n; best = [dx, dz]; }
    }
    if (!best) return false;
    b.vel.set(best[0] * 4, 2.6, best[1] * 4);
    b.spin.set(best[1] * 6, 0, -best[0] * 6);
    return true;
  }

  /** Otra vez: los escombros vuelan de regreso y el tablero se arma solo. */
  rebuild() {
    for (const b of this.bodies) if (b.cell) this.dying.push({ mesh: b.mesh, fruit: 'fresa', t: 0.12 + Math.random() * -0.25, burst: true });
    this.bodies.length = 0;
    for (const c of this.cells) this.free(c.v.mesh);
    this.cells.clear();
    this.parts.forEach((p) => { p.fromP = p.mesh.position.clone(); p.fromQ = p.mesh.quaternion.clone(); });
    this.rebuildT = 0;
  }

  updateRebuild(dt) {
    this.rebuildT += dt;
    let done = true;
    const q = new THREE.Quaternion();
    this.parts.forEach((p) => {
      const k = THREE.MathUtils.clamp((this.rebuildT - p.p.y * 0.035) / 0.55, 0, 1);
      if (k < 1) done = false;
      p.mesh.position.lerpVectors(p.fromP, p.p, ease(k)).z += Math.sin(k * Math.PI) * 1.2;
      p.mesh.quaternion.slerpQuaternions(p.fromQ, q.setFromEuler(p.r), ease(k));
    });
    if (done) { this.rebuildT = undefined; this.backdrop.visible = true; this.audio.play('fDrop'); this.shake = 0.35; }
  }
}

const RED = new THREE.Color(0xff3b3b), WHITE = new THREE.Color(0xffffff), TMP = new THREE.Vector3();

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const skyTexture = () => canvasTexture(4, 256, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#49a9f5'); g.addColorStop(0.62, '#c4ecff'); g.addColorStop(1, '#fdf3d4');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
});
const blobTexture = () => canvasTexture(64, 64, (x) => {
  const g = x.createRadialGradient(32, 32, 6, 32, 32, 32);
  g.addColorStop(0, 'rgba(30,50,20,.5)'); g.addColorStop(0.6, 'rgba(30,50,20,.35)'); g.addColorStop(1, 'rgba(30,50,20,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
});
