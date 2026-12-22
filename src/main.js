import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { audio } from './core/audio.js';
import { Input } from './core/Input.js';
import { loadModel } from './core/loadModel.js';
import { loadState, saveState, tick } from './core/state.js';
import { Brain } from './pet/Brain.js';
import { Closeup } from './pet/Closeup.js';
import { Face } from './pet/Face.js';
import { MagicHand } from './pet/MagicHand.js';
import { dailyGift, FoodModels, FOODS } from './pet/foods.js';
import { Party } from './pet/Party.js';
import { Pet } from './pet/Pet.js';
import { Frutiderrumbe } from './games/frutiderrumbe/Frutiderrumbe.js';
import { gameIcon } from './games/frutiderrumbe/fruits.js';
import { Hud } from './ui/Hud.js';
import { paintRoom, setBlob } from './world/paint.js';
import { Particles } from './world/Particles.js';
import { Blocks } from './world/Blocks.js';
import { Room } from './world/Room.js';
import { addOutlines, toonify } from './world/toon.js';

const canvas = document.getElementById('game');
const state = loadState();
const hud = new Hud(state);

// ---------------------------------------------------------------- motor 3D
let renderer = null;
function createRenderer() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  } catch (err) {
    const e = new Error('Este navegador no pudo activar el 3D (WebGL).');
    e.webgl = true;
    throw e;
  }
  new ResizeObserver(resize).observe(canvas);
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

// luz suave: las sombras de verdad están pintadas en el cuarto (world/paint.js)
const DAY = { hemi: 1.2, sun: 1.5 }, NIGHT = { hemi: 0.45, sun: 0.25 };
const hemi = new THREE.HemisphereLight(0xffffff, 0xffe2cf, DAY.hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, DAY.sun);
sun.position.set(2.5, 5, 3.5);
scene.add(hemi, sun);

// ---------------------------------------------------------------- modo retro
// Se dibuja a ~400 líneas y se agranda con píxeles nítidos, como una portátil.
const RETRO_LINES = 400;
const SETTINGS_KEY = 'mi-frutita-ajustes';
let retro = true;
let mini = null; // el minijuego
try { retro = JSON.parse(localStorage.getItem(SETTINGS_KEY))?.retro ?? true; } catch { /* sin ajustes */ }

