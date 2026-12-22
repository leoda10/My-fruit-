import * as THREE from 'three';
import { Face } from '../../pet/Face.js';
import { addOutlines } from '../../world/toon.js';

// La fresa espectadora: baila si vas bien, se preocupa si se acumulan las
// cajitas, y cuando pierdes le da un calambre, queda en los huesos… y se deshace (Bones.js).

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TALK = {
  joy: ['¡Jugo!', '¡Bien!', '¡Eso!', '¡Qué rico!'],
  combo: ['¡COMBO!', '¡Increíble!', '¡Eres genial!'],
  worried: ['Mmm… cuidado', 'Se está llenando…', '¡Haz una fila!'],
  scared: ['¡Ay, ay, ay!', '¡Se va a caer!', '¡Auxilio!'],
  relief: ['¡Uf! Qué alivio', '¡Nos salvamos!'],
};

export class Berry {
  constructor(petRoot, footY, skel, bones, { fx, audio, say }) {
    this.bones = bones;
    this.fx = fx; this.audio = audio; this.say = say;
    this.root = new THREE.Group();
    this.model = petRoot.clone(true);
    this.model.scale.setScalar(1);
    this.model.position.set(0, 0, 0);
    this.model.rotation.set(0, 0, 0);
    this.model.visible = true;
    this.face = new Face(this.model.getObjectByName('Face'));
    const g = (n) => this.model.getObjectByName(n);
    this.squash = g('Squash');
    this.feet = [g('FootL'), g('FootR')];
    this.arms = [g('ArmL'), g('ArmR')];
    this.footY = footY;

    this.skel = skel;
    skel.position.set(0, 0, 0);
    const s = (n) => skel.getObjectByName(n);
    this.sSquash = s('SkelSquash');
    this.sArms = [s('SkelArmL'), s('SkelArmR')];
    this.sFeet = [s('SkelFootL'), s('SkelFootR')];
    this.jaw = s('Jaw');
    this.jawY = this.jaw.position.y;
    skel.visible = false;
    this.root.add(this.model, skel);
    this.yaw = -0.42;
    this.fall = 0;
    this.reset();
  }

  reset() {
    this.bones.restore();
    this.mode = 'calm';
    this.mood = 'happy';
    this.t = 0;
    this.joyT = 0;
    this.big = false;
    this.moodT = 0;
    this.sweatT = 0;
    this.blink = 2;
    this.skel.visible = false;
    this.model.visible = true;
  }

  head() { return this.root.localToWorld(new THREE.Vector3(0, 0.62, 0)); }
  get size() { return this.root.scale.x; }

  /** El ánimo depende de qué tan alto está el montón (0 a 1). */
  setDanger(d) {
    if (this.mode !== 'calm') return;
    const limit = { happy: [0.5, 0.72], worried: [0.43, 0.72], scared: [0.43, 0.64] }[this.mood];
    const mood = d >= limit[1] ? 'scared' : d >= limit[0] ? 'worried' : 'happy';
    if (mood === this.mood) return;
    const rank = { happy: 0, worried: 1, scared: 2 };
    if (rank[mood] > rank[this.mood]) { this.say(pick(TALK[mood])); this.audio.play(mood === 'scared' ? 'sad' : 'tap'); }
    else if (mood === 'happy') this.say(pick(TALK.relief));
    this.mood = mood;
    this.moodT = 0;
  }

  cheer(big) {
    if (this.mode !== 'calm') return;
    this.joyT = big ? 1.7 : 0.95;
    this.joyLen = this.joyT;
    this.big = big;
    this.say(pick(big ? TALK.combo : TALK.joy));
    this.fx.emit(big ? 'star' : 'heart', this.head(), big ? 9 : 4, { size: this.size * 0.1, spread: this.size * 0.5, vy: this.size * 0.5, vx: this.size * 0.4, life: 1.1 });
  }

  /** Perdiste: sorpresa → calambre → esqueleto. */
  shock() { this.say(''); this.mode = 'gasp'; this.t = 0; this.joyT = 0; }
  zap() { this.mode = 'zap'; this.t = 0; this.audio.play('zap'); }
  /** Los huesos se juntan otra vez y, ¡puf!, vuelve a ser fresa. */
  revive() {
    if (!this.bones.on) { this.reborn(); return; }
    this.mode = 'gather';
    this.bones.recall();
    this.audio.play('bones');
  }
  reborn() {
    this.fx.emit('puff', this.root.localToWorld(new THREE.Vector3(0, 0.3, 0)), 12, { size: this.size * 0.3, spread: this.size * 0.6, vy: 1.5, vx: 2, life: 0.7 });
    this.audio.play('magic');
    this.reset();
    this.cheer(false);
  }

