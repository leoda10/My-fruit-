import * as THREE from 'three';
import { addOutlines } from './toon.js';

// La casa: límites del suelo, obstáculos, muebles interactivos y la pelota.
export const FLOOR = { minX: -2.3, maxX: 2.35, minZ: -1.8, maxZ: 1.9 };
const SOLID = ['Tub', 'Shelf', 'Plant', 'Lamp', 'Bed', 'Bowl']; // los cubos se mueven: world/Blocks.js
const BALL_R = 0.13;

export class Room {
  constructor(gltfScene, scene) {
    this.root = gltfScene;
    scene.add(gltfScene);
    const get = (n) => gltfScene.getObjectByName(n);

    this.bed = get('Bed');
    this.bowl = get('Bowl');
    this.bowlFood = get('BowlFood');
    this.tub = get('Tub');
    this.sky = get('Sky');
    this.ball = get('Ball');
    scene.attach(this.ball);

    // etiquetas para saber qué se tocó
    this.bed.userData.tag = 'bed';
    this.bowl.userData.tag = 'bowl';
    this.tub.userData.tag = 'tub';
    this.ball.userData.tag = 'ball';
    const floors = [];
    gltfScene.traverse((o) => {
      if (/^Plank|^Rug/.test(o.name)) { o.userData.tag = 'floor'; floors.push(o); }
    });
    this.pickables = [this.bed, this.bowl, this.tub, this.ball, ...floors];

    // cajas de colisión (en el plano XZ) de los muebles
    gltfScene.updateMatrixWorld(true);
    this.solids = SOLID.map((n) => {
      const b = new THREE.Box3().setFromObject(get(n));
      return { name: n, minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z, top: b.max.y };
    });

    // puntos a los que la fresa camina para usar cada mueble
    const p = (o) => o.getWorldPosition(new THREE.Vector3());
    this.spots = {
      bowl: p(this.bowl).add(new THREE.Vector3(-0.5, 0, 0.32)),
      bowlCenter: p(this.bowl),
      bed: p(this.bed).add(new THREE.Vector3(0.85, 0, 0.4)),
      bedCenter: p(this.bed).setY(0.31),
      tub: p(this.tub).add(new THREE.Vector3(0.95, 0, 0)),
      tubCenter: p(this.tub).setY(0.135),
    };

    this.ballVel = new THREE.Vector2();
    this.ballY = BALL_R;
    this.ballVy = 0;
    this.ballHeld = false;
    this.samples = []; // posiciones recientes mientras se sostiene, para calcular el lanzamiento
    addOutlines([this.ball, gltfScene.getObjectByName('BowlFood')]);
    this.setBowl(true);
  }

  setBowl(full) {
    this.bowlFull = full;
    this.bowlFood.visible = full;
    this.bowlFood.scale.setScalar(1);
  }

  blocked(x, z, pad = 0.2, ignore = null) {
    if (x < FLOOR.minX || x > FLOOR.maxX || z < FLOOR.minZ || z > FLOOR.maxZ) return true;
    return this.solids.some((s) => s.name !== ignore &&
      x > s.minX - pad && x < s.maxX + pad && z > s.minZ - pad && z < s.maxZ + pad);
  }

  inside(name, x, z) {
    const s = this.solids.find((o) => o.name === name);
    return x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ;
  }

  randomFree(pad = 0.35) {
    for (let i = 0; i < 40; i++) {
      const x = THREE.MathUtils.lerp(FLOOR.minX, FLOOR.maxX, Math.random());
      const z = THREE.MathUtils.lerp(FLOOR.minZ, FLOOR.maxZ, Math.random());
      if (!this.blocked(x, z, pad)) return new THREE.Vector3(x, 0, z);
    }
    return new THREE.Vector3(0.3, 0, 0.4);
  }

  nearestFree(v, pad = 0.3) {
    if (!this.blocked(v.x, v.z, pad)) return v.clone().setY(0);
    for (let r = 0.1; r < 3; r += 0.1) {
      for (let a = 0; a < Math.PI * 2; a += 0.4) {
        const x = v.x + Math.cos(a) * r, z = v.z + Math.sin(a) * r;
        if (!this.blocked(x, z, pad)) return new THREE.Vector3(x, 0, z);
      }
    }
    return new THREE.Vector3(0.3, 0, 0.4);
  }

  kickBall(dx, dz, power) {
    if (this.ballHeld) return;
    const l = Math.hypot(dx, dz) || 1;
    this.ballVel.set((dx / l) * power, (dz / l) * power);
    this.ballVy = power * 0.6;
  }

  // ------------------------------------------------------------ agarrar y lanzar
  holdBall() {
    this.ballHeld = true;
    this.ballVel.set(0, 0);
    this.ballVy = 0;
    this.samples.length = 0;
  }

