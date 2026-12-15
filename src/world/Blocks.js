import * as THREE from 'three';
import { clamp } from '../core/state.js';
import { FLOOR } from './Room.js';

// Cubos de juguete: la fruta los apila (torre o pirámide) cuando los tocas,
// y se caen si la fruta o la pelota chocan contra ellos.

const S = 0.2;       // lado del cubo
const H = S / 2;
const G = 9.8;
const QUARTER = Math.PI / 2;
const snap = (a) => Math.round(a / QUARTER) * QUARTER;
const ease = (k) => k * k * (3 - 2 * k);
const MOVING = ['walk', 'chase', 'carried', 'fall', 'hop', 'land'];

export class Blocks {
  constructor({ room, scene, pet, ctx, camDir }) {
    this.room = room;
    this.pet = pet;
    this.ctx = ctx; // { state, audio, fx, say }
    const cam = new THREE.Vector3(camDir.x, 0, camDir.z).normalize();
    this.side = new THREE.Vector3(cam.z, 0, -cam.x); // izquierda-derecha en pantalla
    this.toCam = cam;
    this.items = ['Block0', 'Block1', 'Block2'].map((name, i) => {
      const obj = room.root.getObjectByName(name);
      scene.attach(obj);
      obj.userData.tag = 'blocks';
      return {
        i, obj, pos: obj.position, vel: new THREE.Vector3(), spin: new THREE.Vector3(),
        state: 'rest', supports: [], settle: 0, delay: 0,
      };
    });
    // al principio ya hay uno encima de los otros dos
    const [a, b, c] = this.items;
    if (c.pos.y > H + 0.05) c.supports = [a, b];
    this.items.forEach((it) => { it.obj.rotation.x = 0; it.obj.rotation.z = 0; });
    this.pickables = this.items.map((it) => it.obj);
    this.job = null;
    this.nextKind = 'tower';
    this.lastPet = new THREE.Vector3().copy(pet.pos);
    this.v = new THREE.Vector3();
  }

  /** ¿Hay al menos un cubo encima de otro? */
  get stacked() { return this.items.some((it) => it.state === 'rest' && it.supports.length); }
  get busy() { return !!this.job; }

  // ------------------------------------------------------------ tocar los cubos
  tap() {
    const pet = this.pet;
    if (this.job || pet.asleep) return;
    if (pet.busy) return;
    if (this.ctx.state.energia < 15) { this.ctx.say('Estoy muy cansada…'); return; }
    if (this.stacked && Math.random() < 0.85) this.charge();
    else this.build(this.nextKind);
  }

  /** Corre hacia la torre y la tumba (¡a propósito!). */
  charge() {
    const top = this.items.filter((it) => it.state === 'rest').sort((p, q) => q.pos.y - p.pos.y)[0];
    if (!top) return;
    this.ctx.say(['¡Al ataque!', '¡Allá voy!', '¡Bum!'][Math.floor(Math.random() * 3)], 1.2);
    this.ctx.audio.play('hop');
    this.pet.walkTo(new THREE.Vector3(top.pos.x, 0, top.pos.z), () => this.pet.idle(), 1.5);
  }

