import * as THREE from 'three';

// El esqueleto que se deshace: cada hueso se suelta, cae, rebota y queda tirado.
// Después todos vuelan de regreso a su lugar para que la fresa reviva.

// [qué piezas van juntas, cuándo se sueltan (s)]; lo demás va hueso por hueso
const GROUPS = [
  ['skull', /^(Skull|Socket|Pupil|Nose|Pit|Tooth\d)/, 0.95],
  ['jaw', /^(JawBone|ToothB)/, 0.72],
  ['legL', /^(KneeL|LegBoneL)$/, 0.5],
  ['legR', /^(KneeR|LegBoneR)$/, 0.56],
];
const delayOf = (n) => {
  const i = +(n.match(/\d$/)?.[0] ?? 0);
  if (/^(Arm|Hand).*L\d?$/.test(n)) return 0.02 + i * 0.03;
  if (/^(Arm|Hand).*R\d?$/.test(n)) return 0.22 + i * 0.03;
  if (/^Rib/.test(n)) return 0.58 - i * 0.05;
  if (/^Vert/.test(n)) return 0.66 - i * 0.04;
  if (/^Wilt/.test(n)) return 1.0 + i * 0.05;
  return 0.48; // cadera y dedos
};
const UP = new THREE.Vector3(0, 1, 0);
const rand = (a, b) => a + Math.random() * (b - a);
const A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();

export class Bones {
  /** world: { scene, ground(x, z, y, r), bounds() → { x0, x1, z1 }, shove(p, r) } */
  constructor(skel, { world, fx, audio }) {
    this.skel = skel;
    this.world = world;
    this.fx = fx;
    this.audio = audio;
    this.on = false;
    skel.updateMatrixWorld(true);
    const inv = skel.matrixWorld.clone().invert();
    const sets = new Map();
    skel.traverse((m) => {
      if (!m.isMesh || m.userData.outline) return;
      const g = GROUPS.find(([, re]) => re.test(m.name));
      const key = g ? g[0] : m.name;
      if (!sets.has(key)) sets.set(key, { key, delay: g ? g[2] : delayOf(m.name), joined: !!g, meshes: [] });
      sets.get(key).meshes.push({ m, parent: m.parent, p: m.position.clone(), q: m.quaternion.clone(), s: m.scale.clone() });
    });
    this.bodies = [...sets.values()].map((b) => {
      // centro, giro y tamaño de cada hueso cuando el esqueleto está entero
      const box = new THREE.Box3(), M = new THREE.Matrix4();
      const homeP = new THREE.Vector3(), homeQ = new THREE.Quaternion(), half = new THREE.Vector3(), sc = new THREE.Vector3();
      for (const { m } of b.meshes) {
        m.geometry.computeBoundingBox();
        M.multiplyMatrices(inv, m.matrixWorld);
        if (b.joined) box.union(m.geometry.boundingBox.clone().applyMatrix4(M));
        else { M.decompose(homeP, homeQ, sc); m.geometry.boundingBox.getSize(half).multiply(sc).multiplyScalar(0.5); }
      }
      if (b.joined) { box.getCenter(homeP); box.getSize(half).multiplyScalar(0.5); }
      return { ...b, homeP, homeQ, half, node: new THREE.Group(), vel: new THREE.Vector3(), spin: new THREE.Vector3() };
    });
    this.skull = this.bodies.find((b) => b.key === 'skull');
    this.jaw = this.bodies.find((b) => b.key === 'jaw');
  }