  /** Mueve la pelota sostenida hacia (x, y, z), dentro del cuarto. */
  dragBall(x, y, z, now) {
    const b = this.ball.position;
    const nx = THREE.MathUtils.clamp(x, FLOOR.minX + BALL_R, FLOOR.maxX - BALL_R);
    const nz = THREE.MathUtils.clamp(z, FLOOR.minZ + BALL_R, FLOOR.maxZ - BALL_R);
    const dist = Math.hypot(nx - b.x, nz - b.z);
    if (dist > 0.001) this.ball.rotateOnWorldAxis(new THREE.Vector3(nz - b.z, 0, -(nx - b.x)).normalize(), dist / BALL_R * 0.5);
    b.set(nx, y, nz);
    this.ballY = y;
    this.samples.push({ t: now, x: nx, z: nz });
    while (this.samples.length > 2 && now - this.samples[0].t > 0.12) this.samples.shift();
  }

  /** Suelta la pelota con la velocidad del gesto. Devuelve la rapidez del lanzamiento. */
  throwBall(now) {
    if (import.meta.env?.DEV) this.lastSamples = this.samples.map((o) => ({ ...o }));
    this.ballHeld = false;
    const s = this.samples, a = s[0], b = s[s.length - 1];
    let vx = 0, vz = 0;
    if (a && b && now - a.t < 0.25 && b.t - a.t > 0.01) {
      const dt = Math.max(0.03, b.t - a.t);
      vx = (b.x - a.x) / dt;
      vz = (b.z - a.z) / dt;
    }
    let speed = Math.hypot(vx, vz);
    const MAX = 7;
    if (speed > MAX) { vx *= MAX / speed; vz *= MAX / speed; speed = MAX; }
    this.ballVel.set(vx, vz);
    this.ballVy = speed > 0.5 ? 1 + speed * 0.35 : 0; // un lanzamiento sale en arco
    this.samples.length = 0;
    return speed;
  }

  /** ¿La pelota choca con una pared o con un mueble más alto que ella? */
  ballBlocked(x, z, y) {
    const r = BALL_R;
    if (x < FLOOR.minX + r * 0.5 || x > FLOOR.maxX - r * 0.5 || z < FLOOR.minZ + r * 0.5 || z > FLOOR.maxZ - r * 0.5) return true;
    return this.solids.some((s) => y - r < s.top - 0.02 &&
      x > s.minX - r * 0.5 && x < s.maxX + r * 0.5 && z > s.minZ - r * 0.5 && z < s.maxZ + r * 0.5);
  }

  /** Altura del suelo bajo la pelota (encima de un mueble, su tapa). */
  groundAt(x, z) {
    let g = 0, under = null;
    for (const s of this.solids) {
      if (x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ && s.top > g) { g = s.top; under = s; }
    }
    return { g, under };
  }

  get ballLanded() { return !this.ballHeld && this.ballY < BALL_R + 0.12; }

  setNight(t) {
    this.sky.material.color.setRGB(
      THREE.MathUtils.lerp(1, 0.12, t), THREE.MathUtils.lerp(1, 0.13, t), THREE.MathUtils.lerp(1, 0.4, t));
  }

  update(dt) {
    if (this.ballHeld) return;
    const b = this.ball.position, v = this.ballVel;
    const { g, under } = this.groundAt(b.x, b.z);
    const rest = g + BALL_R;
    const speed = v.length();
    if (under || speed > 0.01 || this.ballY > rest + 0.001 || Math.abs(this.ballVy) > 0.01) {
      // horizontal, rebotando contra paredes y muebles (eje por eje)
      const nx = b.x + v.x * dt;
      if (this.ballBlocked(nx, b.z, this.ballY)) v.x *= -0.6; else b.x = nx;
      const nz = b.z + v.y * dt;
      if (this.ballBlocked(b.x, nz, this.ballY)) v.y *= -0.6; else b.z = nz;
      // vertical: gravedad y botes
      this.ballVy -= 9.8 * dt;
      this.ballY += this.ballVy * dt;
      if (this.ballY < rest) {
        this.ballY = rest;
        if (Math.abs(this.ballVy) > 0.6) { this.bounced = Math.abs(this.ballVy); this.ballVy = -this.ballVy * 0.55; }
        else this.ballVy = 0;
        // encima de un mueble: rueda hacia afuera para bajarse
        if (under) {
          // hacia el centro del cuarto, para no atorarse contra la pared
          const ox = -b.x, oz = -b.z, l = Math.hypot(ox, oz) || 1;
          v.x += (ox / l) * 4 * dt;
          v.y += (oz / l) * 4 * dt;
        }
      }
      b.y = this.ballY;
      v.multiplyScalar(Math.max(0, 1 - (this.ballY > rest + 0.01 ? 0.25 : 1.3) * dt));
      // rodar
      const dist = speed * dt;
      if (dist > 0) this.ball.rotateOnWorldAxis(new THREE.Vector3(v.y, 0, -v.x).normalize(), dist / BALL_R);
    }
  }
}