  // ------------------------------------------------------------ construir
  build(kind) {
    this.nextKind = kind === 'tower' ? 'pyramid' : 'tower';
    // dónde: un lugar libre cerca de los cubos, con espacio para la fruta al lado
    const c = new THREE.Vector3();
    this.items.forEach((it) => c.add(it.pos));
    c.divideScalar(this.items.length).setY(0);
    c.lerp(new THREE.Vector3(0.4, 0, 0.7), 0.45); // un poco más hacia el centro del cuarto, donde se ve mejor
    let spot = null;
    for (let r = 0; r < 2.5 && !spot; r += 0.15) {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
        const stand = this.standFor(new THREE.Vector3(x, 0, z));
        if (!this.room.blocked(x, z, 0.35) && !this.room.blocked(stand.x, stand.z, 0.3)) { spot = new THREE.Vector3(x, 0, z); break; }
      }
    }
    if (!spot) return;
    const stand = this.standFor(spot);
    // posiciones finales y quién sostiene a quién
    const targets = kind === 'tower'
      ? [{ p: spot.clone().setY(H), on: [] }, { p: spot.clone().setY(H + S), on: [0] }, { p: spot.clone().setY(H + 2 * S), on: [1] }]
      : [{ p: spot.clone().addScaledVector(this.side, -0.105).setY(H), on: [] },
        { p: spot.clone().addScaledVector(this.side, 0.105).setY(H), on: [] },
        { p: spot.clone().setY(H + S), on: [0, 1] }];
    this.job = { kind, spot, stand, targets, step: 0, placed: [], phase: 'go', yaw: Math.atan2(this.side.x, this.side.z) };
    this.ctx.say(kind === 'tower' ? '¡Voy a hacer una torre!' : '¡Haré una pirámide!', 1.8);
    this.ctx.audio.play('happy');
    // los cubos que había apilados se bajan primero de arriba hacia abajo (se elige el más alto)
    this.nextBlock();
  }

  /** Dónde se para la fruta para construir: a un lado y un poco atrás, para no tapar. */
  standFor(spot) { return spot.clone().addScaledVector(this.side, -0.62).addScaledVector(this.toCam, -0.18); }

  nextBlock() {
    const j = this.job;
    if (j.step >= j.targets.length) { this.finishBuild(); return; }
    const free = this.items.filter((it) => !j.placed.includes(it) && it.state === 'rest');
    if (!free.length) { this.cancel(); return; }
    // el más alto primero (para no sacar uno de abajo), luego el más cercano
    free.sort((p, q) => (q.pos.y - p.pos.y) || (p.pos.distanceTo(this.pet.pos) - q.pos.distanceTo(this.pet.pos)));
    const it = free[0];
    j.block = it;
    j.phase = 'go';
    const to = this.v.set(this.pet.pos.x - it.pos.x, 0, this.pet.pos.z - it.pos.z);
    if (to.lengthSq() < 1e-4) to.set(0, 0, 1);
    to.normalize();
    let near = it.pos.clone().setY(0).addScaledVector(to, 0.42);
    if (this.room.blocked(near.x, near.z, 0.2)) near = this.room.nearestFree(near, 0.25);
    this.pet.walkTo(near, () => this.pickUp(), 0.95);
  }

  pickUp() {
    const j = this.job;
    if (!j) return;
    const it = j.block;
    if (it.state !== 'rest') { this.nextBlock(); return; } // se cayó mientras llegaba
    this.pet.faceToward(it.pos);
    this.pet.enterBuild('pick');
    // lo que tenga encima se cae
    this.items.forEach((o) => { if (o.supports.includes(it)) this.knock(o, this.v.set(Math.random() - 0.5, 0, Math.random() - 0.5), 0.8, 0.05); });
    it.supports = [];
    it.state = 'lift';
    it.from = it.pos.clone();
    it.t = 0;
    this.ctx.audio.play('pick');
    j.phase = 'lift';
  }

  headPos(out) { return this.pet.crown.getWorldPosition(out).add(this.v.set(0, 0.16, 0)); }

  carryToStand() {
    const j = this.job;
    j.phase = 'carry';
    this.pet.holding = true;
    this.pet.walkTo(j.stand, () => this.place(), 0.8);
  }

  place() {
    const j = this.job;
    if (!j) return;
    const it = j.block, target = j.targets[j.step];
    this.pet.holding = false;
    this.pet.enterBuild('place', Math.atan2(j.spot.x - this.pet.pos.x, j.spot.z - this.pet.pos.z));
    // si alguno de los que lo deben sostener ya no está, se acomoda en el suelo
    const under = target.on.map((k) => j.placed[k]);
    const ok = under.every((u) => u && u.state === 'rest');
    it.state = 'drop';
    it.from = it.pos.clone();
    it.to = ok ? target.p.clone() : target.p.clone().setY(H);
    it.onTo = ok ? under : [];
    it.fromYaw = it.obj.rotation.y;
    it.toYaw = j.yaw + (Math.random() - 0.5) * 0.12;
    it.t = 0;
    j.phase = 'drop';
  }

  landed(it) {
    const j = this.job;
    it.state = 'rest';
    it.supports = it.onTo || [];
    it.pos.copy(it.to);
    it.obj.rotation.set(0, it.toYaw, 0);
    this.ctx.audio.play('pop');
    this.ctx.fx.emit('sparkle', it.pos.clone().add(this.v.set(0, H, 0)), 3, { size: 0.05, spread: 0.12, vy: 0.4, life: 0.5 });
    if (!j) return;
    j.placed.push(it);
    j.step++;
    this.pet.poke = 0.25;
    setTimeout(() => { if (this.job === j) this.nextBlock(); }, 250);
  }

  finishBuild() {
    const j = this.job;
    this.job = null;
    const s = this.ctx.state;
    s.alegria = clamp(s.alegria + 10);
    s.energia = clamp(s.energia - 3);
    this.pet.enterBuild('cheer', Math.atan2(this.toCam.x, this.toCam.z));
    this.pet.express('tickle', 1.6);
    this.ctx.say(j.kind === 'tower' ? '¡Mira mi torre!' : '¡Una pirámide!', 2);
    this.ctx.audio.play('happy');
    this.ctx.fx.emit('star', j.spot.clone().setY(0.75), 6, { size: 0.1, spread: 0.3, vy: 0.8 });
    setTimeout(() => { if (this.pet.mode === 'build') { this.pet.y = 0; this.pet.idle(); } }, 1600);
  }

  cancel() {
    const j = this.job;
    this.job = null;
    this.pet.holding = false;
    if (j?.block && ['lift', 'held', 'drop'].includes(j.block.state)) {
      this.knock(j.block, this.v.set(Math.random() - 0.5, 0, Math.random() - 0.5), 0.6, 0);
    }
  }

  // ------------------------------------------------------------ caerse
  /** Empuja un cubo (y hace caer todo lo que tenga encima). */
  knock(it, dir, power, delay = 0) {
    if (it.state === 'fly') return;
    if (this.job && (it === this.job.block || this.job.placed.includes(it))) this.cancel();
    const d = this.v.copy(dir).setY(0);
    if (d.lengthSq() < 1e-4) d.set(Math.random() - 0.5, 0, Math.random() - 0.5);
    d.normalize();
    it.state = 'fly';
    it.supports = [];
    it.delay = delay;
    it.vel.set(d.x * power * (0.8 + Math.random() * 0.4), 0.6 + power * 0.5 * Math.random(), d.z * power * (0.8 + Math.random() * 0.4));
    it.spin.set((Math.random() - 0.5) * 8 + d.z * power * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 8 - d.x * power * 4);
    // los de arriba también
    this.items.forEach((o) => {
      if (o.supports.includes(it)) this.knock(o, dir.clone().add(new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(0.8)), power * 0.9 + 0.3, delay + 0.05);
    });
  }

  /** Choques de la fruta y la pelota contra los cubos. */
  collide(dt) {
    const pet = this.pet, room = this.room;
    // fruta: una esfera alrededor de su cuerpo
    const pv = new THREE.Vector3().subVectors(pet.pos, this.lastPet).divideScalar(Math.max(dt, 1e-3));
    const petSpeed = Math.hypot(pv.x, pv.z);
    this.lastPet.copy(pet.pos);
    const building = !!this.job || pet.mode === 'build';
    if (!building && MOVING.includes(pet.mode) && (petSpeed > 0.15 || ['fall', 'carried', 'hop'].includes(pet.mode))) {
      const c = new THREE.Vector3(pet.pos.x, pet.y + 0.42, pet.pos.z);
      let hits = 0;
      for (const it of this.items) {
        if (it.state !== 'rest') continue;
        if (distToBox(c, it.pos) < 0.36) {
          const dir = new THREE.Vector3(it.pos.x - pet.pos.x, 0, it.pos.z - pet.pos.z);
          if (petSpeed > 0.3) dir.addScaledVector(new THREE.Vector3(pv.x, 0, pv.z).normalize(), 1);
          this.knock(it, dir, THREE.MathUtils.clamp(petSpeed * 1.3, 1.1, 2.6));
          hits++;
        }
      }
      if (hits) {
        this.ctx.audio.play('kick');
        if (hits > 1) { pet.express('tickle', 1); this.ctx.say(['¡Bum!', '¡Uy!', '¡Jiji!'][Math.floor(Math.random() * 3)], 1); }
      }
    }
    // pelota
    const b = room.ball.position, bv = room.ballVel;
    if (!room.ballHeld) {
      for (const it of this.items) {
        if (it.state !== 'rest' || distToBox(b, it.pos) > 0.13) continue;
        const speed = Math.hypot(bv.x, bv.y) + Math.abs(room.ballVy) * 0.5;
        const dir = new THREE.Vector3(it.pos.x - b.x, 0, it.pos.z - b.z);
        if (speed > 0.8) {
          this.knock(it, dir.add(new THREE.Vector3(bv.x, 0, bv.y).normalize()), Math.min(3, speed * 0.6));
          this.ctx.audio.play('kick');
        }
        // la pelota rebota
        dir.normalize();
        const along = bv.x * dir.x + bv.y * dir.z;
        if (along > 0) { bv.x -= 1.5 * along * dir.x; bv.y -= 1.5 * along * dir.z; }
        b.x -= dir.x * 0.02; b.z -= dir.z * 0.02;
      }
    }
  }

  // ------------------------------------------------------------ cada frame
  update(dt) {
    const j = this.job, pet = this.pet;
    // si algo interrumpe la construcción (la cargas, se duerme…), se cancela
    if (j && !['walk', 'build'].includes(pet.mode)) this.cancel();
    this.collide(dt);

    for (const it of this.items) {
      const o = it.obj;
      if (it.state === 'lift') {
        it.t += dt;
        const k = Math.min(1, it.t / 0.35);
        o.position.lerpVectors(it.from, this.headPos(new THREE.Vector3()), ease(k)).y += Math.sin(Math.PI * k) * 0.15;
        if (k >= 1) { it.state = 'held'; if (this.job) this.carryToStand(); }
      } else if (it.state === 'held') {
        this.headPos(o.position);
        o.rotation.y = pet.yaw + 0.3;
      } else if (it.state === 'drop') {
        it.t += dt;
        const k = Math.min(1, it.t / 0.42);
        o.position.lerpVectors(it.from, it.to, ease(k)).y += Math.sin(Math.PI * k) * 0.2;
        o.rotation.y = THREE.MathUtils.lerp(it.fromYaw, it.toYaw, k);
        if (k >= 1) this.landed(it);
      } else if (it.state === 'fly') {
        if (it.delay > 0) { it.delay -= dt; continue; }
        this.fly(it, dt);
      } else if (it.state === 'settle') {
        it.settle += dt;
        const k = Math.min(1, it.settle / 0.15);
        o.rotation.x += (snap(o.rotation.x) - o.rotation.x) * k;
        o.rotation.z += (snap(o.rotation.z) - o.rotation.z) * k;
        if (k >= 1) { o.rotation.x = snap(o.rotation.x); o.rotation.z = snap(o.rotation.z); it.state = 'rest'; it.supports = []; }
      }
    }
    this.separate();
  }

  fly(it, dt) {
    const o = it.obj, v = it.vel, room = this.room;
    v.y -= G * dt;
    // paredes y muebles: rebota
    const nx = o.position.x + v.x * dt, nz = o.position.z + v.z * dt;
    const wall = (x, z) => x < FLOOR.minX + H || x > FLOOR.maxX - H || z < FLOOR.minZ + H || z > FLOOR.maxZ - H ||
      room.solids.some((s) => o.position.y - H < s.top && x > s.minX - H && x < s.maxX + H && z > s.minZ - H && z < s.maxZ + H);
    if (wall(nx, o.position.z)) { v.x *= -0.4; it.spin.multiplyScalar(0.7); } else o.position.x = nx;
    if (wall(o.position.x, nz)) { v.z *= -0.4; it.spin.multiplyScalar(0.7); } else o.position.z = nz;
    o.position.y += v.y * dt;
    o.rotation.x += it.spin.x * dt;
    o.rotation.y += it.spin.y * dt;
    o.rotation.z += it.spin.z * dt;
    if (o.position.y <= H) {
      o.position.y = H;
      if (v.y < -1.2) {
        v.y *= -0.32;
        v.x *= 0.6; v.z *= 0.6;
        it.spin.multiplyScalar(0.5);
        this.ctx.audio.play('land');
      } else {
        v.y = 0;
        v.x *= Math.max(0, 1 - 8 * dt); v.z *= Math.max(0, 1 - 8 * dt);
        it.spin.multiplyScalar(Math.max(0, 1 - 10 * dt));
        if (Math.hypot(v.x, v.z) < 0.12) { it.state = 'settle'; it.settle = 0; v.set(0, 0, 0); }
      }
    }
  }

  /** Los cubos en el suelo no se encimen. */
  separate() {
    const r = this.items.filter((it) => (it.state === 'rest' && !it.supports.length) || it.state === 'settle');
    for (let a = 0; a < r.length; a++) {
      for (let b = a + 1; b < r.length; b++) {
        const p = r[a].pos, q = r[b].pos;
        if (Math.abs(p.y - q.y) > 0.05) continue;
        const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
        if (d < S * 1.02 && d > 1e-4) {
          const push = (S * 1.02 - d) / 2;
          // si alguno sostiene algo, no lo movemos de golpe: se mueve el otro
          // (y los que ya puso en la construcción actual tampoco)
          const fixed = (it) => this.items.some((o) => o.supports.includes(it)) || !!this.job?.placed.includes(it);
          const pa = fixed(r[a]), pb = fixed(r[b]);
          if (pa && pb) continue;
          const ka = pa ? 0 : pb ? 2 : 1, kb = pb ? 0 : pa ? 2 : 1;
          p.x -= dx / d * push * ka; p.z -= dz / d * push * ka;
          q.x += dx / d * push * kb; q.z += dz / d * push * kb;
        }
      }
    }
  }

  /** Sombra redonda de cada cubo: [x, y del fondo, z, radio]. */
  blob(i) {
    const it = this.items[i];
    return [it.pos.x, it.pos.y - H, it.pos.z, 0.16];
  }
}

/** Distancia de un punto a un cubo sin rotar (aproximado) centrado en c. */
function distToBox(p, c) {
  const dx = Math.max(Math.abs(p.x - c.x) - H, 0);
  const dy = Math.max(Math.abs(p.y - c.y) - H, 0);
  const dz = Math.max(Math.abs(p.z - c.z) - H, 0);
  return Math.hypot(dx, dy, dz);
}
