// Motor 3D mínimo (WebGL 1) para la biblioteca y el teatrillo. Cuadriláteros con textura, dos luces (una vela y la luna),
// relieve sacado del propio dibujo, brillo en los dorados, sombras tramadas y color de 5 bits, como en la consola.
// Coordenadas: x a la derecha, y hacia ABAJO (como los píxeles) y z hacia quien mira.
import { canvas } from './pixel.js';

const VS = `attribute vec3 p; attribute vec3 n; attribute vec2 u; attribute float s; uniform mat4 M; varying vec3 vp; varying vec3 vn; varying vec2 vu; varying float vs;
void main() { gl_Position = M * vec4(p, 1.0); vp = p; vn = n; vu = u; vs = s; }`;
const FS = `precision highp float; varying vec3 vp; varying vec3 vn; varying vec2 vu; varying float vs;
uniform sampler2D t; uniform vec2 tx; uniform float dim, mood, mode, bump, fogz; uniform vec3 eye, amb, l1, c1, l2, c2;
float bayer(vec2 a) { vec2 b = floor(mod(a, 2.0)), c = floor(mod(a / 2.0, 2.0)); return (4.0 * mod(b.x * 2.0 + b.y * 3.0, 4.0) + mod(c.x * 2.0 + c.y * 3.0, 4.0)) / 16.0; }
float lum(vec3 c) { return dot(c, vec3(0.3, 0.55, 0.15)); }
void main() {
  vec4 c = texture2D(t, vu); float b = bayer(gl_FragCoord.xy);
  if (mode > 0.5 && mode < 1.5) { if (c.a < 0.5 || b + 0.03 > vs) discard; gl_FragColor = vec4(0.05, 0.04, 0.10, 1.0); return; }
  if (mode > 1.5) { if (c.a < 0.5) discard; gl_FragColor = vec4(floor(c.rgb * vs * 31.0 + b) / 31.0, 1.0); return; }
  if (c.a < 0.5) discard;
  vec3 n = normalize(vn), T = abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), n)), B = cross(n, T);
  if (bump > 0.0) { float h = lum(c.rgb); vec4 a = texture2D(t, vu + vec2(tx.x, 0.0)), d = texture2D(t, vu + vec2(0.0, tx.y)); n = normalize(n + T * (h - lum(a.rgb)) * bump * a.a + B * (h - lum(d.rgb)) * bump * d.a); }
  vec3 d1 = l1 - vp; float r1 = length(d1); d1 /= r1; vec3 v = normalize(eye - vp);
  float k1 = max(dot(n, d1), 0.0) / (1.0 + r1 * r1 / 26000.0), k2 = max(dot(n, l2), 0.0);
  vec3 L = amb + c1 * k1 + c2 * k2, o = c.rgb * L * vs;
  float gold = smoothstep(0.22, 0.5, c.r - c.b) * smoothstep(0.55, 0.8, c.r) * smoothstep(0.35, 0.6, c.g);
  o += gold * c1 * pow(max(dot(n, normalize(v + d1)), 0.0), 26.0) * 0.9 * vs;
  if (fogz > 0.0) o *= clamp(1.0 + min(vp.z, 0.0) / fogz, 0.24, 1.0);
  float g = lum(o); vec3 dark = mix(o, g * vec3(0.66, 0.66, 1.16), 0.58) * 0.7, warm = o * vec3(1.12, 1.05, 0.93) + 0.015;
  o = mood < 0.0 ? mix(o, dark, -mood) : mix(o, warm, mood);
  gl_FragColor = vec4(floor(clamp(o * dim, 0.0, 1.0) * 31.0 + b) / 31.0, 1.0);
}`;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class Lienzo {
  /** w × h: tamaño de las hojas donde se reparten los dibujos. */
  constructor(w = 2048, h = 1024) {
    this.w = w; this.h = h; this.v = []; this.c = document.createElement('canvas'); this.c.width = this.c.height = 1; const gl = this.gl = this.c.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false }); this.U = { amb: [0.5, 0.5, 0.55], l1: [0, -80, 120], c1: [0.7, 0.55, 0.4], l2: [-0.4, -0.6, 0.7], c2: [0.3, 0.34, 0.5], eye: [0, 0, 300], dim: 1, mood: 0, bump: 0, fogz: 0 };
    this.sheets = new Map(); if (!gl) return; this.boot();
    this.c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.c.addEventListener('webglcontextrestored', () => { this.lost = false; this.boot(); for (const s of this.sheets.values()) this.up(s); });
  }
  get ok() { return !!this.gl && !this.lost; }
  boot() {
    const gl = this.gl, Q = this.P = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(Q, o); } gl.linkProgram(Q); gl.useProgram(Q);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); [['p', 3, 0], ['n', 3, 12], ['u', 2, 24], ['s', 1, 32]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(Q, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 36, o); });
    this.loc = {}; for (const k of ['M', 'tx', 'dim', 'mood', 'mode', 'bump', 'fogz', 'eye', 'amb', 'l1', 'c1', 'l2', 'c2']) this.loc[k] = gl.getUniformLocation(Q, k); gl.enable(gl.DEPTH_TEST); gl.uniform2f(this.loc.tx, 1 / this.w, 1 / this.h); gl.blendFunc(gl.ONE, gl.ONE);
  }
  resize(w, h) { if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } if (this.ok) this.gl.viewport(0, 0, w, h); }

  // ---- hojas de texturas: cada una guarda dónde está cada dibujo
  sheet(id) {
    if (this.sheets.has(id)) return this.sheets.get(id); const s = { id, at: {}, cielo: [[1, 1]] }; this.sheets.set(id, s); [s.im, s.g] = canvas(this.w, this.h); if (this.ok) this.up(s); return s;
  }
  up(s) { const gl = this.gl; s.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  drop(id) { const s = this.sheets.get(id); if (s) { if (this.ok) this.gl.deleteTexture(s.tex); this.sheets.delete(id); } }
  add(s, k, im) {
    const w = im.width + 1, h = im.height + 1, L = s.cielo; let bx = -1, by = 1e9, coste = 1e9;   // se apoya donde quede más abajo y tape menos hueco
    for (let i = 0; i < L.length; i++) { const x = L[i][0]; if (x + w > this.w) break; let y = 0, hueco = 0; for (let j = i; j < L.length && L[j][0] < x + w; j++) y = Math.max(y, L[j][1]); for (let j = i; j < L.length && L[j][0] < x + w; j++) hueco += (y - L[j][1]) * (Math.min(x + w, L[j + 1]?.[0] ?? this.w) - Math.max(x, L[j][0])); const c = (y + h) * 1.5 + (hueco / w) * 2; if (y + h <= this.h && c < coste) { coste = c; bx = x; by = y; } }
    if (bx < 0) throw new Error(`No cabe ${k} en ${s.id}`); { const fin = bx + w; let y = 0; for (const q of L) if (q[0] <= fin) y = q[1]; const M = L.filter((q) => q[0] < bx || q[0] > fin); M.push([bx, by + h]); if (fin < this.w) M.push([fin, y]); M.sort((q, r) => q[0] - r[0]); s.cielo = M.filter((q, i) => !i || q[1] !== M[i - 1][1]); s.x = bx; s.y = by; }
    s.g.drawImage(im, s.x, s.y); s.at[k] = [s.x, s.y, w - 1, h - 1]; if (this.ok) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, s.x, s.y, gl.RGBA, gl.UNSIGNED_BYTE, im); } return s.at[k];
  }

  // ---- geometría
  /** Esquinas: arriba-izq, arriba-der, abajo-der, abajo-izq. r: trozo de textura. n: normal, o cuatro. s: luz propia, o cuatro. */
  quad(a, b, c, d, r, s = 1, n = null) {
    if (!r) return; const N = n || unit(cross(sub(d, a), sub(b, a))).map((x) => -x), z = this.w, y = this.h, u0 = (r[0] + 0.02) / z, v0 = (r[1] + 0.02) / y, u1 = (r[0] + r[2] - 0.02) / z, v1 = (r[1] + r[3] - 0.02) / y, four = Array.isArray(N[0]), S = Array.isArray(s) ? s : [s, s, s, s], V = this.v;
    const q = [[a, u0, v0], [b, u1, v0], [c, u1, v1], [d, u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [p, u, v] = q[i], m = four ? N[i] : N; V.push(p[0], p[1], p[2], m[0], m[1], m[2], u, v, S[i]); }
  }
  /** Caja con una textura por cara; m transforma cada punto. */
  box(x0, y0, z0, x1, y1, z1, f, m = (p) => p, s = 1) {
    const Q = (x, y, z) => m([x, y, z]), k = (n) => f[n] ?? f.all;
    if (k('front')) this.quad(Q(x0, y0, z1), Q(x1, y0, z1), Q(x1, y1, z1), Q(x0, y1, z1), k('front'), s); if (k('back')) this.quad(Q(x1, y0, z0), Q(x0, y0, z0), Q(x0, y1, z0), Q(x1, y1, z0), k('back'), s);
    if (k('right')) this.quad(Q(x1, y0, z1), Q(x1, y0, z0), Q(x1, y1, z0), Q(x1, y1, z1), k('right'), s); if (k('left')) this.quad(Q(x0, y0, z0), Q(x0, y0, z1), Q(x0, y1, z1), Q(x0, y1, z0), k('left'), s);
    if (k('top')) this.quad(Q(x0, y0, z0), Q(x1, y0, z0), Q(x1, y0, z1), Q(x0, y0, z1), k('top'), s); if (k('bottom')) this.quad(Q(x0, y1, z1), Q(x1, y1, z1), Q(x1, y1, z0), Q(x0, y1, z0), k('bottom'), s);
  }
  // ---- cámaras
  /** Cámara desplazada: en z = 0 un punto mide exactamente lo mismo esté donde esté la vista. */
  shift(W, H, cx, cy, D) { const x = 2 / W, y = 2 / H, d = 1 / D; this.U.eye = [cx, cy, D]; this.M = [x, 0, 0, 0, 0, -y, 0, 0, -cx * d * x + d, cy * d * y - d, -1 / 600, -d, -1, 1, 0, 1]; }
  /** Cámara que mira de `eye` a `to`. D: distancia a la que una unidad mide un píxel. */
  look(eye, to, W, H, D) {
    const f = unit(sub(to, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(f, r), sx = (2 * D) / W, sy = (2 * D) / H, n = 20, a = 1400, A = (a + n) / (a - n), B = (-2 * a * n) / (a - n); this.U.eye = eye;
    this.M = [r[0] * sx, u[0] * sy, f[0] * A, f[0], r[1] * sx, u[1] * sy, f[1] * A, f[1], r[2] * sx, u[2] * sy, f[2] * A, f[2], -dot3(r, eye) * sx, -dot3(u, eye) * sy, -dot3(f, eye) * A + B, -dot3(f, eye)];
  }
  clear(r = 0.05, g = 0.05, b = 0.1) { this.v = []; if (!this.ok) return; const gl = this.gl; gl.clearColor(r, g, b, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  /** Pinta lo acumulado. mode: 0 con luz · 1 sombra tramada · 2 sin luz · 3 resplandor que se suma. */
  flush(sheet, o = {}) {
    if (!this.v.length || !this.ok) { this.v = []; return; } const gl = this.gl, U = { ...this.U, ...o }, mode = o.mode || 0; gl.bindTexture(gl.TEXTURE_2D, sheet.tex); gl.uniformMatrix4fv(this.loc.M, false, this.M);
    for (const k of ['dim', 'mood', 'bump', 'fogz']) gl.uniform1f(this.loc[k], U[k]); for (const k of ['eye', 'amb', 'l1', 'c1', 'c2']) gl.uniform3fv(this.loc[k], U[k]); gl.uniform3fv(this.loc.l2, unit(U.l2)); gl.uniform1f(this.loc.mode, Math.min(2, mode));
    if (mode === 3) { gl.enable(gl.BLEND); gl.depthMask(false); } gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.v), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, this.v.length / 9); if (mode === 3) { gl.disable(gl.BLEND); gl.depthMask(true); } this.v = [];
  }
}
