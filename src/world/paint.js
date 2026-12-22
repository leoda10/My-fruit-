import * as THREE from 'three';

// Look de portátil 3D de los 2010: texturas pintadas de baja resolución
// (generadas aquí, sin archivos) y sombreado "horneado": esquinas, la base de
// las paredes y el suelo bajo los muebles se oscurecen suavemente, y la fresa
// y la pelota proyectan una sombra redonda pintada.

// ---------------------------------------------------------------- azar fijo
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const R = (a, b) => a + (b - a) * rnd();

function hill(x, s, cx, cy, r, color) {
  x.fillStyle = color;
  x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.18)';
  x.beginPath(); x.arc(cx - r * 0.3, cy - r * 0.55, r * 0.35, 0, 7); x.fill();
}

function makeTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, size, size);
  draw(x, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Manchas suaves de pincel, para que nada se vea plano. */
function brush(x, s, n, alpha, dark = true, rMin = 2, rMax = 8) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = dark ? `rgba(60,30,20,${R(0, alpha)})` : `rgba(255,255,255,${R(0, alpha)})`;
    const px = R(0, s), py = R(0, s), r = R(rMin, rMax);
    for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { // repetible sin cortes
      x.beginPath(); x.ellipse(px + dx, py + dy, r, r * R(0.5, 1), R(0, 3), 0, 7); x.fill();
    }
  }
}

