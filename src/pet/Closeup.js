import * as THREE from 'three';
import { clamp } from '../core/state.js';
import { FOODS } from './foods.js';

// Primer plano: al tocar a la fruta, la cámara se acerca a su cara.
// Desde ahí se la acaricia (deslizando el dedo) y se le da de comer.

const ease = (k) => k * k * (3 - 2 * k);
const FACE = new THREE.Vector3(0, 0.33, 0);      // centro de la cara (coordenadas del modelo)
const MOUTH = new THREE.Vector3(0, 0.29, 0.26);  // delante de la boca

export class Closeup {
  constructor({ camera, scene, pet, foods, ctx, onChange }) {
    this.camera = camera;
    this.scene = scene;
    this.pet = pet;
    this.foods = foods;
    this.ctx = ctx; // { state, audio, fx, say }
    this.onChange = onChange;
    this.active = false;
    this.blend = 0;
    this.dir = new THREE.Vector3(0, 0, 1);
    this.eating = null;
    this.lastLove = 0;
    this.v = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
  }

  enter(fromCamera) {
    if (this.active) return true;
    const p = this.pet.pos;
    this.dir.set(fromCamera.x - p.x, 0, fromCamera.z - p.z).normalize();
    if (!this.pet.enterCloseup(Math.atan2(this.dir.x, this.dir.z))) return false;
    this.active = true;
    this.ctx.audio.play('zoom');
    this.ctx.say(['¡Hola!', '¿Me das algo?', '¡Hola, hola!'][Math.floor(Math.random() * 3)], 1.6);
    this.onChange(true);
    return true;
  }

  leave() {
    if (!this.active) return;
    this.active = false;
    if (this.eating) { this.scene.remove(this.eating.mesh); this.eating = null; }
    this.pet.leaveCloseup();
    this.ctx.audio.play('ui');
    this.onChange(false);
  }

  // ------------------------------------------------------------ caricias
  stroke(px) {
    if (!this.active || this.eating) return;
    this.rub = (this.rub || 0) + px;
    if (this.rub < 55) return;
    this.rub = 0;
    const s = this.ctx.state, now = performance.now();
    this.pet.express(Math.random() < 0.5 ? 'love' : 'tickle', 0.9);
    this.pet.joy(0.7);
    this.ctx.fx.emit('heart', this.pet.root.localToWorld(this.v.copy(FACE)).add(new THREE.Vector3(0, 0.25, 0)), 2,
      { size: 0.08, spread: 0.35, vy: 0.5, life: 1 });
    this.ctx.audio.play('purr');
    if (now - this.lastLove > 400) { s.alegria = clamp(s.alegria + 1); this.lastLove = now; }
    if (Math.random() < 0.12) this.ctx.say(['Mmm…', '¡Qué rico!', '¡Más, más!', 'Purrr…'][Math.floor(Math.random() * 4)], 1.2);
  }

  boop() {
    if (this.eating) return;
    this.pet.boop();
  }

  // ------------------------------------------------------------ comida
  feed(id) {
    if (!this.active || this.eating) return false;
    const def = FOODS[id], s = this.ctx.state;
    if (def.limited && (s.comidas[id] ?? 0) <= 0) {
      this.ctx.say('¡Ya no queda! Mañana llega más');
      this.ctx.audio.play('sad');
      return false;
    }
    if (s.comida >= 97) {
      this.pet.express('grumpy', 1.5);
      this.ctx.say('Estoy llenita…');
      this.ctx.audio.play('sad');
      return false;
    }
    if (def.limited) s.comidas[id]--;
    const mesh = this.foods.clone(id);
    mesh.scale.setScalar(1.3);
    this.scene.add(mesh);
    // sale desde abajo de la pantalla, cerca de la cámara
    const cam = this.camera, fwd = cam.getWorldDirection(new THREE.Vector3());
    const down = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(-0.22);
    const start = cam.position.clone().addScaledVector(fwd, 0.55).add(down);
    this.eating = { id, def, mesh, start, t: 0, bites: 0, chomp: false };
    this.ctx.audio.play('serve');
    return true;
  }

  updateEating(dt) {
    const e = this.eating;
    if (!e) return;
    e.t += dt;
    const mouth = this.pet.root.localToWorld(this.v.copy(MOUTH));
    const FLY = 0.5;
    if (e.t < FLY) {
      const k = e.t / FLY;
      e.mesh.position.lerpVectors(e.start, mouth, ease(k)).y += Math.sin(Math.PI * k) * 0.12;
      e.mesh.rotation.y += dt * 6;
      if (k > 0.55) this.pet.express('eat_open', 0.1);
      return;
    }
    e.mesh.position.copy(mouth);
    const t = e.t - FLY;
    const c = Math.sin(t * 8);
    this.pet.express(c > 0 ? 'eat_open' : 'eat_closed', 0.1);
    if (c > 0.95 && !e.chomp) {
      e.chomp = true;
      e.bites++;
      e.mesh.scale.multiplyScalar(0.68);
      this.pet.poke = 0.22;
      this.ctx.audio.play('chomp');
      this.ctx.fx.emit('crumb', mouth.clone(), 4, { size: 0.03, spread: 0.08, vy: 0.6, vx: 0.7, g: 4, life: 0.6 });
    }
    if (c < 0) e.chomp = false;
    if (e.bites >= 3 && c < -0.5) this.finishEating();
  }

  finishEating() {
    const { def, mesh } = this.eating;
    const s = this.ctx.state;
    this.scene.remove(mesh);
    this.eating = null;
    s.comida = clamp(s.comida + def.comida);
    s.alegria = clamp(s.alegria + (def.alegria || 0));
    s.energia = clamp(s.energia + (def.energia || 0));
    this.pet.express(def.favorite ? 'love' : 'tickle', def.favorite ? 1.8 : 1.1);
    this.pet.joy(def.favorite ? 1.6 : 0.8);
    if (def.favorite) this.ctx.fx.emit('heart', this.pet.root.localToWorld(this.v.copy(FACE)).add(new THREE.Vector3(0, 0.25, 0)), 6, { size: 0.09, spread: 0.5, vy: 0.6 });
    this.ctx.say(def.line);
    this.ctx.audio.play('happy');
    this.onChange(true);
  }

  // ------------------------------------------------------------ cámara
  update(dt) {
    this.blend = THREE.MathUtils.clamp(this.blend + (this.active ? dt : -dt) * 2.2, 0, 1);
    this.updateEating(dt);
  }

  /** Mezcla la cámara normal con la del primer plano. */
  applyCamera(normalPos, normalLook) {
    const k = ease(this.blend);
    if (k <= 0) { this.camera.position.copy(normalPos); this.camera.lookAt(normalLook); return; }
    const face = this.pet.root.localToWorld(this.v.copy(FACE));
    this.camLook.copy(face); this.camLook.y -= 0.02;
    this.camPos.copy(face).addScaledVector(this.dir, 1.75).add(new THREE.Vector3(0, 0.1, 0));
    this.camera.position.lerpVectors(normalPos, this.camPos, k);
    this.camera.lookAt(this.camLook.lerp(normalLook, 1 - k));
  }
}