  /** Suelta todos los huesos desde donde está el esqueleto. */
  crumble(root) {
    root.updateMatrixWorld(true);
    this.on = true;
    this.back = undefined;
    this.t = 0;
    this.size = root.scale.x;
    this.hopT = 1.6;
    for (const b of this.bodies) {
      this.home(b, root, b.node.position, b.node.quaternion);
      this.world.scene.add(b.node);
      b.node.updateMatrixWorld(true);
      for (const { m } of b.meshes) b.node.attach(m);
      Object.assign(b, { rest: false, bounces: 0, wait: b.delay, setT: 0, to: null, lift: 0 });
      const side = Math.sign(b.homeP.x) || (Math.random() < 0.5 ? -1 : 1), k = this.size / 7.6;
      b.vel.set(side * rand(0.6, 3.4), rand(1, 4), rand(0.8, 4)).multiplyScalar(k);
      b.spin.set(rand(-8, 8), rand(-6, 6), rand(-8, 8));
      if (b === this.skull) { b.vel.set(-2.4 * k, 0, 3 * k); b.spin.set(0, 0, 2.6); }
      if (b === this.jaw) { b.vel.set(2.2 * k, 1.5, 3 * k); b.spin.set(2.5, 1, -1.5); }
    }
  }

  home(b, root, p, q) {
    p.copy(b.homeP).applyMatrix4(root.matrixWorld);
    q.copy(b.homeQ).premultiply(root.getWorldQuaternion(Q));
  }

  /** Qué tan alto queda el centro del hueso, según cómo está girado. */
  support(b, q = b.node.quaternion) {
    Q.copy(q).invert();
    A.copy(UP).applyQuaternion(Q);
    return Math.hypot(A.x * b.half.x, A.y * b.half.y, A.z * b.half.z) * this.size;
  }

  update(dt, root) {
    if (!this.on) return;
    this.t += dt;
    if (this.back !== undefined) { this.gather(dt, root); return; }
    const { x0, x1, z1 } = this.world.bounds();
    let clack = 0;
    for (const b of this.bodies) {
      const p = b.node.position, q = b.node.quaternion, r = Math.max(b.half.x, b.half.z) * this.size;
      if (b.wait > 0) {
        b.wait -= dt;
        // tiembla antes de soltarse (el cráneo se queda un momento en el aire)
        q.multiply(Q2.setFromAxisAngle(A.set(0, 0, 1), Math.sin(this.t * 60) * 0.012));
        if (b.wait <= 0) clack = Math.max(clack, 0.5);
        continue;
      }
      if (b.rest) { this.settle(b, dt); continue; }
      const leaf = /^Wilt\d/.test(b.key);
      b.vel.y -= (leaf ? 15 : 26) * dt;
      if (leaf) { b.vel.multiplyScalar(Math.exp(-dt * 1.8)); b.vel.x += Math.sin(this.t * 6 + b.delay * 40) * 9 * dt; }
      p.addScaledVector(b.vel, dt);
      const w = b.spin.length();
      if (w > 0.001) q.premultiply(Q2.setFromAxisAngle(A.copy(b.spin).divideScalar(w), w * dt)).normalize();
      // no se sale de la pantalla
      if (p.x < x0 + r) { p.x = x0 + r; b.vel.x = Math.abs(b.vel.x) * 0.5; }
      if (p.x > x1 - r) { p.x = x1 - r; b.vel.x = -Math.abs(b.vel.x) * 0.5; }
      if (p.z > z1) { p.z = z1; b.vel.z = -Math.abs(b.vel.z) * 0.25; }
      const y0 = this.world.ground(p.x, p.z, p.y, r) + this.support(b);
      if (p.y > y0) continue;
      p.y += Math.min(y0 - p.y, (Math.max(0, -b.vel.y) + 9) * dt); // sube los escalones sin dar un brinco
      if (b === this.skull) this.world.shove(p, r);
      const hit = -b.vel.y, big = b === this.skull;
      if (hit > 2.5 && b.bounces < 4) {
        b.bounces++;
        b.vel.y = hit * (big ? 0.42 : 0.36);
        b.vel.x *= 0.8; b.vel.z *= 0.8;
        b.spin.multiplyScalar(0.7);
        clack = Math.max(clack, big ? 2 : 1);
        if (big) this.fx.emit('puff', A.copy(p).setY(y0 - r * 0.5).clone(), 4, { size: this.size * 0.12, spread: r * 1.4, vy: 0.8, vx: 3, life: 0.6, color: 0xf3e3c8 });
        continue;
      }
      // ya en el suelo: rueda y se va frenando
      b.vel.y = 0;
      const f = Math.exp(-dt * (big ? 1.7 : 5));
      b.vel.x *= f; b.vel.z *= f;
      if (big) b.spin.set(0, 0, Math.hypot(b.vel.x, b.vel.z) / r * 1.3); // rueda de lado: siempre se le ve la cara
      else b.spin.multiplyScalar(f);
      if (Math.hypot(b.vel.x, b.vel.z) < (big ? 0.9 : 0.5)) this.lie(b);
    }
    this.clackT = (this.clackT || 0) - dt;
    if (clack && this.clackT < 0) { this.clackT = 0.055; this.audio.play(clack > 1 ? 'skull' : 'bone'); }
    this.twitch(dt);
  }

