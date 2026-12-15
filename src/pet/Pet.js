import * as THREE from 'three';
import { clamp } from '../core/state.js';
import { BLINKS } from './Face.js';

// La fresa: se mueve por la casa, se anima por partes (cuerpo, patitas,
// bracitos) y hace acciones: caminar, comer, dormir, bañarse, jugar,
// reírse y dejarse cargar.

export const PET_SCALE = 1.35; // tamaño de la fresa respecto al modelo
const HOLD_Y = 0.32;   // altura de los pies mientras la cargas
const CROWN_H = 0.6 * PET_SCALE; // distancia de los pies a la corona (por donde la agarras)
const lerp = THREE.MathUtils.lerp;
const angleDelta = (a, b) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export class Pet {
  constructor(root, face, ctx) {
    this.root = root;
    this.face = face;
    this.ctx = ctx; // { room, fx, audio, state, say }
    root.userData.tag = 'pet';
    root.scale.setScalar(PET_SCALE);
    this.squash = root.getObjectByName('Squash');
    this.feet = ['FootL', 'FootR'].map((n) => root.getObjectByName(n));
    this.footY = this.feet.map((f) => f.position.y);
    this.arms = ['ArmL', 'ArmR'].map((n) => root.getObjectByName(n));
    this.hatAnchor = root.getObjectByName('HatAnchor');
    this.crown = root.getObjectByName('Crown');
    this.bodyMat = root.getObjectByName('Body').material;
    this.baseColor = this.bodyMat.color.clone();
    this.dirtColor = new THREE.Color('#8a4a3a');

    this.pos = new THREE.Vector3(0.3, 0, 0.5);
    this.y = 0;
    this.vy = 0;
    this.heading = 0.3;
    this.yaw = 0.3;
    this.mode = 'idle';
    this.t = 0;
    this.d = {};
    this.phase = 0;
    this.poke = 0;
    this.blinkT = 2;
    this.override = null;
    this.overrideT = 0;
    this.carry = new THREE.Vector3();
    this.swing = new THREE.Vector2();
    this.swingV = new THREE.Vector2();
    this.lastTickle = 0;
  }

  get busy() { return !['idle', 'walk'].includes(this.mode); }
  get asleep() { return this.mode === 'sleep'; }
  get state() { return this.ctx.state; }

  set(mode, d = {}) { this.mode = mode; this.t = 0; this.d = d; }
  idle() { this.set('idle'); }
  express(e, sec = 1.2) { this.override = e; this.overrideT = sec; }
  faceToward(v) { this.heading = Math.atan2(v.x - this.pos.x, v.z - this.pos.z); }
  headPosition(out) { return out.set(this.root.position.x, this.root.position.y + 0.74 * PET_SCALE, this.root.position.z); }

  // ------------------------------------------------------------ acciones
  walkTo(target, onArrive, speed = 0.75) {
    this.set('walk', { target: target.clone(), onArrive, speed, stuck: 0 });
  }

  wander() { this.walkTo(this.ctx.room.randomFree(), () => this.idle()); }

  goEat() {
    const r = this.ctx.room;
    this.walkTo(r.spots.bowl, () => {
      this.faceToward(r.spots.bowlCenter);
      if (r.bowlFull) this.set('eat');
      else { this.ctx.say('¡El plato está vacío!'); this.express('sad', 1.5); }
    });
  }

  goSleep() {
    const r = this.ctx.room;
    this.walkTo(r.spots.bed, () => this.hopTo(r.spots.bedCenter, () => this.startSleep()));
  }

  goBath() {
    const r = this.ctx.room;
    this.walkTo(r.spots.tub, () => this.hopTo(r.spots.tubCenter, () => this.startBath()));
  }

  chaseBall(kicks = 3) { this.set('chase', { left: kicks, pause: 0, stuck: 0 }); }

  /** Mira la pelota que sostienes, emocionada, esperando el lanzamiento. */
  watchBall() {
    if (this.asleep || !['idle', 'walk', 'react', 'chase'].includes(this.mode)) return false;
    this.set('watch');
    return true;
  }

  hopTo(to, next, h = 0.45, dur = 0.55) {
    this.ctx.audio.play('hop');
    this.faceToward(to);
    this.set('hop', { from: new THREE.Vector3(this.pos.x, this.y, this.pos.z), to: to.clone(), h, dur, next });
  }

  startSleep() {
    this.set('sleep', { z: 0.6 });
    this.heading = 0.4;
    this.state.durmiendo = true;
    this.ctx.audio.play('sleep');
    this.ctx.say('Buenas noches…');
  }

  wake(grumpy) {
    this.state.durmiendo = false;
    this.ctx.audio.play('wake');
    if (grumpy) {
      this.ctx.say('Mmm… tenía sueño');
      this.state.alegria = clamp(this.state.alegria - 5);
      this.express('grumpy', 2);
    } else {
      this.ctx.say('¡Buenos días!');
    }
    this.hopTo(this.ctx.room.spots.bed, () => this.idle());
  }

  startBath() {
    this.set('bath');
    this.heading = 0.4;
    this.ctx.say('¡Burbujas!');
  }

  tickle() {
    if (this.asleep) { this.wake(true); return; }
    if (this.busy && this.mode !== 'react') return;
    this.set('react');
    this.heading = 0.35;
    this.ctx.audio.play('giggle');
    this.ctx.fx.emit('heart', this.headPosition(new THREE.Vector3()), 4, { size: 0.12, spread: 0.4, vy: 0.6 });
    const now = performance.now();
    if (now - this.lastTickle > 1500) { this.state.alegria = clamp(this.state.alegria + 4); this.lastTickle = now; }
    this.ctx.say(pick(['¡Jiji!', '¡Cosquillas!', '¡Hola!', '¡Te quiero!']), 1.3);
  }

  // ------------------------------------------------------------ primer plano
  enterCloseup(heading) {
    if (this.asleep || !['idle', 'walk', 'react'].includes(this.mode)) return false;
    this.set('closeup', { heading, joy: 0 });
    this.heading = heading;
    return true;
  }

  leaveCloseup() { if (this.mode === 'closeup') this.idle(); }

  /** Jugando con los cubos (world/Blocks.js): 'pick', 'place' o 'cheer'. */
  enterBuild(anim, heading) {
    this.set('build', { anim });
    if (heading !== undefined) this.heading = heading;
  }

  /** La cinemática de cumpleaños (pet/Party.js) controla la pose con d.anim. */
  enterParty(heading) {
    this.set('party', { heading, anim: 'idle' });
    this.heading = heading;
    this.y = 0;
  }

  /** Agita los bracitos de contenta un momento (solo en primer plano). */
  joy(sec = 0.6) { if (this.mode === 'closeup') this.d.joy = Math.max(this.d.joy, sec); }

  boop() {
    this.poke = 0.35;
    this.joy(0.8);
    this.express('tickle', 1);
    this.ctx.audio.play('giggle');
    this.ctx.fx.emit('heart', this.headPosition(new THREE.Vector3()), 3, { size: 0.08, spread: 0.3, vy: 0.5 });
    this.ctx.say(pick(['¡Jiji!', '¡Boop!', '¡Esa es mi nariz!', '¡Hola!']), 1.2);
  }

  // ------------------------------------------------------------ cargarla
  grab() {
    if (['hop', 'fall'].includes(this.mode)) return false;
    if (this.asleep) { this.state.durmiendo = false; this.express('surprised', 1); }
    if (this.mode === 'eat') this.ctx.room.bowlFood.scale.setScalar(1);
    this.set('carried');
    this.carry.set(this.pos.x, HOLD_Y, this.pos.z);
    this.ctx.audio.play('magic');
    this.ctx.say(this.state.alegria > 40 ? '¡Wiii!' : '¡Bájame!', 1.2);
    return true;
  }

  dragTo(x, z) {
    this.carry.set(THREE.MathUtils.clamp(x, -2.4, 2.45), HOLD_Y, THREE.MathUtils.clamp(z, -1.85, 2.0));
  }

  release() {
    const r = this.ctx.room, { x, z } = this.pos;
    let target, land;
    if (r.inside('Tub', x, z)) { target = r.spots.tubCenter; land = 'tub'; }
    else if (r.inside('Bed', x, z)) { target = r.spots.bedCenter; land = 'bed'; }
    else { target = r.nearestFree(this.pos); land = 'floor'; }
    this.vy = 0.6;
    this.ctx.audio.play('unmagic');
    this.set('fall', { tx: target.x, tz: target.z, ground: target.y, land });
  }

  landed(land) {
    const s = this.state, r = this.ctx.room;
    this.poke = 0.45;
    this.ctx.audio.play('land');
    this.ctx.fx.emit('puff', new THREE.Vector3(this.pos.x, this.y + 0.05, this.pos.z), 6, { size: 0.12, spread: 0.35, vy: 0.25, vx: 0.8, life: 0.6 });
    if (land === 'tub') {
      if (s.limpio < 95) this.startBath();
      else { this.ctx.say('¡Ya estoy limpia!'); this.hopTo(r.spots.tub, () => this.idle()); }
    } else if (land === 'bed') {
      if (s.energia < 85) this.startSleep();
      else { this.ctx.say('¡No tengo sueño!'); this.hopTo(r.spots.bed, () => this.idle()); }
    } else {
      this.set('land');
    }
  }

  // ------------------------------------------------------------ movimiento
  step(target, speed, dt, a) {
    const room = this.ctx.room;
    const dx = target.x - this.pos.x, dz = target.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.06) return true;
    let ang = Math.atan2(dx, dz);
    const free = (an) => !room.blocked(this.pos.x + Math.sin(an) * 0.22, this.pos.z + Math.cos(an) * 0.22, 0.24);
    if (!free(ang)) {
      const turn = [0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2].find((o) => free(ang + o));
      if (turn !== undefined) ang += turn;
    }
    const st = Math.min(speed * dt, dist);
    const nx = this.pos.x + Math.sin(ang) * st, nz = this.pos.z + Math.cos(ang) * st;
    const escaping = room.blocked(this.pos.x, this.pos.z, 0.22);
    if (escaping || !room.blocked(nx, nz, 0.22)) { this.pos.x = nx; this.pos.z = nz; }
    else this.d.stuck += dt;
    this.heading = ang;

    this.phase += dt * speed * 16;
    const s = Math.sin(this.phase);
    a.sq = Math.abs(s) * 0.045;
    a.tz = s * 0.09;
    a.feet = [s * 0.7, -s * 0.7];
    a.lift = [Math.max(0, s) * 0.035, Math.max(0, -s) * 0.035];
    a.armX = [s * 0.5, -s * 0.5];
    return false;
  }

  // ------------------------------------------------------------ cada frame
  update(dt, time) {
    const s = this.state, room = this.ctx.room, fx = this.ctx.fx, audio = this.ctx.audio, d = this.d;
    this.t += dt;
    const a = { sq: 0, tx: 0, tz: 0, feet: [0, 0], lift: [0, 0], arm: [0.15, 0.15], armX: [0, 0], expr: null };
    let swingTarget = null;

    switch (this.mode) {
      case 'idle': {
        a.sq = Math.sin(time * 2.6) * 0.025;
        a.arm = [0.15 + Math.sin(time * 2) * 0.1, 0.15 + Math.sin(time * 2 + 1) * 0.1];
        d.look ??= 1.5 + Math.random() * 2;
        if (this.t > d.look) { this.heading += (Math.random() - 0.5) * 1.4; d.look = this.t + 1.5 + Math.random() * 2.5; }
        break;
      }
      case 'walk': {
        if (this.step(d.target, d.speed, dt, a) || d.stuck > 2.5 || this.t > 12) {
          const next = d.onArrive;
          this.idle();
          next?.();
        }
        break;
      }
      case 'chase': {
        const b = room.ball.position;
        const dx = b.x - this.pos.x, dz = b.z - this.pos.z;
        a.expr = 'happy';
        if (room.ballHeld) { this.set('watch'); break; }
        if (d.pause > 0) { d.pause -= dt; a.sq = Math.sin(time * 6) * 0.03; break; }
        if (Math.hypot(dx, dz) < 0.4 && room.ballLanded) {
          this.faceToward(b);
          room.kickBall(dx + (Math.random() - 0.5) * 0.9, dz + (Math.random() - 0.5) * 0.9, 2.2 + Math.random());
          audio.play('kick');
          fx.emit('star', new THREE.Vector3(b.x, 0.25, b.z), 4, { size: 0.1, spread: 0.2, vy: 0.8, vx: 1.2, g: 2 });
          s.alegria = clamp(s.alegria + 6);
          s.energia = clamp(s.energia - 2);
          this.poke = 0.3;
          d.left--;
          d.pause = 0.6;
          if (d.left <= 0) { this.ctx.say('¡Qué divertido!'); this.express('tickle', 1.2); this.idle(); }
        } else if (Math.hypot(dx, dz) < 0.4) {
          this.faceToward(b); // la pelota todavía está en el aire: la espera
          a.sq = Math.sin(time * 10) * 0.04;
          a.arm = [1.2, 1.2];
        } else {
          this.step(b, room.ballLanded ? 1.1 : 1.35, dt, a);
          if (d.stuck > 3 || this.t > 15) this.idle();
        }
        break;
      }
      case 'hop': {
        const k = Math.min(1, this.t / d.dur);
        this.pos.x = lerp(d.from.x, d.to.x, k);
        this.pos.z = lerp(d.from.z, d.to.z, k);
        this.y = lerp(d.from.y, d.to.y, k) + Math.sin(Math.PI * k) * d.h;
        a.sq = Math.sin(Math.PI * k) * 0.12;
        a.arm = [1.1, 1.1];
        a.feet = [0.5, 0.5];
        if (k >= 1) {
          this.poke = 0.3;
          audio.play('land');
          const next = d.next;
          this.idle();
          next?.();
        }
        break;
      }
      case 'eat': {
        const c = Math.sin(this.t * 8);
        a.tx = Math.max(0, c) * 0.3;
        a.expr = c > 0 ? 'eat_open' : 'eat_closed';
        if (c > 0.95 && !d.chomped) {
          d.chomped = true;
          audio.play('chomp');
          fx.emit('crumb', room.spots.bowlCenter.clone().setY(0.2), 3, { size: 0.05, spread: 0.15, vy: 0.9, vx: 0.8, g: 4, life: 0.6 });
        }
        if (c < 0) d.chomped = false;
        room.bowlFood.scale.setScalar(Math.max(0.2, 1 - this.t / 3.5));
        if (this.t > 3.5) {
          room.setBowl(false);
          s.comida = clamp(s.comida + 40);
          s.alegria = clamp(s.alegria + 5);
          this.ctx.say('¡Ñam, qué rico!');
          audio.play('happy');
          this.idle();
        }
        break;
      }
      case 'sleep': {
        a.sq = -0.06 + Math.sin(time * 1.3) * 0.03;
        a.expr = 'sleep';
        a.arm = [0, 0];
        d.z -= dt;
        if (d.z < 0) {
          d.z = 1.4;
          fx.emit('z', new THREE.Vector3(this.pos.x + 0.15, this.y + 0.75 * PET_SCALE, this.pos.z), 1, { size: 0.16, vy: 0.35, vx: 0.15, life: 2.2, spread: 0.05 });
        }
        if (s.energia >= 100) this.wake(false);
        break;
      }
      case 'bath': {
        a.tz = Math.sin(this.t * 9) * 0.08;
        a.expr = this.t % 1.6 < 0.8 ? 'tickle' : 'happy';
        a.arm = [1 + Math.sin(this.t * 12) * 0.4, 1 + Math.cos(this.t * 12) * 0.4];
        if (Math.random() < dt * 16) fx.emit('bubble', new THREE.Vector3(this.pos.x, this.y + 0.45, this.pos.z), 1, { size: 0.14, spread: 0.7, vy: 0.5, life: 1.6 });
        if (Math.random() < dt * 5) audio.play('bubble');
        if (this.t > 4) {
          s.limpio = 100;
          s.alegria = clamp(s.alegria + 3);
          this.ctx.say('¡Limpiecita!');
          audio.play('happy');
          this.hopTo(room.spots.tub, () => this.idle());
        }
        break;
      }
      case 'closeup': {
        this.heading = d.heading;
        a.sq = Math.sin(time * 2.6) * 0.025;
        a.arm = [0.2 + Math.sin(time * 2) * 0.08, 0.2 + Math.sin(time * 2 + 1) * 0.08];
        if (d.joy > 0) {
          d.joy -= dt;
          a.arm = [1.1 + Math.sin(time * 18) * 0.35, 1.1 + Math.cos(time * 18) * 0.35];
          a.sq += Math.abs(Math.sin(time * 12)) * 0.04;
        }
        break;
      }
      case 'build': {
        const an = d.anim;
        if (an === 'cheer') {
          const hop = Math.abs(Math.sin(this.t * 7));
          this.y = hop * 0.1;
          a.arm = [1.3, 1.3];
          a.feet = [hop * 0.5, hop * 0.5];
          a.expr = 'tickle';
        } else {
          // agacharse un poquito para tomar o poner el cubo
          const k = Math.sin(Math.min(1, this.t / 0.4) * Math.PI);
          a.tx = k * 0.25;
          a.sq = k * 0.06;
          a.arm = [0.6 + k * 0.8, 0.6 + k * 0.8];
          a.expr = 'happy';
        }
        if (an !== 'cheer') this.y = 0;
        break;
      }
      case 'party': {
        this.heading = d.heading;
        const an = d.anim;
        if (an !== 'cheer') this.y = 0;
        if (an === 'surprised') {
          a.expr = 'surprised'; a.sq = 0.05; a.arm = [0.9, 0.9];
        } else if (an === 'decorate') {
          const w = Math.sin(time * 9);
          a.expr = 'happy';
          a.tx = 0.14;
          a.sq = Math.abs(w) * 0.03;
          a.arm = [0.5 + Math.max(0, w) * 1.0, 0.5 + Math.max(0, -w) * 1.0];
          a.armX = [-0.6, -0.6];
        } else if (an === 'cheer') {
          const hop = Math.abs(Math.sin(time * 6.5));
          this.y = hop * 0.13;
          a.sq = 0.06 - hop * 0.1;
          a.arm = [1.3 + Math.sin(time * 13) * 0.25, 1.3 - Math.sin(time * 13) * 0.25];
          a.feet = [hop * 0.5, hop * 0.5];
          a.expr = 'tickle';
        } else if (an === 'blow') {
          a.expr = 'blow'; a.tx = 0.22; a.sq = -0.04 + Math.sin(time * 30) * 0.01;
        } else if (an === 'eat') {
          const c = Math.sin(this.t * 8);
          a.tx = 0.12 + Math.max(0, c) * 0.2;
          a.expr = c > 0 ? 'eat_open' : 'eat_closed';
        } else {
          a.sq = Math.sin(time * 2.6) * 0.025;
          a.arm = [0.25, 0.25];
          a.expr = 'happy';
        }
        break;
      }
      case 'watch': {
        const b = room.ball.position;
        this.faceToward(b);
        a.expr = 'happy';
        // da saltitos de emoción y levanta los bracitos
        const hop = Math.abs(Math.sin(time * 7));
        this.y = hop * 0.06;
        a.sq = -hop * 0.06 + 0.03;
        a.arm = [1.0 + hop * 0.4, 1.0 + hop * 0.4];
        a.feet = [hop * 0.4, hop * 0.4];
        if (!room.ballHeld) { this.y = 0; this.idle(); }
        break;
      }
      case 'react': {
        const k = 1 - this.t / 1.2;
        a.tz = Math.sin(this.t * 22) * 0.12 * k;
        a.sq = Math.sin(this.t * 25) * 0.08 * k;
        a.expr = 'tickle';
        a.arm = [1.2 + Math.sin(this.t * 30) * 0.3, 1.2 + Math.cos(this.t * 30) * 0.3];
        if (this.t > 1.2) this.idle();
        break;
      }
      case 'carried': {
        const px = this.pos.x, pz = this.pos.z;
        const f = Math.min(1, dt * 14);
        this.pos.x += (this.carry.x - this.pos.x) * f;
        this.pos.z += (this.carry.z - this.pos.z) * f;
        this.y += (HOLD_Y - this.y) * Math.min(1, dt * 10);
        const vx = (this.pos.x - px) / dt, vz = (this.pos.z - pz) / dt;
        this.heading = 0.15;
        swingTarget = [THREE.MathUtils.clamp(-vx * 0.3, -0.7, 0.7), THREE.MathUtils.clamp(vz * 0.3, -0.7, 0.7)];
        const k = Math.sin(time * 16);
        a.feet = [k * 0.7, -k * 0.7];
        a.arm = [1.3 + k * 0.15, 1.3 - k * 0.15];
        a.expr = Math.hypot(vx, vz) > 2.5 ? 'surprised' : s.alegria > 40 ? 'love' : 'sad';
        break;
      }
      case 'fall': {
        this.vy -= 9.8 * dt;
        this.y += this.vy * dt;
        const f = Math.min(1, dt * 8);
        this.pos.x += (d.tx - this.pos.x) * f;
        this.pos.z += (d.tz - this.pos.z) * f;
        a.arm = [1.4, 1.4];
        a.feet = [0.6, -0.6];
        a.sq = 0.08;
        a.expr = 'surprised';
        if (this.y <= d.ground) {
          this.y = d.ground;
          this.pos.x = d.tx;
          this.pos.z = d.tz;
          this.landed(d.land);
        }
        break;
      }
      case 'land': {
        a.expr = this.t < 0.5 ? 'surprised' : 'happy';
        if (this.t > 0.6) { this.ctx.say(pick(['¡Uf!', '¡Otra vez!', '¡Hop!'])); this.idle(); }
        break;
      }
    }

    if (this.holding) { a.arm = [2.3, 2.3]; a.armX = [0, 0]; } // sostiene un cubo sobre la cabeza

    // balanceo tipo péndulo cuando la cargas (y vuelta a quieta al soltarla)
    const [stx, stz] = swingTarget || [0, 0];
    this.swingV.x += ((stx - this.swing.x) * 60 - this.swingV.x * 6) * dt;
    this.swingV.y += ((stz - this.swing.y) * 60 - this.swingV.y * 6) * dt;
    this.swing.addScaledVector(this.swingV, dt);

    // aplicar la pose
    if (this.poke > 0) this.poke = Math.max(0, this.poke - dt);
    const sq = a.sq - Math.sin(this.poke * 28) * this.poke * 0.5;
    this.squash.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    this.yaw += angleDelta(this.yaw, this.heading) * Math.min(1, dt * 10);
    const tz = a.tz + this.swing.x, tx = a.tx + this.swing.y;
    this.root.rotation.set(tx, this.yaw, tz, 'YXZ');
    let ox = 0, oz = 0;
    if (this.mode === 'carried') { // girar desde la corona, no desde los pies
      const lx = CROWN_H * Math.sin(tz), lz = -CROWN_H * Math.sin(tx);
      ox = lx * Math.cos(this.yaw) + lz * Math.sin(this.yaw);
      oz = -lx * Math.sin(this.yaw) + lz * Math.cos(this.yaw);
    }
    this.root.position.set(this.pos.x + ox, this.y, this.pos.z + oz);
    this.feet.forEach((f, i) => { f.rotation.x = a.feet[i]; f.position.y = this.footY[i] + a.lift[i]; });
    this.arms.forEach((m, i) => { m.rotation.z = a.arm[i] * (i ? 1 : -1); m.rotation.x = a.armX[i]; });

    // cara
    let e = a.expr;
    if (this.overrideT > 0) { this.overrideT -= dt; e = this.override; }
    if (!e) {
      const low = Math.min(s.alegria, s.limpio);
      e = s.comida < 25 ? 'hungry' : (low < 25 || s.energia < 15) ? 'sad' : 'happy';
    }
    this.blinkT -= dt;
    if (this.blinkT < -0.12) this.blinkT = 2 + Math.random() * 3;
    this.face.set(e, BLINKS.has(e) && this.blinkT < 0);

    // se ve sucia si le falta limpieza
    const dirt = Math.max(0, (40 - s.limpio) / 40) * 0.55;
    this.bodyMat.color.copy(this.baseColor).lerp(this.dirtColor, dirt);
  }
}