  update(dt, time) {
    this.t += dt;
    this.moodT += dt;
    let sq = 0, tz = 0, tx = 0, y = 0, yaw = this.yaw, dx = 0, spin = 0;
    let arm = [0.2, 0.2], feet = [0, 0], expr = 'happy';
    const w = Math.sin(time * 7.2);
    if (this.mode === 'calm' && this.joyT > 0) {
      this.joyT -= dt;
      const k = 1 - Math.max(0, this.joyT) / this.joyLen;
      const hop = Math.abs(Math.sin(k * Math.PI * (this.big ? 4 : 2)));
      y = hop * (this.big ? 0.22 : 0.14);
      sq = 0.08 - (1 - hop) * 0.16;
      arm = [1.5 + w * 0.25, 1.5 - w * 0.25];
      feet = [hop * 0.6, hop * 0.6];
      if (this.big) spin = k * Math.PI * 2 * 2;
      yaw *= 0.5;
      expr = this.big ? 'love' : 'tickle';
    } else if (this.mode === 'calm' && this.mood === 'happy') {   // baila al ritmo
      sq = Math.abs(w) * 0.05;
      tz = Math.sin(time * 3.6) * 0.09;
      arm = [0.45 + w * 0.35, 0.45 - w * 0.35];
      feet = [Math.max(0, w) * 0.35, Math.max(0, -w) * 0.35];
    } else if (this.mode === 'calm' && this.mood === 'worried') { // se come las uñas
      expr = 'worried';
      tz = Math.sin(time * 2.2) * 0.05;
      tx = -0.06;                                                // mira hacia arriba
      sq = Math.sin(time * 5) * 0.015;
      arm = [1.9 + Math.sin(time * 14) * 0.08, 1.9 - Math.sin(time * 14) * 0.08];
      this.sweat(dt, 1.1);
    } else if (this.mode === 'calm') {                           // pánico
      expr = 'scared';
      const r = Math.sin(time * 9);
      dx = Math.sin(time * 4.5) * 0.09 + Math.sin(time * 60) * 0.006;
      tz = r * 0.08;
      y = Math.abs(r) * 0.03;
      arm = [2.2 + Math.sin(time * 22) * 0.4, 2.2 + Math.cos(time * 22) * 0.4];
      feet = [r * 0.8, -r * 0.8];
      this.sweat(dt, 0.3);
    } else if (this.mode === 'gasp') {
      expr = 'scared';
      y = Math.sin(Math.min(1, this.t / 0.3) * Math.PI) * 0.12;
      sq = 0.1;
      arm = [2.4, 2.4];
    } else if (this.mode === 'zap') {                            // parpadea entre fresa y huesos
      expr = 'surprised';
      const on = this.t > 0.8 || Math.floor(this.t * 14) % 2 === 1;
      this.skel.visible = on;
      this.model.visible = !on;
      dx = (Math.random() - 0.5) * 0.05;
      sq = 0.06 + Math.random() * 0.05;
      arm = [1.7 + Math.random() * 0.4, 1.7 + Math.random() * 0.4];
      if (this.t > 0.95) { this.mode = 'bones'; this.t = 0; this.audio.play('bones'); }
    } else {                                                     // esqueleto: castañetea y luego se deshace
      const shaky = true;
      dx = shaky ? Math.sin(time * 55) * 0.012 : 0;
      tz = Math.sin(time * 1.6) * 0.05;
      sq = -0.04 + Math.sin(time * 1.8) * 0.015;
      arm = [0.1 + (shaky ? Math.random() * 0.3 : 0), 0.1 + (shaky ? Math.random() * 0.3 : 0)];
      yaw = this.yaw * 0.4;
      this.jaw.position.y = this.jawY - (shaky ? Math.abs(Math.sin(time * 38)) * 0.022 : 0.006 + Math.max(0, Math.sin(time * 1.8)) * 0.012);
    }

    if (this.mode === 'gather') { yaw = this.yaw * 0.4; tz = 0; dx = 0; sq = 0; }

    this.root.rotation.set(tx, yaw + spin, tz, 'YXZ');
    this.root.position.set(this.home.x + dx * this.size, this.home.y + y * this.size, this.home.z);
    this.bones.update(dt, this.root);
    if (this.mode === 'gather' && this.bones.gathered) { this.reborn(); return; }
    if (this.bones.on) return;                                   // ya no hay esqueleto que mover
    if (this.mode === 'bones' && this.t > 0.8) { this.bones.crumble(this.root); return; }
    const s = this.skel.visible;
    (s ? this.sSquash : this.squash).scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    (s ? this.sArms : this.arms).forEach((m, i) => { m.rotation.set(0, 0, arm[i] * (i ? 1 : -1)); });
    (s ? this.sFeet : this.feet).forEach((m, i) => { m.rotation.x = feet[i]; });
    if (!s) this.feet.forEach((f, i) => { f.position.y = this.footY[i]; });
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3;
    this.face.set(expr, expr === 'happy' && this.blink < 0);
  }

  sweat(dt, every) {
    this.sweatT -= dt;
    if (this.sweatT > 0) return;
    this.sweatT = every;
    this.fx.emit('drop', this.head(), 1, { size: this.size * 0.045, spread: this.size * 0.45, vy: this.size * 0.3, vx: this.size * 0.5, g: this.size * 1.1, life: 0.9, color: 0x8fdcff });
  }
}

/** Contorno de los huesos (una sola vez, el esqueleto se reutiliza). */
export function outlineSkeleton(skel) {
  const list = [];
  skel.traverse((o) => { if (o.isMesh && !/^(Socket|Pupil|Nose|Pit)/.test(o.name)) list.push(o); });
  addOutlines(list, { width: 0.005, color: 0x3a1a2a });
}