  /** Decide cómo queda acostado un hueso: los largos, a lo largo; los planos, de plano. */
  lie(b) {
    b.rest = true;
    b.setT = 0;
    b.from = b.node.quaternion.clone();
    if (b === this.skull) { b.to = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, -0.2, 0.42)); return; }
    const { x, y, z } = b.half, h = [x, y, z], axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const lo = h.indexOf(Math.min(...h));
    A.fromArray(axes[lo]).applyQuaternion(b.from);         // el lado más delgado mira hacia arriba
    B.set(0, A.y < 0 ? -1 : 1, 0);
    b.to = new THREE.Quaternion().setFromUnitVectors(A, B).multiply(b.from);
  }

  settle(b, dt) {
    b.setT = Math.min(1, b.setT + dt * (b === this.skull ? 2.6 : 5));
    const p = b.node.position, k = b.setT;
    b.node.quaternion.slerpQuaternions(b.from, b.to, k * k * (3 - 2 * k));
    const y = this.world.ground(p.x, p.z, p.y + 0.2, Math.max(b.half.x, b.half.z) * this.size) + this.support(b) + b.lift;
    p.y += (y - p.y) * Math.min(1, dt * 22);
  }

  /** Ya deshecho, el cráneo y la quijada todavía dan saltitos de vez en cuando. */
  twitch(dt) {
    const { skull, jaw } = this;
    if (skull.rest && skull.setT < 1) this.world.shove(skull.node.position, skull.half.x * this.size);
    if (!skull.rest || skull.setT < 1) return;
    this.hopT -= dt;
    if (this.hopT < 0) this.hopT = rand(2.2, 3.6);
    const hop = (from) => { const k = (from - this.hopT) / 0.32; return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; };
    if (this.hopT < 0.9 && this.hopT + dt >= 0.9) this.audio.play('bones');
    skull.lift = Math.max(hop(0.9), hop(0.56) * 0.6) * this.size * 0.06;
    jaw.lift = Math.max(hop(0.8), hop(0.46) * 0.8) * this.size * 0.08;
  }

  /** Los huesos regresan volando a su lugar. */
  recall() {
    this.back = 0;
    this.bodies.forEach((b, i) => { b.p0 = b.node.position.clone(); b.q0 = b.node.quaternion.clone(); b.lag = (i / this.bodies.length) * 0.22; });
  }
  get gathered() { return !this.on || this.back > 0.72; }

  gather(dt, root) {
    this.back += dt;
    root.updateMatrixWorld(true);
    for (const b of this.bodies) {
      const k = THREE.MathUtils.clamp((this.back - b.lag) / 0.46, 0, 1), e = k * k * (3 - 2 * k);
      this.home(b, root, A, Q2);
      b.node.position.lerpVectors(b.p0, A, e).y += Math.sin(k * Math.PI) * this.size * 0.22;
      b.node.quaternion.slerpQuaternions(b.q0, Q2, e);
    }
  }

  /** Vuelve a armar el esqueleto tal como estaba. */
  restore() {
    if (!this.on) return;
    this.on = false;
    for (const b of this.bodies) {
      for (const { m, parent, p, q, s } of b.meshes) {
        parent.add(m);
        m.position.copy(p); m.quaternion.copy(q); m.scale.copy(s);
      }
      b.node.removeFromParent();
    }
  }
}
