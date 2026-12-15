import * as THREE from 'three';
import { clamp } from '../core/state.js';
import { addOutlines, toonify } from '../world/toon.js';
import { FOODS } from './foods.js';

// Cinemática de cumpleaños: se apagan las luces, se prende la vela del pastel
// (que ilumina a la fruta), le aparece un gorrito, decora el pastel, salen
// globos, sopla la vela, vuelven las luces y se lo come.

const ease = (k) => k * k * (3 - 2 * k);
const easeOut = (k) => 1 - (1 - k) * (1 - k);
const back = (k) => { const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }; // rebote al aparecer
const BALLOON_COLORS = [0xff5fa2, 0xffd23f, 0x6fd0ff, 0xa8f0c4, 0xc59bff, 0xff8a5c, 0xff5fa2, 0x6fd0ff, 0xffd23f];
const CANDLE = 1.1; // intensidad de la luz de la vela

// Momentos de la cinemática (segundos)
const T = {
  dark: 1.0,       // se apagan las luces
  stage: 1.05,     // (a oscuras) la fruta y el pastel se colocan
  light: 1.9,      // se prende la vela
  hat: 3.1,        // aparece el gorrito
  deco: 4.0,       // empieza a decorar
  decoGap: 0.34,
  party: 9.0,      // globos y música
  blow: 12.6,      // sopla la vela
  out: 13.2,       // se apaga la vela
  lights: 13.6,    // vuelven las luces
  eat: 15.0,       // se lo come
  end: 17.4,       // vuelve la cámara
  done: 18.6,
};

