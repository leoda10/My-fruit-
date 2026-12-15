import * as THREE from 'three';

// Ratón y pantalla táctil (iPad) con los mismos gestos:
//   tocar = interactuar · mantener presionado o arrastrar la fresa o la pelota = agarrarla
//   (la pelota sale volando en la dirección del gesto al soltarla)
const HOLD_MS = 220;
const MOVE_PX = 12;
const GRABBABLE = ['pet', 'ball'];

export class Input {
  constructor(canvas, camera, handlers) {
    this.canvas = canvas;
    this.camera = camera;
    // { pickables(), onTap(tag, point), onGrab(tag), onDrag(ray, tag), onRelease(tag), closeup(), onStroke(px) }
    this.h = handlers;
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    this.down = null;
    this.grabbing = false;
    this.enabled = true;

    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    canvas.addEventListener('pointerup', (e) => this.onUp(e));
    canvas.addEventListener('pointercancel', (e) => this.onUp(e, true));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  cast(e) {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    return this.ray;
  }

  pick(e) {
    const hits = this.cast(e).intersectObjects(this.h.pickables(), true);
    for (const hit of hits) {
      let o = hit.object;
      while (o && !o.userData.tag) o = o.parent;
      if (o) return { tag: o.userData.tag, point: hit.point };
    }
    return null;
  }

  onDown(e) {
    if (!this.enabled || this.down) return;
    this.canvas.setPointerCapture?.(e.pointerId);
    const hit = this.pick(e);
    this.down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, hit };
    if (GRABBABLE.includes(hit?.tag) && !this.h.closeup?.()) {
      this.timer = setTimeout(() => this.grab(e), HOLD_MS);
    }
  }

  grab(e) {
    clearTimeout(this.timer);
    if (!this.down || this.grabbing) return;
    const tag = this.down.hit.tag;
    if (this.h.onGrab(tag)) {
      this.grabbing = tag;
      this.canvas.style.cursor = 'grabbing';
      this.h.onDrag(this.cast(e), tag);
    }
  }

  onMove(e) {
    if (!this.down) {
      if (e.pointerType === 'mouse' && this.enabled) {
        const hit = this.pick(e);
        this.canvas.style.cursor = GRABBABLE.includes(hit?.tag) ? 'grab' : hit && hit.tag !== 'floor' ? 'pointer' : 'default';
      }
      return;
    }
    if (e.pointerId !== this.down.id) return;
    const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
    if (this.h.closeup?.()) { // primer plano: deslizar sobre la fruta = acariciar
      if (this.down.hit?.tag === 'pet') this.h.onStroke(Math.hypot(e.clientX - this.down.lx, e.clientY - this.down.ly));
      this.down.lx = e.clientX;
      this.down.ly = e.clientY;
      return;
    }
    if (!this.grabbing && GRABBABLE.includes(this.down.hit?.tag) && moved > MOVE_PX) this.grab(e);
    if (this.grabbing) this.h.onDrag(this.cast(e), this.grabbing);
  }

  onUp(e, cancelled = false) {
    if (!this.down || e.pointerId !== this.down.id) return;
    clearTimeout(this.timer);
    const moved = Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y);
    if (this.grabbing) this.h.onRelease(this.grabbing);
    else if (!cancelled && moved < MOVE_PX && this.down.hit) this.h.onTap(this.down.hit.tag, this.down.hit.point);
    this.down = null;
    this.grabbing = false;
    this.canvas.style.cursor = 'default';
  }
}