// ---------------------------------------------------------------- cámara
const CENTER = new THREE.Vector3(0.05, 0.75, 0);
const CAM_DIR = new THREE.Vector3(0.5, 0.62, 1).normalize();
let camDist = 10;
const look = CENTER.clone();

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h || !renderer) return;
  renderer.setPixelRatio(retro ? Math.min(window.devicePixelRatio, RETRO_LINES / h) : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  canvas.classList.toggle('retro', retro);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 1 ? 40 : 30;
  camera.updateProjectionMatrix();
  // alejar la cámara lo justo para que el cuarto entero quepa
  const vf = THREE.MathUtils.degToRad(camera.fov / 2);
  const hf = Math.atan(Math.tan(vf) * camera.aspect);
  mini?.layout(w, h);
  camDist = (3.3 / Math.sin(Math.min(vf, hf))) * 0.74;
}
// ---------------------------------------------------------------- carga
async function main() {
  const loader = new GLTFLoader();
  const base = import.meta.env.BASE_URL;
  let done = 0;
  const load = (name) => loadModel(loader, base + 'models/' + name).then((m) => { hud.progress(++done / 6); return m; });
  const [roomGltf, petGltf, handGltf, foodsGltf, partyGltf, fruGltf] = await Promise.all(
    ['room', 'strawberry', 'hand', 'foods', 'party', 'frutiderrumbe'].map((n) => load(n + '.json')));
  createRenderer();

  toonify(petGltf.scene, { shadows: false });
  const room = new Room(roomGltf.scene, scene);
  paintRoom(roomGltf.scene, room.solids, {
    extra: [room.ball, ...['Block0', 'Block1', 'Block2'].map((n) => roomGltf.scene.getObjectByName(n))],
  });
  scene.add(petGltf.scene);
  const petRoot = petGltf.scene.getObjectByName('Pet');
  const outlined = [];
  petRoot.traverse((o) => { if (o.isMesh && /^(Body|Leaf|Stem|FootMesh|ArmMesh)/.test(o.name)) outlined.push(o); });
  addOutlines(outlined);
  const face = new Face(petRoot.getObjectByName('Face'));

  const fx = new Particles(scene);
  const say = (t, s) => hud.say(t, s);
  const ctx = { room, fx, audio, state, say };
  const pet = new Pet(petRoot, face, ctx);
  scene.add(handGltf.scene);
  const hand = new MagicHand(handGltf.scene.getObjectByName('MagicHand'), fx);
  const crownPos = new THREE.Vector3();
  const normalCam = new THREE.Vector3();
  const brain = new Brain(pet, ctx);
  const blocks = new Blocks({ room, scene, pet, ctx, camDir: CAM_DIR });
  const gift = dailyGift(state);
  const foods = new FoodModels(foodsGltf.scene);
  const closeup = new Closeup({
    camera, scene, pet, foods, ctx,
    onChange: (on) => { hud.showCloseup(on); hud.updateTray(); },
  });
  const party = new Party({
    gltfScene: partyGltf.scene, scene, camera, pet, room, ctx, camDir: CAM_DIR,
    onChange: (phase) => {
      if (phase === 'start') { hud.showCinematic(true); input.enabled = false; }
      if (phase === 'banner') hud.showBanner(true);
      if (phase === 'nobanner') hud.showBanner(false);
      if (phase === 'end') { hud.showCinematic(false); hud.showBanner(false); input.enabled = true; }
    },
  });
  hud.buildTray(foods.thumbnails(renderer), (id) => {
    if (FOODS[id].special) { // el pastel de cumpleaños abre su cinemática
      if (closeup.eating) return;
      closeup.leave();
      party.start();
      return;
    }
    if (closeup.feed(id)) hud.updateTray();
  });

  mini = new Frutiderrumbe({
    gltfScene: fruGltf.scene, petRoot, footY: pet.footY, audio, state,
    onExit: () => hud.wipe(() => { inMini = false; hud.showMini(false); input.enabled = true; persist(); clock.getDelta(); say('¡Otra vez, otra vez!', 2); }),
  });
  let inMini = false;
  const playMini = () => hud.wipe(() => { inMini = true; hud.showMini(true); mini.open(); });

  room.setBowl(state.bowlFull);
  if (state.durmiendo) {
    pet.pos.copy(room.spots.bedCenter).setY(0);
    pet.y = room.spots.bedCenter.y;
    pet.startSleep();
  }

  if (import.meta.env.DEV) window.__game = { pet, room, state, camera, scene, renderer, party, closeup, blocks, mini, hud };

  // ------------------------------------------------------------ toques
  const holdPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.92);
  const BALL_HOLD_Y = 0.75;
  const ballPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BALL_HOLD_Y);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let heldBall = false;
  const ballTop = new THREE.Vector3();
  // la mano sujeta la corona de la fresa o la parte de arriba de la pelota
  const handTarget = () => heldBall
    ? ballTop.copy(room.ball.position).add(new THREE.Vector3(0, 0.19, 0))
    : pet.crown.getWorldPosition(crownPos);
  const hit = new THREE.Vector3();
  const input = new Input(canvas, camera, {
    pickables: () => [petRoot, ...room.pickables, ...blocks.pickables],
    closeup: () => closeup.active,
    onStroke: (px) => closeup.stroke(px),
    onGrab: (tag) => {
      if (closeup.active) return false;
      if (tag === 'ball') {
        room.holdBall();
        heldBall = true;
        hand.grab(handTarget());
        audio.play('magic');
        if (state.energia > 15) pet.watchBall();
        return true;
      }
      if (!pet.grab()) return false;
      hand.grab(pet.crown.getWorldPosition(crownPos));
      return true;
    },
    onDrag: (ray, tag) => {
      if (tag === 'ball') {
        if (ray.ray.intersectPlane(ballPlane, hit)) room.dragBall(hit.x, BALL_HOLD_Y, hit.z, clock.elapsedTime);
      } else if (ray.ray.intersectPlane(holdPlane, hit)) pet.dragTo(hit.x, hit.z);
    },
    onRelease: (tag) => {
      hand.release();
      if (tag !== 'ball') { pet.release(); return; }
      heldBall = false;
      const speed = room.throwBall(clock.elapsedTime);
      audio.play(speed > 1.5 ? 'kick' : 'unmagic');
      if (speed > 1.5) {
        const b = room.ball.position;
        fx.emit('star', b.clone(), 5, { size: 0.09, spread: 0.15, vy: 0.6, vx: 1, g: 2 });
      }
      // la fresa sale corriendo detrás (si tiene energía y no está ocupada en otra cosa)
      if (!pet.asleep && state.energia > 15 && (pet.mode === 'watch' || !pet.busy)) {
        pet.chaseBall(speed > 1.5 ? 3 : 2);
        if (speed > 4) say(pick(['¡Voy!', '¡La atrapo!', '¡Wiii!']), 1.2);
      } else if (pet.mode === 'watch') pet.idle();
    },
    onTap: (tag, point) => {
      if (closeup.active) { if (tag === 'pet') closeup.boop(); return; }
      switch (tag) {
        case 'pet':
          if (pet.asleep || !closeup.enter(normalCam)) pet.tickle();
          break;
        case 'bowl':
          if (!room.bowlFull) {
            room.setBowl(true);
            audio.play('serve');
            fx.emit('star', room.spots.bowlCenter.clone().setY(0.3), 5, { size: 0.1, spread: 0.3, vy: 0.8 });
            say('¡Comida servida!');
          }
          if (pet.asleep) break;
          if (!pet.busy && state.comida < 90) pet.goEat();
          else if (state.comida >= 90) say('¡Ahora no tengo hambre!');
          break;
        case 'tub':
          if (pet.asleep) { say('Zzz…'); break; }
          if (pet.busy) break;
          if (state.limpio > 95) say('¡Ya estoy limpia!'); else pet.goBath();
          break;
        case 'bed':
          if (pet.busy) break;
          if (state.energia < 85) pet.goSleep(); else say('Todavía no tengo sueño');
          break;
        case 'ball': {
          const b = room.ball.position;
          room.kickBall(b.x - pet.pos.x + (Math.random() - 0.5), b.z - pet.pos.z + (Math.random() - 0.5), 2.5);
          audio.play('kick');
          if (!pet.busy && state.energia > 15) pet.chaseBall(2);
          break;
        }
        case 'blocks':
          blocks.tap();
          break;
        case 'floor':
          if (pet.busy) break;
          {
            const t = room.nearestFree(point);
            fx.emit('puff', t.clone().setY(0.05), 4, { size: 0.08, spread: 0.1, vy: 0.2, vx: 0.5, life: 0.5 });
            pet.walkTo(t, () => pet.idle(), 0.9);
          }
          break;
      }
    },
  });
  input.enabled = false;

  // ------------------------------------------------------------ botones
  const soundBtn = document.getElementById('b-sound');
  soundBtn.addEventListener('click', () => {
    const on = audio.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.querySelector('span').textContent = on ? 'Sonido' : 'Sin sonido';
    audio.play('ui');
  });
  const retroBtn = document.getElementById('b-retro');
  const showRetro = () => retroBtn.setAttribute('aria-pressed', String(retro));
  showRetro();
  retroBtn.addEventListener('click', () => {
    retro = !retro;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ retro })); } catch { /* sin almacenamiento */ }
    showRetro();
    resize();
    audio.play('ui');
  });
  document.getElementById('b-back').addEventListener('click', () => closeup.leave());
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeup.leave(); });
  document.getElementById('b-help').addEventListener('click', () => { audio.play('ui'); hud.openPanel('help'); });
  document.getElementById('b-games').addEventListener('click', () => { audio.play('ui'); 
    if (party.active) return;
    if (pet.asleep) { say('Zzz… (está dormida)'); return; }
    hud.openGames([{
      id: 'frutiderrumbe', name: 'Frutiderrumbe', text: 'Acomoda las cajitas de fruta y haz jugo antes de que todo se derrumbe.',
      icon: gameIcon(), record: state.recordDerrumbe,
    }], () => { input.enabled = false; playMini(); });
  });

  const startBtn = document.getElementById('b-start');
  startBtn.disabled = false;
  startBtn.addEventListener('click', () => {
    audio.unlock();
    audio.play('happy');
    document.getElementById('title').classList.add('hidden');
    input.enabled = true;
    if (gift) say('¡Llegó comida nueva!', 3);
    else if (state.awayMinutes > 30) say('¡Te extrañé!', 3);
    else say(`¡Hola! Soy ${state.nombre}`, 2.5);
  });

  // ------------------------------------------------------------ guardado
  const persist = () => { state.durmiendo = pet.asleep; state.bowlFull = room.bowlFull; saveState(state); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) persist();
    else {
      const min = Math.min((Date.now() - state.last) / 60000, 480);
      if (min > 0.1) tick(state, min, pet.asleep);
      clock.getDelta();
    }
  });
  window.addEventListener('pagehide', persist);

  // ------------------------------------------------------------ bucle
  const clock = new THREE.Clock();
  let time = 0, uiT = 0, saveT = 0, night = pet.asleep ? 1 : 0;
  const app = document.getElementById('app');
  resize();

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    time += dt;
    tick(state, dt / 60, pet.asleep);
    if (inMini) { // la casa espera mientras se juega
      mini.update(dt, time);
      mini.render(renderer);
      saveT += dt;
      if (saveT > 5) { saveT = 0; persist(); }
      return;
    }
    brain.update(dt);
    pet.update(dt, time);
    hand.update(dt, time, handTarget());
    party.update(dt, time);
    blocks.update(dt);
    if (room.bounced) { if (room.bounced > 1.5) audio.play('land'); room.bounced = 0; }
    room.update(dt);
    fx.update(dt);

    // de noche mientras duerme
    night += ((pet.asleep ? 1 : 0) - night) * Math.min(1, dt * 1.5);
    // en la fiesta se apagan las luces (solo queda la vela)
    const dark = party.dark;
    hemi.intensity = THREE.MathUtils.lerp(DAY.hemi, NIGHT.hemi, night) * (1 - 0.8 * dark);
    sun.intensity = THREE.MathUtils.lerp(DAY.sun, NIGHT.sun, night) * (1 - 0.95 * dark);
    setBlob(0, pet.pos.x, pet.y, pet.pos.z, 0.36);
    setBlob(1, room.ball.position.x, room.ballY - 0.13, room.ball.position.z, 0.17);
    for (let i = 0; i < 3; i++) setBlob(2 + i, ...blocks.blob(i));
    room.setNight(Math.max(night, dark));
    app.style.setProperty('--night', Math.max(night, dark).toFixed(3));

    // la cámara sigue un poquito a la fresa
    look.lerp(new THREE.Vector3(CENTER.x + pet.pos.x * 0.18, CENTER.y, CENTER.z + pet.pos.z * 0.12), Math.min(1, dt * 2));
    normalCam.copy(look).addScaledVector(CAM_DIR, camDist);
    closeup.update(dt);
    closeup.applyCamera(normalCam, look);
    party.applyCamera();

    renderer.render(scene, camera);
    hud.updateBubble(pet, camera, canvas);
    uiT += dt;
    if (uiT > 0.25) { uiT = 0; hud.updateStats(); }
    saveT += dt;
    if (saveT > 5) { saveT = 0; persist(); }
  });
}

main().catch((err) => {
  console.error(err);
  document.getElementById('loadtxt').textContent = err.webgl
    ? 'Este navegador no pudo activar los gráficos 3D. Prueba en Safari o Chrome, o abre el enlace en otra pestaña.'
    : 'No se pudo cargar el juego. Recarga la página.';
});
