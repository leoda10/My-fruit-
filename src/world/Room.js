import * as THREE from 'three';
import { addOutlines } from './toon.js';

// La casa: límites del suelo, obstáculos, muebles interactivos y la pelota.
export const FLOOR = { minX: -2.3, maxX: 2.35, minZ: -1.8, maxZ: 1.9 };
const SOLID = ['Tub', 'Shelf', 'Plant', 'Lamp', 'Bed', 'Bowl', 'Block0', 'Block1', 'Block2'];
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
      return { name: n, minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z };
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
    const l = Math.hypot(dx, dz) || 1;
    this.ballVel.set((dx / l) * power, (dz / l) * power);
    this.ballVy = power * 0.6;
  }

  setNight(t) {
    this.sky.material.color.setRGB(
      THREE.MathUtils.lerp(0.4, 0.06, t), THREE.MathUtils.lerp(0.75, 0.08, t), THREE.MathUtils.lerp(1.0, 0.3, t));
  }

  update(dt) {
    const b = this.ball.position, v = this.ballVel;
    const speed = v.length();
    if (speed > 0.01 || this.ballY > BALL_R) {
      // horizontal, rebotando contra paredes y muebles (eje por eje)
      const nx = b.x + v.x * dt;
      if (this.blocked(nx, b.z, BALL_R * 0.5)) v.x *= -0.7; else b.x = nx;
      const nz = b.z + v.y * dt;
      if (this.blocked(b.x, nz, BALL_R * 0.5)) v.y *= -0.7; else b.z = nz;
      // vertical: pequeños botes
      this.ballVy -= 9.8 * dt;
      this.ballY += this.ballVy * dt;
      if (this.ballY < BALL_R) { this.ballY = BALL_R; this.ballVy = Math.abs(this.ballVy) > 0.6 ? -this.ballVy * 0.45 : 0; }
      b.y = this.ballY;
      v.multiplyScalar(Math.max(0, 1 - 1.3 * dt));
      // rodar
      const dist = speed * dt;
      if (dist > 0) this.ball.rotateOnWorldAxis(new THREE.Vector3(v.y, 0, -v.x).normalize(), dist / BALL_R);
    }
  }
}
