import * as THREE from 'three';

// Corazones, estrellas, burbujas, "Z" y migas: sprites pintados en canvas.
const DRAW = {
  heart(x) {
    x.fillStyle = '#ff4f7a';
    x.beginPath(); x.moveTo(32, 54);
    x.bezierCurveTo(2, 32, 12, 4, 32, 20); x.bezierCurveTo(52, 4, 62, 32, 32, 54); x.fill();
  },
  star(x) {
    x.fillStyle = '#ffd23f'; x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 12 : 29, a = (i * Math.PI) / 5 - Math.PI / 2;
      x.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a));
    }
    x.fill();
  },
  bubble(x) {
    x.fillStyle = 'rgba(220,248,255,.5)'; x.strokeStyle = '#ffffff'; x.lineWidth = 4;
    x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(22, 22, 6, 0, 7); x.fill();
  },
  z(x) {
    x.fillStyle = '#6c7cff'; x.strokeStyle = '#fff'; x.lineWidth = 6;
    x.font = 'bold 50px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.strokeText('Z', 32, 34); x.fillText('Z', 32, 34);
  },
  crumb(x) { x.fillStyle = '#f7d488'; x.beginPath(); x.arc(32, 32, 16, 0, 7); x.fill(); },
  sparkle(x) {
    x.fillStyle = 'rgba(255,170,240,.35)'; x.beginPath(); x.arc(32, 32, 20, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 5 : 30, a = (i * Math.PI) / 4;
      x.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a));
    }
    x.fill();
  },
  drop(x) { x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,1)'; x.beginPath(); x.arc(24, 24, 7, 0, 7); x.fill(); },
  puff(x) { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(32, 32, 24, 0, 7); x.fill(); },
};

export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.tex = {};
  }

  texture(kind) {
    if (!this.tex[kind]) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      DRAW[kind](c.getContext('2d'));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      this.tex[kind] = t;
    }
    return this.tex[kind];
  }

  emit(kind, pos, n = 1, o = {}) {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.texture(kind), transparent: true, depthWrite: false, color: o.color ?? 0xffffff }));
      const size = (o.size ?? 0.12) * (0.7 + Math.random() * 0.6);
      const sp = o.spread ?? 0.3;
      s.scale.set(size, size, 1);
      s.position.set(pos.x + (Math.random() - 0.5) * sp, pos.y + (Math.random() - 0.5) * sp * 0.5, pos.z + (Math.random() - 0.5) * sp);
      this.scene.add(s);
      this.list.push({
        s, age: 0, life: o.life ?? 1.2, g: o.g ?? 0,
        v: new THREE.Vector3((Math.random() - 0.5) * (o.vx ?? 0.4), (o.vy ?? 0.5) * (0.6 + Math.random() * 0.6), (Math.random() - 0.5) * (o.vx ?? 0.4)),
      });
    }
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.age += dt;
      p.v.y -= p.g * dt;
      p.s.position.addScaledVector(p.v, dt);
      p.s.material.opacity = Math.min(1, 2 * (1 - p.age / p.life));
      if (p.age >= p.life) {
        this.scene.remove(p.s);
        p.s.material.dispose();
        this.list.splice(i, 1);
      }
    }
  }
}