export class Party {
  constructor({ gltfScene, scene, camera, pet, room, ctx, camDir, onChange }) {
    this.scene = scene;
    this.camera = camera;
    this.pet = pet;
    this.room = room;
    this.ctx = ctx; // { state, audio, fx, say }
    this.camDir = new THREE.Vector3(camDir.x, 0, camDir.z).normalize();
    this.onChange = onChange; // (fase) => 'start' | 'banner' | 'nobanner' | 'end'
    this.active = false;
    this.t = 0;
    this.dark = 0;
    this.camBlend = 0;

    toonify(gltfScene, { shadows: false });
    const get = (n) => gltfScene.getObjectByName(n);
    const outline = (root, skip = /^$/) => {
      const meshes = [];
      root.traverse((o) => { if (o.isMesh && !skip.test(o.name)) meshes.push(o); });
      addOutlines(meshes, { width: 0.004 });
    };

    // pastel
    this.cake = get('Cake');
    outline(this.cake, /Sprinkle|Stripe|Wick|PlateRim/);
    this.cake.removeFromParent();
    this.cake.visible = false;
    scene.add(this.cake);
    this.decos = [];
    const inCake = (n) => this.cake.getObjectByName(n);
    for (let i = 0; inCake('Deco' + i); i++) this.decos.push(inCake('Deco' + i));
    this.decoHome = this.decos.map((d) => d.position.clone());
    // orden alternado: fresita, crema, fresita, crema… y al final las chispitas
    const n = (this.decos.length - 1) / 2;
    this.decoOrder = [];
    for (let i = 0; i < n; i++) this.decoOrder.push(i, i + n);
    this.decoOrder.push(this.decos.length - 1);

    // llama de la vela (sin sombreado: brilla sola) y su luz
    this.candleTop = inCake('CandleTop');
    this.flame = new THREE.Group();
    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb02e }));
    outer.scale.set(1, 1.7, 1);
    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 6), new THREE.MeshBasicMaterial({ color: 0xfff6c8 }));
    inner.scale.set(1, 1.6, 1);
    inner.position.y = -0.006;
    this.flame.add(outer, inner);
    this.flame.visible = false;
    this.candleTop.add(this.flame);
    // la luz existe desde el principio (apagada) para que no haya tirones al prenderla
    this.light = new THREE.PointLight(0xffb060, 0, 5, 1);
    scene.add(this.light);

    // globo y gorrito (plantillas)
    this.balloonTpl = get('Balloon');
    outline(this.balloonTpl, /String/);
    this.hatTpl = get('PartyHat');
    outline(this.hatTpl);
    this.balloons = [];
    this.hat = null;
    this.hatAnchor = pet.root.getObjectByName('HatAnchor');

    this.v = new THREE.Vector3();
    this.stage = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.curLook = new THREE.Vector3();
    this.fired = new Set();
    this.flying = [];
  }

  /** Empieza la cinemática. Devuelve false si ahora no se puede. */
  start() {
    if (this.active || this.pet.asleep) return false;
    this.active = true;
    this.t = 0;
    this.fired.clear();
    this.flying.length = 0;
    this.ctx.audio.play('lightsoff');
    this.planStage();
    this.pet.enterParty(this.headingToCamera());
    this.onChange('start');
    return true;
  }

  headingToCamera() { return Math.atan2(this.camDir.x, this.camDir.z); }

  once(name, at) {
    if (this.t < at || this.fired.has(name)) return false;
    this.fired.add(name);
    return true;
  }

  update(dt, time) {
    this.updateBalloons(dt, time);
    this.updateHat(dt);
    if (!this.active) return;
    this.t += dt;
    const t = this.t, pet = this.pet, fx = this.ctx.fx, audio = this.ctx.audio;

    // luces del cuarto y cámara
    this.dark = t < T.dark ? ease(t / T.dark) : t < T.lights ? 1 : 1 - ease(Math.min(1, (t - T.lights) / 1.1));
    this.camBlend = t < T.end ? ease(Math.min(1, t / 1.4)) : 1 - ease(Math.min(1, (t - T.end) / 1.2));

    if (this.once('stage', T.stage)) this.setStage();

    if (this.once('light', T.light)) {
      this.flame.visible = true;
      this.flameT = 0;
      audio.play('spark');
      fx.emit('sparkle', this.flamePos(), 8, { size: 0.06, spread: 0.12, vy: 0.5, life: 0.7 });
      pet.d.anim = 'surprised';
    }
    if (this.once('oh', T.light + 0.7)) this.ctx.say('¡Oooh!', 1.2);

    if (this.once('hat', T.hat)) this.putHat();

    if (this.once('decorate', T.deco)) { pet.d.anim = 'decorate'; this.ctx.say('¡A decorar!', 1.3); }
    this.decoOrder.forEach((idx, i) => {
      if (this.once('deco' + i, T.deco + i * T.decoGap)) this.launchDeco(idx, i);
    });
    this.updateFlying(dt);

    if (this.once('party', T.party)) {
      pet.d.anim = 'cheer';
      audio.play('fanfare');
      this.onChange('banner');
      this.ctx.say('¡Yupiii!', 1.5);
      for (let i = 0; i < 9; i++) this.spawnBalloon(i, i * 0.16);
    }
    if (t > T.party && t < T.blow) { // confeti
      this.confT = (this.confT || 0) - dt;
      if (this.confT < 0) {
        this.confT = 0.18;
        const p = this.stage.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.6, 1.3 + Math.random() * 0.3, (Math.random() - 0.5) * 1.2));
        fx.emit(Math.random() < 0.5 ? 'star' : 'sparkle', p, 3, { size: 0.07, spread: 0.3, vy: -0.4, vx: 0.6, g: 0.6, life: 1.4 });
      }
    }
    if (this.once('again', T.party + 1.6)) audio.play('fanfare');

    if (this.once('blow', T.blow)) { pet.d.anim = 'blow'; this.onChange('nobanner'); }
    if (this.once('out', T.out)) {
      this.flame.visible = false;
      audio.play('blow');
      fx.emit('puff', this.flamePos(), 6, { size: 0.06, spread: 0.05, vy: 0.45, vx: 0.15, life: 1.1 });
    }
    if (this.once('thanks', T.lights + 0.2)) { pet.d.anim = 'cheer'; this.ctx.say('¡Gracias!', 1.4); audio.play('happy'); }

    if (this.once('eat', T.eat)) { pet.d.anim = 'eat'; pet.t = 0; this.bites = 0; this.chomp = false; }
    if (pet.d.anim === 'eat' && this.cake.visible) this.updateEating();

    // luz de la vela, con parpadeo
    const lit = this.flame.visible;
    this.flameT = (this.flameT || 0) + dt;
    const flick = 0.9 + Math.sin(time * 23) * 0.05 + Math.sin(time * 37) * 0.04 + (Math.random() - 0.5) * 0.04;
    const target = lit ? CANDLE * Math.min(1, this.flameT / 0.25) * flick : 0;
    this.light.intensity += (target - this.light.intensity) * Math.min(1, dt * (lit ? 25 : 12));
    if (lit) {
      // un poco por encima y hacia la fruta: así ilumina su cara sin quemar el pastel
      this.light.position.copy(this.flamePos()).add(this.v.set(0, 0.2, 0)).addScaledVector(this.camDir, -0.2);
      const pop = Math.min(1, this.flameT / 0.25);
      this.flame.scale.set(back(pop) * (1 + Math.sin(time * 19) * 0.08), back(pop) * (1 + Math.sin(time * 27) * 0.12), back(pop));
      this.flame.rotation.z = Math.sin(time * 11) * 0.12;
    }

    if (this.once('end', T.end)) this.finish();
    if (t > T.done) {
      this.active = false;
      this.dark = 0;
      this.camBlend = 0;
      this.onChange('end');
    }
  }

  flamePos() { return this.candleTop.getWorldPosition(new THREE.Vector3()); }

  // ------------------------------------------------------------ escena
  /** Elige dónde será la fiesta y dónde irá la cámara de cine. */
  planStage() {
    // un lugar libre en medio del cuarto, con espacio para el pastel delante
    this.stage.copy(this.room.nearestFree(new THREE.Vector3(0.15, 0, 0.35), 0.55));
    this.cakePos = this.stage.clone().addScaledVector(this.camDir, 0.72);
    this.camLook.copy(this.stage).addScaledVector(this.camDir, 0.34).add(this.v.set(0, 0.47, 0));
    this.camPos.copy(this.camLook).addScaledVector(this.camDir, 3.3).add(this.v.set(0, 0.75, 0));
  }

  /** A oscuras: la fruta y el pastel se colocan. */
  setStage() {
    const room = this.room, pet = this.pet;
    pet.pos.set(this.stage.x, 0, this.stage.z);
    pet.y = 0;
    pet.enterParty(this.headingToCamera());
    pet.yaw = pet.heading;
    this.cake.position.copy(this.cakePos);
    this.cake.rotation.set(0, Math.random() * Math.PI, 0);
    this.cake.scale.setScalar(1);
    this.cake.visible = true;
    this.decos.forEach((d, i) => { d.visible = false; d.position.copy(this.decoHome[i]); d.scale.setScalar(1); });
    // si la pelota estorba, se va a otro lado
    const b = room.ball.position;
    const inTheWay = (v) => v.distanceTo(this.stage) < 1.3 || v.distanceTo(this.cakePos) < 1.0;
    if (inTheWay(b)) {
      for (let i = 0; i < 30; i++) {
        const f = room.randomFree(0.4).setY(0.13);
        if (!inTheWay(f)) { b.copy(f); room.ballVel.set(0, 0); room.ballVy = 0; room.ballY = 0.13; break; }
      }
    }
  }

  putHat() {
    if (!this.hat) {
      this.hat = this.hatTpl.clone(true);
      this.hatAnchor.add(this.hat);
    }
    this.hat.position.set(0.01, -0.01, 0);
    this.hat.rotation.set(-0.08, 0, -0.22);
    this.hatT = 0;
    this.hat.visible = true;
    this.ctx.audio.play('pop');
    this.ctx.fx.emit('puff', this.hatAnchor.getWorldPosition(new THREE.Vector3()).add(this.v.set(0, 0.1, 0)), 6,
      { size: 0.09, spread: 0.2, vy: 0.3, vx: 0.6, life: 0.6 });
    this.pet.express('tickle', 1);
  }

  updateHat(dt) {
    if (!this.hat?.visible) return;
    this.hatT += dt;
    this.hat.scale.setScalar(1.35 * back(Math.min(1, this.hatT / 0.35)));
    // se lo quita para dormir
    if (this.pet.asleep && !this.active) {
      this.hat.visible = false;
      this.ctx.fx.emit('puff', this.hatAnchor.getWorldPosition(new THREE.Vector3()), 5, { size: 0.08, spread: 0.2, vy: 0.3, life: 0.5 });
    }
  }

  // decoraciones: salen de las manitas de la fruta y caen en su lugar del pastel
  launchDeco(idx, i) {
    const d = this.decos[idx];
    const side = i % 2 ? -1 : 1;
    const from = this.pet.root.localToWorld(new THREE.Vector3(0.3 * side, 0.42, 0.22));
    const to = this.cake.localToWorld(this.decoHome[idx].clone());
    this.flying.push({ d, idx, from, to, t: 0, dur: 0.32 });
    d.visible = true;
    d.scale.setScalar(0.5);
    this.ctx.audio.play('hop');
  }

  updateFlying(dt) {
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i];
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      // posición en coordenadas del pastel
      this.v.lerpVectors(f.from, f.to, easeOut(k));
      this.v.y += Math.sin(Math.PI * k) * 0.22;
      f.d.position.copy(this.cake.worldToLocal(this.v));
      f.d.scale.setScalar(0.5 + k * 0.5);
      if (k >= 1) {
        f.d.position.copy(this.decoHome[f.idx]);
        f.d.popT = 0;
        this.flying.splice(i, 1);
        this.ctx.audio.play('pop');
        this.ctx.fx.emit('sparkle', f.to.clone().add(this.v.set(0, 0.04, 0)), 3, { size: 0.05, spread: 0.08, vy: 0.4, life: 0.5 });
        this.ctx.state.alegria = clamp(this.ctx.state.alegria + 1);
      }
    }
    // rebotito al caer
    for (const d of this.decos) {
      if (d.popT === undefined) continue;
      d.popT += dt;
      const k = Math.min(1, d.popT / 0.25);
      d.scale.set(1 + Math.sin(k * Math.PI) * 0.35, 1 - Math.sin(k * Math.PI) * 0.25, 1 + Math.sin(k * Math.PI) * 0.35);
      if (k >= 1) { d.scale.setScalar(1); d.popT = undefined; }
    }
  }

  updateEating() {
    const pet = this.pet;
    // se acerca un poquito al pastel para comer
    const near = this.stage.clone().addScaledVector(this.camDir, 0.24);
    pet.pos.lerp(near, 0.08);
    const c = Math.sin(pet.t * 8);
    if (c > 0.95 && !this.chomp) {
      this.chomp = true;
      this.bites++;
      const s = [1, 0.72, 0.45, 0][Math.min(3, this.bites)];
      this.cake.scale.setScalar(s);
      pet.poke = 0.22;
      this.ctx.audio.play('chomp');
      this.ctx.fx.emit('crumb', this.cakePos.clone().add(this.v.set(0, 0.25 * s + 0.05, 0)), 6,
        { size: 0.035, spread: 0.15, vy: 0.7, vx: 0.8, g: 4, life: 0.6 });
      if (this.bites >= 3) {
        this.cake.visible = false;
        this.ctx.fx.emit('sparkle', this.cakePos.clone().add(this.v.set(0, 0.1, 0)), 8, { size: 0.07, spread: 0.25, vy: 0.5, life: 0.8 });
        pet.d.anim = 'idle';
      }
    }
    if (c < 0) this.chomp = false;
  }

  finish() {
    const s = this.ctx.state, def = FOODS.cumple, pet = this.pet;
    this.cake.visible = false;
    s.comida = clamp(s.comida + def.comida);
    s.alegria = clamp(s.alegria + def.alegria);
    s.energia = clamp(s.energia + def.energia);
    pet.idle();
    pet.express('love', 2.2);
    this.ctx.fx.emit('heart', pet.headPosition(new THREE.Vector3()), 7, { size: 0.09, spread: 0.5, vy: 0.6 });
    this.ctx.say(def.line, 2.5);
    this.ctx.audio.play('happy');
  }

  // ------------------------------------------------------------ globos
  spawnBalloon(i, delay) {
    const b = this.balloonTpl.clone(true);
    const color = BALLOON_COLORS[i % BALLOON_COLORS.length];
    b.traverse((o) => {
      if (o.isMesh && /^Balloon(Body|Knot)/.test(o.name)) { o.material = o.material.clone(); o.material.color.setHex(color); }
    });
    // alrededor de la fruta, sobre todo a los lados y detrás (para no tapar)
    const side = new THREE.Vector3(this.camDir.z, 0, -this.camDir.x);
    const s = (i % 2 ? 1 : -1) * (0.45 + Math.random() * 0.75);
    const pos = this.stage.clone().addScaledVector(side, s).addScaledVector(this.camDir, -0.2 - Math.random() * 0.8 + (Math.abs(s) > 0.8 ? 0.5 : 0));
    pos.y = -0.25;
    b.position.copy(pos);
    b.scale.setScalar(0.01);
    this.scene.add(b);
    this.balloons.push({ obj: b, base: pos.clone(), t: -delay, speed: 0.42 + Math.random() * 0.22, ph: Math.random() * 6, size: 1.1 + Math.random() * 0.35 });
  }

  updateBalloons(dt, time) {
    for (let i = this.balloons.length - 1; i >= 0; i--) {
      const B = this.balloons[i];
      B.t += dt;
      if (B.t < 0) continue;
      const o = B.obj;
      o.scale.setScalar(B.size * back(Math.min(1, B.t / 0.4)));
      o.position.set(
        B.base.x + Math.sin(time * 1.3 + B.ph) * 0.08,
        B.base.y + 0.35 + B.t * B.speed,
        B.base.z + Math.cos(time * 1.1 + B.ph) * 0.05);
      o.rotation.set(Math.sin(time * 1.7 + B.ph) * 0.12, B.ph, Math.sin(time * 1.3 + B.ph) * 0.15);
      if (o.position.y > 4) {
        this.scene.remove(o);
        this.balloons.splice(i, 1);
      }
    }
  }

  // ------------------------------------------------------------ cámara
  applyCamera() {
    const k = this.camBlend;
    if (k <= 0) return;
    const cam = this.camera;
    cam.getWorldDirection(this.curLook).multiplyScalar(2).add(cam.position);
    cam.position.lerp(this.camPos, k);
    cam.lookAt(this.curLook.lerp(this.camLook, k));
  }
}
