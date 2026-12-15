import * as THREE from 'three';

// Sombreado tipo caricatura (3 tonos) y contorno oscuro, el look de portátil 3D.
const gradient = new THREE.DataTexture(new Uint8Array([105, 165, 220, 255]), 4, 1, THREE.RedFormat);
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
gradient.needsUpdate = true;

export function toonMaterial(color, extra = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra });
}

/** Reemplaza los materiales del modelo de Blender por materiales toon con el mismo color. */
export function toonify(root, { shadows = true, unlit = [] } = {}) {
  const cache = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.userData.outline) return;
    const src = o.material;
    if (!cache.has(src)) {
      const m = unlit.includes(src.name)
        ? new THREE.MeshBasicMaterial({ color: src.color })
        : toonMaterial(src.color.clone());
      m.name = src.name;
      cache.set(src, m);
    }
    o.material = cache.get(src);
    o.castShadow = shadows;
    o.receiveShadow = true;
  });
}

const outlineMat = (color, width) => new THREE.ShaderMaterial({
  uniforms: { color: { value: new THREE.Color(color) }, width: { value: width } },
  vertexShader: `
    uniform float width;
    void main() {
      vec3 p = position + normal * width;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 color;
    void main() { gl_FragColor = vec4(color, 1.0); }`,
  side: THREE.BackSide,
});

/** Añade un contorno (malla invertida e inflada) a las mallas indicadas. */
export function addOutlines(meshes, { color = 0x3a1420, width = 0.006 } = {}) {
  const mat = outlineMat(color, width);
  for (const m of meshes) {
    const o = new THREE.Mesh(m.geometry, mat);
    o.raycast = () => {};
    o.castShadow = false;
    o.userData.outline = true;
    m.add(o);
  }
}
