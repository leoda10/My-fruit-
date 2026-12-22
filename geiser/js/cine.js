// El motor de la actriz (WebGL 2): una malla con esqueleto y formas de la cara, hecha en Blender. Gestos que se funden, formas que se
// mezclan cada fotograma, muelles para el pelo y la capa, y dibujo de anime: dos tonos planos, contorno de tinta, ojos pintados y brillo en el pelo. Fondo blanco.
// Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Medidas en metros.
export const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAIZ = new Float32Array(12), MAXH = 64, SOMBRA = 1536;
const COMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
`;
const PIEL = `layout(location=0) in vec4 p; layout(location=1) in vec3 n; layout(location=2) in uvec2 m; layout(location=3) in vec4 c; layout(location=4) in uvec4 j; layout(location=5) in vec4 w; layout(location=6) in vec3 k; layout(location=7) in float l; layout(location=8) in vec3 dp; layout(location=9) in vec3 dn;
uniform vec4 H[${MAXH * 3}]; uniform mat4 VP; uniform float esc;
void hueso(out vec4 a, out vec4 b, out vec4 d) { a = b = d = vec4(0.0); for (int i = 0; i < 4; i++) { int q = int(j[i]) * 3; a += H[q] * w[i]; b += H[q + 1] * w[i]; d += H[q + 2] * w[i]; } }
`;
const VS = COMUN + PIEL + `uniform vec3 ojo; uniform float M1[16], borde, tapa; out vec3 vp, vn, vr, vt, vq; out vec3 vc; out float va, vx, vl; flat out int vm;
void main() { vec4 a, b, d; hueso(a, b, d); vec4 q = vec4(p.xyz * esc + dp, 1.0); vec3 N0 = n + dn; int tr = int(M1[int(m.x)] + 0.5); vp = vec3(dot(a, q), dot(b, q), dot(d, q)); vn = vec3(dot(a.xyz, N0), dot(b.xyz, N0), dot(d.xyz, N0)); vt = vec3(dot(a.xyz, k), dot(b.xyz, k), dot(d.xyz, k)); vr = p.xyz * esc; vq = q.xyz; vc = c.rgb * c.rgb; va = p.w; vx = float(m.y) / 255.0; vl = l; vm = int(m.x);
  if (borde > 0.0) { if (tr == 10 || tr == 13 || tr == 14) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec3 N = normalize(vn), D = vp - ojo; float g = borde * length(D); vp += N * g * (tr == 16 ? 0.8 : tr == 11 ? mix(1.0, 0.45, vl) : 1.0) + normalize(D) * g * (tr == 11 ? 2.6 : 1.0); }   // el trazo se aparta un poco hacia atrás: no mancha lo que tiene delante
  gl_Position = VP * vec4(vp, 1.0); if (tr == 13) gl_Position.z -= (0.0016 + tapa) * gl_Position.w; if (tr == 1) gl_Position.z += 0.0050 * l * gl_Position.w; }`;
const FS = COMUN + `in vec3 vp, vn, vr, vt, vq; in vec3 vc; in float va, vx, vl; flat in int vm; uniform float M1[16]; uniform vec3 ojo, l1, l3, c3, tono, arriba, cabeza; uniform mat4 VS; uniform sampler2DShadow som; uniform float rubor, palido, iris, estrella, llanto, tiempo, parp[2], borde, tapa; uniform vec4 globo; out vec4 o;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float corte(float x, float l) { float w = max(fwidth(x), 1e-5) * 0.75; return smoothstep(l - w, l + w, x); }   // borde nítido y sin dientes
float sombra(vec3 P, float r) { vec4 q = VS * vec4(P, 1.0); vec3 u = q.xyz * 0.5 + 0.5; u.z -= 0.0016; float e = r / ${SOMBRA}.0, t = texture(som, u) * 2.0; for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; t += texture(som, u + vec3(cos(a), sin(a), 0.0) * e); } return t / 10.0; }
vec3 sale(vec3 c) { return pow(clamp(c * tono, 0.0, 1.0), vec3(1.0 / 2.2)); }
float mancha(vec2 p, vec2 c, vec2 r) { vec2 q = (p - c) / r; return 1.0 - corte(dot(q, q), 1.0); }
float lucero(vec2 p, float r) { p = abs(p) / r; return 1.0 - corte(sqrt(p.x) + sqrt(p.y), 1.0); }
// el ojo es un dibujo: iris alto en óvalo, degradado de oscuro a claro, pupila, media luna de luz y brillos pintados
vec3 mirada(vec3 N) {
  float k = sign(vr.x); vec3 e = (vr - vec3(globo.x * k, globo.yz)) / globo.w; e.xz = vec2(k * (e.x * k * 0.970 - e.z * 0.242), e.z * 0.970 + e.x * k * 0.242); vec2 m = (e.xy * globo.w - vec2(0.0, 0.0026)) / vec2(0.0246, 0.0282), p = m / iris; float q = length(p), el = asin(clamp(dot(N, arriba), -1.0, 1.0)), li = parp[k > 0.0 ? 0 : 1], az = e.x * k + 0.03;
  float techo = corte(el, li - 0.115 - 0.30 * az * az); vec3 c = mix(vec3(1.0, 0.985, 0.97), vec3(0.66, 0.62, 0.82), techo);   // blanco, con la sombra de las pestañas
  vec3 ir = mix(vec3(0.62, 0.95, 0.30), vec3(0.07, 0.50, 0.26), smoothstep(-0.85, 0.05, p.y)); ir = mix(ir, vec3(0.012, 0.15, 0.12), smoothstep(-0.05, 0.75, p.y)); float a = atan(p.y, p.x); ir *= 0.90 + 0.16 * step(0.5, fract(a * 3.4 + 0.3)) * smoothstep(0.45, 0.8, q);
  ir = mix(ir, vec3(0.86, 1.0, 0.52), (1.0 - corte(length((p - vec2(0.0, -0.10)) / vec2(0.80, 0.78)), 1.0)) * corte(length((p - vec2(0.0, 0.10)) / vec2(0.80, 0.84)), 1.0) * 0.85);   // media luna de abajo
  ir = mix(ir, vec3(0.008, 0.055, 0.06), 1.0 - corte(length(p / vec2(0.42, 0.44)), 1.0)); ir = mix(ir, vec3(0.03, 0.26, 0.20), mancha(p, vec2(0.0, -0.20), vec2(0.24, 0.13)) * 0.7); ir = mix(ir, vec3(0.006, 0.075, 0.065), corte(q, 0.885)); ir = mix(ir, ir * vec3(0.42, 0.48, 0.60), techo);
  c = mix(c, ir, 1.0 - corte(q, 1.0)); float tb = llanto * 0.05, w = tiempo * 9.0; vec2 h1 = vec2(-0.30, 0.38) + tb * vec2(sin(w), cos(w * 1.3)), h2 = vec2(0.36, -0.42) + tb * vec2(cos(w * 1.1), sin(w)); float g = 1.0 + 0.25 * llanto, vis = smoothstep(0.35, 0.6, iris);
  float b1 = mix(mancha(m, h1, vec2(0.29, 0.26) * g), lucero(m - h1 * 0.4, 0.95 + 0.08 * sin(w * 0.5)), estrella), b2 = mancha(m, h2, vec2(0.14, 0.12) * g), b3 = max(mancha(m, vec2(-0.05, -0.66), vec2(0.07)), llanto * mancha(m, vec2(-0.40, -0.30), vec2(0.16, 0.12)));
  c = mix(c, vec3(1.0), max(max(b1, b2), b3 * 0.9) * vis); c = mix(c, vec3(0.80, 0.93, 1.0), llanto * corte(-el, 0.24 - 0.02 * sin(w + e.x * 40.0)) * 0.85); return c; }