export const TEX = {
  wood: () => makeTexture(128, (x, s) => {
    for (let i = 0; i < 26; i++) {
      const x0 = R(4, s - 4), amp = R(1, 4), f = R(0.02, 0.06), ph = R(0, 6);
      x.strokeStyle = `rgba(110,55,20,${R(0.08, 0.22)})`;
      x.lineWidth = R(0.8, 2.5);
      x.beginPath();
      for (let y = 0; y <= s; y += 4) x.lineTo(x0 + Math.sin(y * f + ph) * amp, y);
      x.stroke();
    }
    const kx = R(20, s - 20), ky = R(20, s - 20);
    for (let r = 3; r < 12; r += 3) {
      x.strokeStyle = 'rgba(100,50,20,.25)'; x.lineWidth = 1.2;
      x.beginPath(); x.ellipse(kx, ky, r * 0.6, r * 1.4, 0, 0, 7); x.stroke();
    }
    brush(x, s, 40, 0.06, true, 3, 10);
    brush(x, s, 20, 0.12, false, 2, 8);
    x.fillStyle = 'rgba(90,40,15,.45)'; // juntas entre tablones
    x.fillRect(0, 0, 2, s); x.fillRect(s - 1, 0, 1, s);
    x.fillRect(0, s * 0.62, s, 2);
  }),
  wallpaper: () => makeTexture(128, (x, s) => {
    for (let i = 0; i < 4; i++) {
      x.fillStyle = 'rgba(255,170,90,.16)';
      x.fillRect(i * 32 + 9, 0, 14, s);
    }
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const cx = i * 32 + 16, cy = j * 32 + (i % 2 ? 0 : 16);
        x.fillStyle = 'rgba(255,120,150,.45)';
        for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; x.beginPath(); x.arc(cx + Math.cos(a) * 3.5, cy + Math.sin(a) * 3.5, 3, 0, 7); x.fill(); }
        x.fillStyle = 'rgba(255,200,60,.8)'; x.beginPath(); x.arc(cx, cy, 1.8, 0, 7); x.fill();
      }
    }
    brush(x, s, 60, 0.05, true, 2, 9);
  }),
  wainscot: () => makeTexture(64, (x, s) => {
    for (let i = 0; i < 2; i++) {
      x.fillStyle = 'rgba(120,30,50,.28)'; x.fillRect(i * 32 + 30, 0, 2, s);
      x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(i * 32 + 32, 0, 1, s);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(i * 32 + 6, 0, 10, s);
    }
    brush(x, s, 30, 0.06, true, 2, 6);
  }),
  fabric: () => makeTexture(64, (x, s) => {
    for (let i = 0; i < s; i += 4) {
      x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(0, i, s, 1);
      x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(i, 0, 1, s);
    }
    brush(x, s, 25, 0.06, true, 2, 6);
  }),
  knit: () => makeTexture(64, (x, s) => {
    x.strokeStyle = 'rgba(120,20,60,.18)'; x.lineWidth = 1.5;
    for (let y = 0; y < s; y += 8) {
      for (let i = 0; i < s; i += 8) {
        x.beginPath(); x.moveTo(i + 1, y + 1); x.lineTo(i + 4, y + 7); x.lineTo(i + 7, y + 1); x.stroke();
      }
    }
    brush(x, s, 20, 0.08, false, 2, 5);
  }),
  porcelain: () => makeTexture(64, (x, s) => {
    brush(x, s, 30, 0.05, true, 3, 10);
    for (let i = 0; i < 25; i++) { x.fillStyle = `rgba(120,170,220,${R(0.1, 0.3)})`; x.fillRect(R(0, s), R(0, s), 1, 1); }
  }),
  leaf: () => makeTexture(64, (x, s) => {
    brush(x, s, 30, 0.2, true, 3, 9);
    brush(x, s, 25, 0.25, false, 2, 6);
  }),
  terracotta: () => makeTexture(64, (x, s) => {
    brush(x, s, 50, 0.12, true, 2, 7);
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 10, s, 4);
    x.fillStyle = 'rgba(90,30,10,.2)'; x.fillRect(0, 14, s, 2);
  }),
  paint: () => makeTexture(64, (x, s) => {
    brush(x, s, 40, 0.05, true, 3, 12);
    brush(x, s, 25, 0.12, false, 2, 8);
  }),
  water: () => makeTexture(64, (x, s) => {
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) {
      const y0 = R(0, s), x0 = R(0, s);
      x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + 5, y0 - 3, x0 + 10, y0); x.stroke();
    }
  }),
  crumbs: () => makeTexture(64, (x, s) => {
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(150,80,20,${R(0.1, 0.4)})`; x.beginPath(); x.arc(R(0, s), R(0, s), R(1, 3), 0, 7); x.fill(); }
  }),
  // paisaje de la ventana: cielo, nubes y una colina (cubre el vidrio entero)
  sky: () => makeTexture(256, (x, s) => {
    const g = x.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#5cb8ff'); g.addColorStop(1, '#d4f1ff');
    x.fillStyle = g; x.fillRect(0, 0, s, s);
    for (const [cx, cy] of [[60, 50], [190, 80], [120, 115]]) {
      for (let i = 0; i < 6; i++) {
        x.fillStyle = 'rgba(255,255,255,.92)';
        x.beginPath(); x.arc(cx + R(-24, 24), cy + R(-5, 5), R(9, 16), 0, 7); x.fill();
      }
    }
    hill(x, s, 150, 250, 150, '#74d05a');
    hill(x, s, 40, 270, 110, '#5fbf4c');
  }),
  // el cuadro: un paisajito con sol (cubre el lienzo entero)
  painting: () => makeTexture(128, (x, s) => {
    x.fillStyle = '#bde7ff'; x.fillRect(0, 0, s, s);
    x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(92, 34, 14, 0, 7); x.fill();
    hill(x, s, 40, 140, 70, '#74d05a');
    hill(x, s, 110, 150, 60, '#5fbf4c');
    brush(x, s, 30, 0.08, false, 2, 6);
  }),
};

// material del modelo → [textura, repeticiones por metro (u, v)]
const LOOK = {
  WoodA: ['wood', 2, 1], WoodB: ['wood', 2, 1], Base: ['wood', 1.5, 1.5], ShelfMat: ['wood', 2, 2],
  DoorMat: ['wood', 1.5, 1], Basket: ['wood', 3, 3], Wall: ['wallpaper', 1.6, 1.6], Wainscot: ['wainscot', 2, 2],
  Rug: ['knit', 7, 7], Rug2: ['knit', 7, 7], Cushion: ['fabric', 6, 6], Pillow: ['fabric', 8, 8], Curtain: ['fabric', 5, 5],
  LampShade: ['fabric', 6, 6], TubMat: ['porcelain', 3, 3], Water: ['water', 3, 3], PlantMat: ['leaf', 5, 5],
  Hill: ['leaf', 3, 3], Pot: ['terracotta', 4, 4], Food: ['crumbs', 8, 8], Glass: ['sky', 'fit'], Picture: ['painting', 'fit'],
  Book1: ['fabric', 8, 8], Book2: ['fabric', 8, 8], Book3: ['fabric', 8, 8],
};

// ---------------------------------------------------------------- UV de caja
/** Proyecta la textura según hacia dónde mira cada cara: misma densidad en todo el cuarto. */
/** Estira la textura una sola vez sobre la cara frontal (para cuadros y ventanas). */
function fitUV(mesh) {
  const g = mesh.geometry;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - min.x) / (max.x - min.x || 1);
    uv[i * 2 + 1] = (pos.getY(i) - min.y) / (max.y - min.y || 1);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function boxUV(mesh, su, sv, local) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal;
  const m = local ? new THREE.Matrix4() : mesh.matrixWorld;
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const uv = new Float32Array(pos.count * 2);
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(m);
    n.fromBufferAttribute(nor, i).applyMatrix3(nm);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    let u, w;
    if (ay >= ax && ay >= az) { u = v.x; w = v.z; } else if (ax >= az) { u = v.z; w = v.y; } else { u = v.x; w = v.y; }
    uv[i * 2] = u * su;
    uv[i * 2 + 1] = w * sv;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

// ---------------------------------------------------------------- sombreado horneado
const MAX_BOXES = 12;
const MAX_BLOBS = 5; // fresa, pelota y 3 cubos
export const shading = {
  uBoxes: { value: Array.from({ length: MAX_BOXES }, () => new THREE.Vector4()) },
  uBoxCount: { value: 0 },
  uBlobs: { value: Array.from({ length: MAX_BLOBS }, () => new THREE.Vector4(0, 0, 0, 0)) },
};

const AO_GLSL = /* glsl */`
uniform vec4 uBoxes[${MAX_BOXES}];
uniform int uBoxCount;
uniform vec4 uBlobs[${MAX_BLOBS}];
varying vec3 vWPos;
varying vec3 vWNor;
float roomShade(vec3 p, vec3 n) {
  float a = 1.0;
  float up = step(0.5, n.y);
  float side = 1.0 - step(0.5, abs(n.y));
  // base de paredes y muebles: se oscurece cerca del suelo
  a *= 1.0 - 0.32 * exp(-max(p.y, 0.0) / 0.12) * side;
  // esquinas entre paredes y suelo
  a *= 1.0 - 0.3 * exp(-max(p.z + 2.0, 0.0) / 0.35) * (1.0 - step(0.5, abs(n.z)));
  a *= 1.0 - 0.3 * exp(-max(p.x + 2.5, 0.0) / 0.35) * (1.0 - step(0.5, abs(n.x)));
  // un poco más de luz arriba
  a *= mix(0.9, 1.04, smoothstep(0.0, 2.4, p.y)) * side + (1.0 - side);
  // suelo bajo y junto a los muebles
  if (up > 0.5 && p.y < 0.06) {
    for (int i = 0; i < ${MAX_BOXES}; i++) {
      if (i >= uBoxCount) break;
      vec4 b = uBoxes[i];
      vec2 d = max(vec2(b.x - p.x, b.y - p.z), vec2(p.x - b.z, p.z - b.w));
      float dist = length(max(d, 0.0));
      a *= 1.0 - 0.4 * exp(-dist / 0.1);
    }
  }
  // sombras redondas de la fresa, la pelota y los cubos
  for (int i = 0; i < ${MAX_BLOBS}; i++) {
    vec4 s = uBlobs[i];
    if (s.w <= 0.0 || up < 0.5 || p.y > s.y + 0.04) continue;
    float h = max(s.y - p.y, 0.0);
    float d = length(p.xz - s.xz) / (s.w * (1.0 + h * 0.6));
    a *= 1.0 - 0.42 * exp(-h * 1.8) * (1.0 - smoothstep(0.55, 1.0, d));
  }
  return a;
}
`;

function shadedMaterial(color, map) {
  const m = new THREE.MeshLambertMaterial({ color, map });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shading);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNor;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vWNor = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + AO_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= roomShade(vWPos, normalize(vWNor));');
  };
  return m;
}

/** Aplica texturas pintadas y sombreado horneado a la casa. */
export function paintRoom(root, solids, { extra = [] } = {}) {
  root.updateMatrixWorld(true);
  const textures = {};
  const tex = (name) => (textures[name] ??= TEX[name]());
  const cache = new Map();
  const dynamic = new Set();
  extra.forEach((e) => e.traverse((o) => dynamic.add(o)));
  const visit = (o) => {
    if (!o.isMesh || o.userData.outline) return;
    const src = o.material;
    const look = LOOK[src.name] || ['paint', 3, 3];
    if (look[1] === 'fit') fitUV(o);
    else boxUV(o, look[1], look[2], dynamic.has(o) || o.name === 'BowlFood');
    if (!cache.has(src)) {
      const color = src.name === 'Glass' ? new THREE.Color(1, 1, 1) : src.color.clone();
      const m = shadedMaterial(color, tex(look[0]));
      m.name = src.name;
      cache.set(src, m);
    }
    o.material = cache.get(src);
    o.castShadow = o.receiveShadow = false;
  };
  root.traverse(visit);
  dynamic.forEach(visit);
  const boxes = solids.slice(0, MAX_BOXES);
  boxes.forEach((s, i) => shading.uBoxes.value[i].set(s.minX, s.minZ, s.maxX, s.maxZ));
  shading.uBoxCount.value = boxes.length;
}

/** Sombra redonda: posición de los pies (x, y, z) y radio. */
export function setBlob(i, x, y, z, r) { shading.uBlobs.value[i].set(x, y, z, r); }
