import * as THREE from 'three';
import { addOutlines, toonify } from '../world/toon.js';

// Repertorio de comidas. La galleta nunca se acaba; las demás tienen
// existencias que se rellenan con un regalo diario (más adelante: tienda y monedas).
export const FOODS = {
  galleta: { name: 'Galleta', comida: 20, alegria: 3, limited: false, line: '¡Crujiente!' },
  pan: { name: 'Pan', comida: 32, alegria: 2, energia: 4, limited: true, line: '¡Qué llenador!' },
  pastelito: { name: 'Pastelito', comida: 15, alegria: 16, limited: true, favorite: true, line: '¡Mi favorito!' },
  caramelo: { name: 'Caramelo', comida: 5, alegria: 8, energia: 10, limited: true, line: '¡Dulcísimo!' },
  helado: { name: 'Helado', comida: 12, alegria: 12, limited: true, line: '¡Brrr, qué frío!' },
  // especial: no se come de inmediato, abre la cinemática de cumpleaños (pet/Party.js)
  cumple: { name: 'Cumple', comida: 30, alegria: 45, energia: 5, limited: false, special: true, line: '¡El mejor cumpleaños!' },
};
export const START_STOCK = { pan: 3, pastelito: 2, caramelo: 4, helado: 2 };
const MAX_STOCK = 9;

/** Regalo diario: +1 de cada comida limitada si es un día nuevo. Devuelve true si llegó. */
export function dailyGift(state) {
  const today = new Date().toDateString();
  state.comidas ??= { ...START_STOCK };
  if (state.ultimoRegalo === today) return false;
  const first = !state.ultimoRegalo;
  state.ultimoRegalo = today;
  if (first) return false;
  for (const id of Object.keys(START_STOCK)) state.comidas[id] = Math.min(MAX_STOCK, (state.comidas[id] ?? 0) + 1);
  return true;
}

/** Modelos 3D de las comidas (de foods.json), listos para clonar. */
export class FoodModels {
  constructor(gltfScene) {
    toonify(gltfScene, { shadows: false });
    this.templates = {};
    for (const id of Object.keys(FOODS)) {
      const t = gltfScene.getObjectByName('Food_' + id);
      const meshes = [];
      t.traverse((o) => { if (o.isMesh) meshes.push(o); });
      addOutlines(meshes, { width: 0.003 });
      t.position.set(0, 0, 0);
      this.templates[id] = t;
    }
  }

  clone(id) { return this.templates[id].clone(true); }

  /** Dibuja una miniatura de cada comida para la bandeja (imagen PNG en texto). */
  thumbnails(renderer, size = 128) {
    const rt = new THREE.WebGLRenderTarget(size, size);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0xffe2cf, 1.5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(1, 2, 2);
    scene.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 10);
    const px = new Uint8Array(size * size * 4);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const out = {};
    const prevTarget = renderer.getRenderTarget();
    for (const id of Object.keys(FOODS)) {
      const m = this.clone(id);
      scene.add(m);
      const box = new THREE.Box3().setFromObject(m);
      const c = box.getCenter(new THREE.Vector3());
      const r = box.getSize(new THREE.Vector3()).length();
      cam.position.copy(c).add(new THREE.Vector3(0.35, 0.75, 1).normalize().multiplyScalar(r * 1.75));
      cam.lookAt(c);
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
      const img = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) { // las filas vienen de abajo hacia arriba
        img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      }
      ctx.putImageData(img, 0, 0);
      out[id] = canvas.toDataURL();
      scene.remove(m);
    }
    renderer.setRenderTarget(prevTarget);
    rt.dispose();
    return out;
  }
}