void main() {
  int tr = int(M1[vm] + 0.5); vec3 N = normalize(vn), V = normalize(ojo - vp), al = vc; float ao = va;
  if (borde > 0.0) { vec3 t = tr == 11 ? vec3(0.34, 0.20, 0.18) : tr == 16 || tr == 0 ? vec3(0.42, 0.16, 0.12) : tr == 15 ? vec3(0.22, 0.38, 0.62) : vec3(0.24, 0.16, 0.24); if (tr == 16 && al.g / al.r < 0.25) discard; o = vec4(sale(al * t), 1.0); return; }
  if (tr == 10) { o = vec4(sale(mirada(N)), 1.0); return; }
  if (tr == 13) { o = vec4(sale(al), 1.0); return; } if (tapa > 0.0) discard;
  if (tr == 14) { o = vec4(sale(al * mix(0.72, 1.0, smoothstep(0.004, -0.004, vr.y - globo.y + 0.0550))), 1.0); return; }
  if (!gl_FrontFacing && tr != 11) N = -N; float nv = clamp(dot(N, V), 0.0, 1.0);
  if (tr == 15) { vec3 c = mix(vec3(0.42, 0.78, 1.0), vec3(0.86, 0.97, 1.0), corte(N.y * 0.6 - N.x * 0.4 + 0.2, 0.0)); c = mix(c, vec3(1.0), corte(dot(N, normalize(vec3(-0.4, 0.5, 0.8))), 0.90)); o = vec4(sale(c), 1.0); return; }
  float d = dot(N, l1), s = sombra(vp + N * 0.004, 2.2), lz, bajo; vec3 osc, c;
  if (tr == 16 && al.g / al.r < 0.25) { o = vec4(sale(al * mix(0.45, 1.0, smoothstep(0.02, -0.03, vr.y - globo.y + 0.0435))), 1.0); return; }
  if (tr == 0 || tr == 16) { osc = vec3(0.93, 0.595, 0.565); lz = min(corte(d, tr == 16 ? mix(0.02, -0.34, smoothstep(-0.098, -0.080, vr.y - globo.y)) : 0.10), corte(s, 0.5)); bajo = 0.0; if (tr == 0) lz *= corte(ao, 0.30); }
  else if (tr == 11) { osc = vec3(0.72, 0.50, 0.50); float me = vl == 0.45 ? 0.0 : 0.23 * smoothstep(0.02, 0.35, vl) * smoothstep(0.98, 0.55, vl); lz = min(min(corte(d + (vx - 0.5) * 0.20, 0.02), corte(vx, me)), corte(s + smoothstep(0.20, 0.42, vl) * 0.8, 0.5)); bajo = 1.0; }
  else if (tr == 2) { osc = vec3(0.56, 0.34, 0.46); lz = min(corte(d + (ao - 1.0) * 0.5, 0.05), corte(s, 0.5)); bajo = corte(-d, 0.45); }
  else { osc = al.b > 0.6 && al.r > 0.8 ? vec3(0.66, 0.64, 0.84) : vec3(0.56, 0.54, 0.76); lz = min(corte(d + (ao - 1.0) * 0.5, 0.08), corte(s, 0.5)); bajo = 0.0; }
  c = al * mix(osc, vec3(1.0), lz); if (tr == 2 || tr == 1) c *= mix(1.0, 0.82, bajo * (1.0 - lz)); c += al * c3 * corte(dot(N, l3), 0.25) * 0.5;
  if (tr == 11) { // hebras y anillo de luz
    float hb = hash(floor(vc.r * 211.0)), li = smoothstep(0.10, 0.30, vl) * smoothstep(0.98, 0.80, vl), f = 0.022 + 0.02 * vl; c *= 1.0 - 0.15 * li * max(1.0 - smoothstep(0.0, f, abs(vx - 0.27)), (1.0 - smoothstep(0.0, f, abs(vx - 0.70))) * step(0.4, hb));
    float t = dot(normalize(vt), normalize(normalize(vec3(-0.10, 0.42, 0.0)) + V)), z = pow(abs(vx - 0.56) * 2.0, 2.0) * 0.12, br = (1.0 - corte(abs(t + 0.05 + (hb - 0.5) * 0.05) + z, 0.075)) * corte(nv, 0.25) * smoothstep(0.02, 0.12, vl); c = mix(c, mix(c * 1.45 + 0.10, vec3(1.0, 0.93, 0.76), 0.62), br * mix(0.35, 1.0, lz)); }
  if (tr == 6) { c = al * mix(0.55, 1.05, corte(d, 0.1)); c = mix(c, vec3(1.0, 0.96, 0.8), corte(dot(normalize(l1 + V), N), 0.93)); }
  if (tr == 2) c += al * vec3(1.0, 0.55, 0.5) * corte(1.0 - nv, 0.74) * lz * 0.35;
  if (tr == 16) {
    vec2 f = vec2(abs(vq.x), vq.y - globo.y); vec2 rb = (f - vec2(0.0640, -0.0345)) / vec2(0.0200, 0.0105); float re = exp(-dot(rb, rb) * 1.3); c = mix(c, vec3(1.0, 0.36, 0.36) * mix(0.9, 1.0, lz), re * clamp(rubor * 0.75 + 0.28, 0.0, 1.0) * 0.62); vec2 r2 = vec2(f.x + f.y * 0.42 - 0.0490, f.y + 0.0350); float ry = clamp((rubor - 0.55) * 3.0, 0.0, 1.0), li = 0.0; for (int i = 0; i < 3; i++) li = max(li, (1.0 - corte(abs(r2.x + 0.0085 - float(i) * 0.0085) * 1000.0, 0.75)) * (1.0 - corte(abs(r2.y) * 1000.0, 5.2))); c = mix(c, vec3(0.90, 0.16, 0.18), li * ry * 0.85);
    float so = smoothstep(-0.030, 0.060, f.y) * palido; c = mix(c, c * vec3(0.50, 0.57, 0.93), so * 0.85); float ra = (1.0 - corte(abs(fract(vq.x * 118.0) - 0.5), 0.10)) * smoothstep(-0.004 + 0.012 * hash(floor(vq.x * 118.0)), 0.036, f.y); c = mix(c, vec3(0.16, 0.18, 0.44), ra * clamp(palido * 1.6 - 0.6, 0.0, 1.0) * 0.5);
    float w = 0.150 * mix(1.0, 0.6, smoothstep(0.6, 1.2, abs(vr.x) / 0.0135)); c = mix(c, vec3(0.17, 0.035, 0.035), (1.0 - corte(vl, w)) * step(0.05, vr.z)); vec2 na = vec2(vr.x - 0.0012, f.y + 0.0365); c = mix(c, vec3(0.62, 0.22, 0.17), mancha(na, vec2(0.0), vec2(0.0034, 0.00075)) * 0.75 * step(0.05, vr.z)); }
  o = vec4(sale(c), tr == 11 ? 0.58 : 1.0); }`;
const VSS = COMUN + PIEL + `uniform float M1[16]; void main() { vec4 a, b, d; hueso(a, b, d); int tr = int(M1[int(m.x)] + 0.5); vec4 q = vec4(p.xyz * esc + dp, 1.0); gl_Position = tr == 13 || tr == 15 ? vec4(2.0, 2.0, 2.0, 1.0) : VP * vec4(dot(a, q), dot(b, q), dot(d, q), 1.0); }`, FSS = COMUN + 'void main() {}';

// ---------------------------------------------------------------- cuentas
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const uni = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], pun = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mirar = (e, t, u = [0, 1, 0]) => { const z = uni([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = uni(cruz(u, z)), y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pun(x, e), -pun(y, e), -pun(z, e), 1]); };
const orto = (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]), lente = (tx, ty, n, f) => new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]);
export const suave = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };


/** El modelo viene comprimido; si el servidor ya lo ha abierto por el camino, se queda como está. */
const abre = (b) => { const [x, y] = new Uint8Array(b, 0, 2); return x === 0x1f && y === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; };
/** La malla en la tarjeta gráfica, los huesos, las formas de la cara y los gestos. */
export class Modelo {
  constructor(gl, buf) {
    const n = new Uint32Array(buf, 0, 1)[0], F = (this.F = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)))); let o = 4 + n; const al = (x) => x + ((4 - (x % 4)) % 4), pide = (T, k) => { const a = new T(buf, o, k); o += al(a.byteLength); return a; }; this.v = pide(Uint8Array, F.v * 32); this.i = pide(Uint8Array, F.i * (F.chico ? 2 : 4)); this.d = pide(Int16Array, F.datos); this.f = {}; for (const [f, k] of F.formas) this.f[f] = [pide(Uint16Array, k), pide(Int16Array, k * 3), pide(Int8Array, k * 3)];
    const H = (this.H = F.huesos.map(([nombre, padre, a, b, m]) => ({ nombre, padre, a, b, m }))); this.n = {}; H.forEach((h, i) => { this.n[h.nombre] = i; const p = h.padre < 0 ? [0, 0, 0] : H[h.padre].a; h.o = h.a.map((x, k) => x - p[k]); h.u = uni(h.b.map((x, k) => x - h.a[k])); h.L = Math.hypot(...h.b.map((x, k) => x - h.a[k])); });
    this.canal = {}; let c = 0; for (const [f] of F.formas) if (!f.endsWith('.5')) this.canal[f] = c++; for (const g of Object.values(F.gestos)) for (const p of g.pistas) if (p[0] === 'c' && !(p[1] in this.canal)) this.canal[p[1]] = c++; for (const g of Object.values(F.gestos)) for (const p of g.pistas) if (p[0] === 'c') p[1] = this.canal[p[1]]; this.nc = c; this.mezcla = new Float32Array(F.vc * 6); if (gl) this.sube(gl);
  }
  sube(gl) {
    const F = this.F, V = gl.createBuffer(), I = gl.createBuffer(); this.bm = gl.createBuffer(); this.tipo = F.chico ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; this.paso = F.chico ? 2 : 4; gl.bindBuffer(gl.ARRAY_BUFFER, V); gl.bufferData(gl.ARRAY_BUFFER, this.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, this.bm); gl.bufferData(gl.ARRAY_BUFFER, this.mezcla, gl.DYNAMIC_DRAW);
    [this.cara, this.cuerpo] = [1, 0].map((cara) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, I); if (cara) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.i, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, V); const A = (l, n, t, z, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, z, 32, o); }, E = (l, n, o) => { gl.enableVertexAttribArray(l); gl.vertexAttribIPointer(l, n, gl.UNSIGNED_BYTE, 32, o); }; A(0, 4, gl.SHORT, true, 0); A(1, 3, gl.SHORT, true, 8); E(2, 2, 14); A(3, 4, gl.UNSIGNED_BYTE, true, 16); E(4, 4, 20); A(5, 4, gl.UNSIGNED_BYTE, true, 24); A(6, 3, gl.BYTE, true, 28); A(7, 1, gl.UNSIGNED_BYTE, true, 31); if (cara) { gl.bindBuffer(gl.ARRAY_BUFFER, this.bm); for (const l of [8, 9]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, (l - 8) * 12); } } gl.bindVertexArray(null); return a; });
    this.M1 = new Float32Array(16); F.mats.forEach((m, i) => { this.M1[i] = m[4]; });
  }
  /** Mezcla las formas de la cara. w: cuánto de cada una. */
  moldea(gl, w) {
    const M = this.mezcla; M.fill(0); const suma = (f, k) => { const F = this.f[f]; if (!F || Math.abs(k) < 0.004) return; const [ix, p, n] = F, a = k / 524288, b = k / 63; for (let i = 0, j = 0; i < ix.length; i++, j += 3) { const o = ix[i] * 6; M[o] += p[j] * a; M[o + 1] += p[j + 1] * a; M[o + 2] += p[j + 2] * a; M[o + 3] += n[j] * b; M[o + 4] += n[j + 1] * b; M[o + 5] += n[j + 2] * b; } };
    for (const f in this.f) { if (f.endsWith('.5')) continue; const k = w[this.canal[f]] || 0; if (this.f[f + '.5']) { suma(f + '.5', k < 0.5 ? 2 * k : 2 - 2 * k); suma(f, k < 0.5 ? 0 : 2 * k - 1); } else suma(f, k); }   // el párpado pasa por una forma intermedia: rueda sobre el ojo en vez de atravesarlo
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bm); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M);
  }
}
/** La actriz: su gesto, su cara y sus muelles. «vivo» son giros que se añaden al gesto (mirada, respiración). */
export class Actriz {
  constructor(M) { this.M = M; const n = M.H.length; this.x = this.y = this.z = this.giro = 0; this.tam = 1; this.t = 0; this.gesto = null; this.vel = 1; for (const [k, m] of [['Q', 4], ['D', 3], ['S', 3]]) { this[k] = new Float32Array(n * m); this[k + '0'] = new Float32Array(n * m); } this.S.fill(1); this.C = new Float32Array(M.nc); this.C0 = new Float32Array(M.nc); this.W = new Float32Array(n * 12); this.U = new Float32Array(MAXH * 12); this.mu = {}; this.k = 1; this.dur = 0.2; this.azar = Math.random() * 9; this.vivo = []; for (let i = 3; i < n * 4; i += 4) this.Q[i] = 1; }
  /** Cambia de gesto fundiendo desde la postura actual. */
  pon(g, { funde = 0.3, desde = 0, vel = 1 } = {}) { this.Q0.set(this.Q); this.D0.set(this.D); this.C0.set(this.C); this.k = this.gesto ? 0 : 1; this.dur = funde; this.gesto = g; this.t = desde; this.vel = vel; return this; }
  get info() { return this.M.F.gestos[this.gesto]; }
  c(n) { return this.C[this.M.canal[n]] || 0; }
  /** Añade un giro (x, y, z en radianes) a un hueso, por encima del gesto. */
  gira(h, ax, ay, az = 0) { const i = this.M.n[h]; if (i !== undefined) this.vivo.push([i, ax, ay, az]); }
  update(dt, aire = 0) {
    const M = this.M, G = this.info; if (!G) return; this.t += dt * this.vel; this.azar += dt; const f0 = G.bucle ? ((((this.t / G.dur) % 1) + 1) % 1) * G.n : Math.min(G.n - 1, Math.max(0, this.t) * M.F.fps), a = Math.floor(f0), f = f0 - a, b = G.bucle ? (a + 1) % G.n : Math.min(G.n - 1, a + 1), { Q, D, C } = this, d = M.d;
    Q.fill(0); D.fill(0); C.fill(0); for (let i = 3; i < Q.length; i += 4) Q[i] = 1;
    for (const [t, h, o, n] of G.pistas) { if (t === 'c') { C[h] = (d[o + a] * (1 - f) + d[o + b] * f) / 16384; continue; } const w = t === 'q' ? 4 : 3, X = t === 'q' ? Q : D, p = o + (n > 1 ? a : 0) * w, q = o + (n > 1 ? b : 0) * w; let sg = 1; if (w === 4 && d[p] * d[q] + d[p + 1] * d[q + 1] + d[p + 2] * d[q + 2] + d[p + 3] * d[q + 3] < 0) sg = -1; for (let i = 0; i < w; i++) X[h * w + i] = (d[p + i] * (1 - f) + d[q + i] * f * sg) / 32767; }
    if (this.k < 1) { this.k = Math.min(1, this.k + dt / this.dur); const k = suave(this.k); for (let i = 0; i < Q.length; i += 4) { const s = Q[i] * this.Q0[i] + Q[i + 1] * this.Q0[i + 1] + Q[i + 2] * this.Q0[i + 2] + Q[i + 3] * this.Q0[i + 3] < 0 ? -1 : 1; for (let j = 0; j < 4; j++) Q[i + j] = Q[i + j] * k + this.Q0[i + j] * s * (1 - k); } for (let i = 0; i < D.length; i++) D[i] = D[i] * k + this.D0[i] * (1 - k); for (let i = 0; i < C.length; i++) C[i] = C[i] * k + this.C0[i] * (1 - k); }
  }
  /** Coloca los huesos: gesto + lo vivo + muelles. */
  coloca(dt, aire = 0) {
    const Q = this.Q, G0 = (this.G ??= new Float32Array(Q.length)); G0.set(Q); for (const [i, ax, ay, az] of this.vivo) { const cx = Math.cos(ax / 2), sx = Math.sin(ax / 2), cy = Math.cos(ay / 2), sy = Math.sin(ay / 2), cz = Math.cos(az / 2), sz = Math.sin(az / 2), q0 = sx * cy * cz - cx * sy * sz, q1 = cx * sy * cz + sx * cy * sz, q2 = cx * cy * sz - sx * sy * cz, q3 = cx * cy * cz + sx * sy * sz, o = i * 4, x = Q[o], y = Q[o + 1], z = Q[o + 2], w = Q[o + 3]; Q[o] = q3 * x + q0 * w + q1 * z - q2 * y; Q[o + 1] = q3 * y - q0 * z + q1 * w + q2 * x; Q[o + 2] = q3 * z + q0 * y - q1 * x + q2 * w; Q[o + 3] = q3 * w - q0 * x - q1 * y - q2 * z; } this.vivo.length = 0; this.arma(dt, aire); Q.set(G0);
  }
  arma(dt, aire) {
    const M = this.M, { Q, D, S, W, U } = this, tam = this.tam, c = Math.cos(this.giro) * tam, s = Math.sin(this.giro) * tam, R = RAIZ; R[0] = c; R[2] = s; R[3] = this.x; R[5] = tam; R[7] = this.y; R[8] = -s; R[10] = c; R[11] = this.z;
    for (let i = 0; i < M.H.length; i++) {
      const h = M.H[i], P = h.padre < 0 ? R : W, p = h.padre < 0 ? 0 : h.padre * 12, o = i * 12, b = i * 3, ox = h.o[0] + D[b], oy = h.o[1] + D[b + 1], oz = h.o[2] + D[b + 2], g0 = P[p], g1 = P[p + 1], g2 = P[p + 2], g4 = P[p + 4], g5 = P[p + 5], g6 = P[p + 6], g8 = P[p + 8], g9 = P[p + 9], g10 = P[p + 10], X = g0 * ox + g1 * oy + g2 * oz + P[p + 3], Y = g4 * ox + g5 * oy + g6 * oz + P[p + 7], Z = g8 * ox + g9 * oy + g10 * oz + P[p + 11];
      if (h.m) { // muelle: la punta persigue su sitio con inercia
        const [k, fr, cu] = h.m, u = h.u, L = h.L * tam; let dx = g0 * u[0] + g1 * u[1] + g2 * u[2], dy = g4 * u[0] + g5 * u[1] + g6 * u[2], dz = g8 * u[0] + g9 * u[1] + g10 * u[2], l = 1 / (Math.hypot(dx, dy, dz) || 1); dx *= l; dy *= l; dz *= l;
        let ex = dx * (1 - cu) + aire * Math.sin(this.azar * 1.7 + i) * 0.12, ey = dy * (1 - cu) - cu, ez = dz * (1 - cu) + aire * Math.sin(this.azar * 1.1 + i * 2) * 0.06; l = 1 / (Math.hypot(ex, ey, ez) || 1); ex *= l; ey *= l; ez *= l; const tx = X + ex * L, ty = Y + ey * L, tz = Z + ez * L, q = (this.mu[i] ??= [tx, ty, tz, 0, 0, 0]);
        if (Math.hypot(q[0] - tx, q[1] - ty, q[2] - tz) > L * 2.5) { q[0] = tx; q[1] = ty; q[2] = tz; q[3] = q[4] = q[5] = 0; } const N = Math.max(1, Math.ceil(dt * 120)), z = dt / N; for (let j = 0; j < N; j++) { q[3] += (k * (tx - q[0]) - fr * q[3]) * z; q[4] += (k * (ty - q[1]) - fr * q[4]) * z; q[5] += (k * (tz - q[2]) - fr * q[5]) * z; q[0] += q[3] * z; q[1] += q[4] * z; q[2] += q[5] * z; }
        let bx = q[0] - X, by = q[1] - Y, bz = q[2] - Z; l = 1 / (Math.hypot(bx, by, bz) || 1); bx *= l; by *= l; bz *= l; const co = bx * ex + by * ey + bz * ez; if (co < 0.35) { const f = 0.7 - co; bx += ex * f; by += ey * f; bz += ez * f; l = 1 / (Math.hypot(bx, by, bz) || 1); bx *= l; by *= l; bz *= l; } q[0] = X + bx * L; q[1] = Y + by * L; q[2] = Z + bz * L;
        const vx = dy * bz - dz * by, vy = dz * bx - dx * bz, vz = dx * by - dy * bx, w = 1 + dx * bx + dy * by + dz * bz, t = w < 1e-4 ? 0 : 1 / w, r0 = w - 1 + vx * vx * t, r1 = vx * vy * t - vz, r2 = vx * vz * t + vy, r3 = vx * vy * t + vz, r4 = w - 1 + vy * vy * t, r5 = vy * vz * t - vx, r6 = vx * vz * t - vy, r7 = vy * vz * t + vx, r8 = w - 1 + vz * vz * t;
        W[o] = r0 * g0 + r1 * g4 + r2 * g8; W[o + 1] = r0 * g1 + r1 * g5 + r2 * g9; W[o + 2] = r0 * g2 + r1 * g6 + r2 * g10; W[o + 4] = r3 * g0 + r4 * g4 + r5 * g8; W[o + 5] = r3 * g1 + r4 * g5 + r5 * g9; W[o + 6] = r3 * g2 + r4 * g6 + r5 * g10; W[o + 8] = r6 * g0 + r7 * g4 + r8 * g8; W[o + 9] = r6 * g1 + r7 * g5 + r8 * g9; W[o + 10] = r6 * g2 + r7 * g6 + r8 * g10;
      } else {
        const e = i * 4; let x = Q[e], y = Q[e + 1], z = Q[e + 2], w = Q[e + 3]; const l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1); x *= l; y *= l; z *= l; w *= l; const sx = S[b], sy = S[b + 1], sz = S[b + 2], r0 = (1 - 2 * (y * y + z * z)) * sx, r1 = 2 * (x * y - w * z) * sy, r2 = 2 * (x * z + w * y) * sz, r3 = 2 * (x * y + w * z) * sx, r4 = (1 - 2 * (x * x + z * z)) * sy, r5 = 2 * (y * z - w * x) * sz, r6 = 2 * (x * z - w * y) * sx, r7 = 2 * (y * z + w * x) * sy, r8 = (1 - 2 * (x * x + y * y)) * sz;
        W[o] = g0 * r0 + g1 * r3 + g2 * r6; W[o + 1] = g0 * r1 + g1 * r4 + g2 * r7; W[o + 2] = g0 * r2 + g1 * r5 + g2 * r8; W[o + 4] = g4 * r0 + g5 * r3 + g6 * r6; W[o + 5] = g4 * r1 + g5 * r4 + g6 * r7; W[o + 6] = g4 * r2 + g5 * r5 + g6 * r8; W[o + 8] = g8 * r0 + g9 * r3 + g10 * r6; W[o + 9] = g8 * r1 + g9 * r4 + g10 * r7; W[o + 10] = g8 * r2 + g9 * r5 + g10 * r8;
      }
      W[o + 3] = X; W[o + 7] = Y; W[o + 11] = Z; const a0 = h.a[0], a1 = h.a[1], a2 = h.a[2]; for (let e = o; e < o + 12; e += 4) { U[e] = W[e]; U[e + 1] = W[e + 1]; U[e + 2] = W[e + 2]; U[e + 3] = W[e + 3] - W[e] * a0 - W[e + 1] * a1 - W[e + 2] * a2; }
    }
  }
  /** Dónde está un hueso ahora mismo, y hacia dónde le queda «arriba». */
  donde(h) { const i = this.M.n[h] * 12; return [this.W[i + 3], this.W[i + 7], this.W[i + 11]]; }
  eje(h, k) { const i = this.M.n[h] * 12; return [this.W[i + k], this.W[i + 4 + k], this.W[i + 8 + k]]; }
}

/** Dónde se dibuja: un lienzo aparte, a la resolución de verdad de la pantalla. */
export class Estudio {
  constructor(base = 'cine/') { this.base = base; this.c = document.createElement('canvas'); this.c.width = this.c.height = 1; const gl = (this.gl = this.c.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' })); this.q = 1; this.lost = false; if (!gl) return; try { this.monta(); } catch (e) { console.warn(e); this.gl = null; return; }
    this.c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.c.addEventListener('webglcontextrestored', () => { this.lost = false; this.monta(); this.M?.sube(gl); }); }
  get ok() { return !!this.gl && !this.lost; }
  monta() {
    const gl = this.gl, P = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u }; };
    this.pA = P(VS, FS); this.pS = P(VSS, FSS); this.ts = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ts); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SOMBRA, SOMBRA); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindTexture(gl.TEXTURE_2D, null); this.fs = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.ts, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** Pide el modelo una vez; lo devuelve cuando ya está. */
  modelo(n = 'joven') { if (!this.pedido) { this.pedido = true; if (this.ok) fetch(`${this.base}${n}.bin`).then((r) => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); }).then(abre).then((b) => { this.M = new Modelo(this.gl, b); }).catch((e) => { this.mal = true; console.warn(e.message); }); } return this.M || null; }
  /** Dibuja. V: { cam: {pos, mira, tx, ty}, luz, actriz, cara (pesos), ojos: {rubor, palido, iris, estrella, llanto, tiempo, parp: [izq, der]} } */
  draw(w, h, V) {
    const gl = this.gl, { cam, luz, actriz: A, ojos: O } = V, M = A.M, F = M.F, full = mul(lente(cam.tx, cam.ty, 0.4, 9), mirar(cam.pos, cam.mira)), l1 = uni(luz.l1), S = mul(orto(0.60, 0.60, 0.1, 5), mirar([l1[0] * 2.5, 1.33 + l1[1] * 2.5, l1[2] * 2.5], [0, 1.33, 0])); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } M.moldea(gl, V.cara);
    const pinta = () => { gl.bindVertexArray(M.cara); gl.drawElements(gl.TRIANGLES, F.ic, M.tipo, 0); gl.bindVertexArray(M.cuerpo); gl.drawElements(gl.TRIANGLES, F.i - F.ic, M.tipo, F.ic * M.paso); }; gl.vertexAttrib3f(8, 0, 0, 0); gl.vertexAttrib3f(9, 0, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs); gl.viewport(0, 0, SOMBRA, SOMBRA); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.pS.p); gl.uniformMatrix4fv(this.pS.u.VP, false, S); gl.uniform1f(this.pS.u.esc, F.escala); gl.uniform4fv(this.pS.u.H, A.U); gl.uniform1fv(this.pS.u.M1, M.M1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); pinta(); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(...(luz.fondo || [1, 1, 1]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const { p, u } = this.pA; gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ts); gl.uniform1i(u.som, 0); gl.uniformMatrix4fv(u.VP, false, full); gl.uniformMatrix4fv(u.VS, false, S); gl.uniform1f(u.esc, F.escala); gl.uniform4fv(u.H, A.U); gl.uniform1fv(u.M1, M.M1); gl.uniform3fv(u.ojo, cam.pos); gl.uniform3fv(u.l1, l1); gl.uniform3fv(u.l3, uni(luz.l3)); gl.uniform3fv(u.c3, luz.c3); gl.uniform3fv(u.tono, luz.tono); gl.uniform3fv(u.arriba, uni(A.eje('cabeza', 1)));
    for (const k of ['rubor', 'palido', 'iris', 'estrella', 'llanto', 'tiempo']) gl.uniform1f(u[k], O[k]); gl.uniform1fv(u.parp, O.parp); gl.uniform4f(u.globo, ...F.ojo.c, F.ojo.r); gl.uniform1f(u.borde, 0); gl.uniform1f(u.tapa, 0); pinta();
    // la tinta de los ojos y las cejas se adivina a través del flequillo, como en el dibujo (el pelo deja su marca en el canal alfa)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.DST_ALPHA); gl.colorMask(true, true, true, false); gl.depthMask(false); gl.uniform1f(u.tapa, 0.03); gl.bindVertexArray(M.cara); gl.drawElements(gl.TRIANGLES, F.ic, M.tipo, 0); gl.uniform1f(u.tapa, 0); gl.colorMask(false, false, false, true); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.disable(gl.BLEND);
    // contorno: la misma figura un poco más gorda, vista por dentro
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(u.borde, (luz.trazo || 1.6) * 2 * cam.ty / h); pinta(); gl.disable(gl.CULL_FACE); gl.bindVertexArray(null); return this.c;
  }
}
