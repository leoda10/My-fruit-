import * as THREE from 'three';
import { addOutlines, toonMaterial } from '../world/toon.js';

// La mano mágica: aparece de un anillo de luz, agarra a la fruta por la
// corona mientras la cargas y desaparece con destellos al soltarla.

const easeOutBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const HAND_SCALE = 1.7;              // tamaño de la mano respecto al modelo
const OFFSET_Y = 0.065 * HAND_SCALE; // la palma queda justo encima de la corona

export class MagicHand {
  constructor(root, fx) {
    this.root = root;
    this.fx = fx;
    const get = (n) => root.getObjectByName(n);
    this.fingers = [0, 1, 2, 3].map((i) => get('Finger' + i));
    this.tips = [0, 1, 2, 3].map((i) => get('FingerTip' + i));
    this.thumb = get('Thumb');
    this.thumbTip = get('ThumbTip');
    this.portal = get('Portal');

    const skin = toonMaterial(new THREE.Color('#f6eeff'), { emissive: new THREE.Color('#b48cff'), emissiveIntensity: 0.35 });
    const cuff = toonMaterial(new THREE.Color('#b79cff'), { emissive: new THREE.Color('#7b4dff'), emissiveIntensity: 0.25 });
    const glow = new THREE.MeshBasicMaterial({ color: '#ffc8f0' });
    const outlined = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.name === 'Portal' ? glow : o.name === 'Cuff' ? cuff : skin;
      o.castShadow = false;
      o.raycast = () => {};
      if (o.name !== 'Portal') outlined.push(o);
    });
    addOutlines(outlined, { color: 0x6a3fd6, width: 0.004 });

    this.state = 'hidden';
    this.t = 0;
    this.grip = 0;
    this.pos = new THREE.Vector3();
    this.prev = new THREE.Vector3();
    this.sparkleT = 0;
    root.visible = false;
  }

  grab(target) {
    this.state = 'in';
    this.t = 0;
    this.pos.copy(target).y += OFFSET_Y;
    this.prev.copy(this.pos);
    this.root.visible = true;
    this.burst(this.pos.clone().setY(this.pos.y + 0.4), 8);
  }

  release() {
    if (this.state === 'hidden') return;
    this.state = 'out';
    this.t = 0;
  }

  burst(at, n) {
    this.fx.emit('sparkle', at, n, { size: 0.1, spread: 0.35, vy: 0.4, vx: 0.8, life: 0.8 });
  }

  update(dt, time, target) {
    if (this.state === 'hidden') return;
    this.t += dt;
    let scale = 1, drop = 0;

    if (this.state === 'in') {
      const k = Math.min(1, this.t / 0.28);
      scale = easeOutBack(k);
      drop = (1 - k) * 0.45;
      this.grip = THREE.MathUtils.clamp((this.t - 0.14) / 0.14, 0, 1);
      if (this.t > 0.3) this.state = 'hold';
    } else if (this.state === 'hold') {
      this.grip = 1;
    } else if (this.state === 'out') {
      this.grip = Math.max(0, 1 - this.t / 0.12);
      const k = Math.max(0, (this.t - 0.1) / 0.3);
      drop = -k * 0.4;
      scale = 1 - k;
      if (this.t > 0.1 && !this.bursted) { this.bursted = true; this.burst(this.pos.clone(), 10); }
      if (k >= 1) { this.state = 'hidden'; this.root.visible = false; this.bursted = false; return; }
    }

    // seguir la corona (al soltar, se queda donde estaba y se va hacia arriba)
    if (this.state !== 'out') this.pos.set(target.x, target.y + OFFSET_Y, target.z);
    const speed = this.pos.distanceTo(this.prev) / Math.max(dt, 1e-3);
    this.prev.copy(this.pos);

    this.root.position.set(this.pos.x, this.pos.y + drop + Math.sin(time * 3) * 0.006, this.pos.z);
    this.root.rotation.set(0, 0.15, Math.sin(time * 2.2) * 0.05);
    this.root.scale.setScalar(Math.max(0.001, scale) * HAND_SCALE);
    this.portal.scale.setScalar(1 + Math.sin(time * 6) * 0.08);

    // dedos: abiertos (0) → cerrados alrededor de la corona (1)
    const g = this.grip;
    this.fingers.forEach((f, i) => { f.rotation.x = g * (1.1 + i * 0.04); });
    this.tips.forEach((f) => { f.rotation.x = g * 1.0; });
    this.thumb.rotation.x = -g * 0.9;
    this.thumbTip.rotation.x = -g * 0.8;

    // destellos, más cuando se mueve rápido
    this.sparkleT -= dt * (1 + Math.min(speed, 4) * 2);
    if (this.sparkleT < 0 && this.state === 'hold') {
      this.sparkleT = 0.18;
      this.fx.emit('sparkle', this.pos.clone().setY(this.pos.y + 0.12), 1, { size: 0.07, spread: 0.25, vy: -0.15, vx: 0.2, life: 0.9 });
    }
  }
}
