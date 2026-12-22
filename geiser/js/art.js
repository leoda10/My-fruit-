// Dibujos de Géiser: criaturas, objetos, Nilo y los rivales. Todo se dibuja con código.
// Las criaturas se pintan en un cuadro de 1×1 centrado en (0, 0), con la luz arriba a la izquierda.
const TAU = Math.PI * 2;
export const INK = '#0b3540';
export const COLORS = {
  coral: ['#f4604a', '#c93c37', '#ff9c84'], estrella: ['#ffc42e', '#e3921a', '#ffe58a'], medusa: ['#f78fc4', '#d25e9e', '#ffc6e2'],
  concha: ['#fff3df', '#dcbf9f', '#ffffff'], alga: ['#58b957', '#2f8a4a', '#a3e08a'], erizo: ['#8a5bd0', '#5f38a3', '#bd98f0'],
  pez: ['#3f93ee', '#2263bd', '#93c8ff'], foam: ['#d6f3f5', '#9fd6dd', '#ffffff'], globo: ['#ff9a3c', '#d96a1c', '#ffd08a'], pulpo: ['#d8436f', '#a1264f', '#ff8fae'],
};

function round(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function ell(g, x, y, rx, ry = rx, a = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); }

const SHAPES = {
  coral(g) { // anémona: cuerpo cuadradito con cinco dedos
    g.beginPath(); g.moveTo(-0.42, 0.36);
    const x = [-0.42, -0.25, -0.085, 0.085, 0.25, 0.42], top = [-0.24, -0.38, -0.44, -0.38, -0.24];
    g.lineTo(-0.42, top[0] + 0.06);
    for (let i = 0; i < 5; i++) { const m = (x[i] + x[i + 1]) / 2; g.quadraticCurveTo(x[i], top[i], m, top[i]); g.quadraticCurveTo(x[i + 1], top[i], x[i + 1], top[i] + 0.09); if (i < 4) g.lineTo(x[i + 1], -0.19); }
    g.lineTo(0.42, 0.36); g.quadraticCurveTo(0.42, 0.44, 0.3, 0.44); g.lineTo(-0.3, 0.44); g.quadraticCurveTo(-0.42, 0.44, -0.42, 0.36); g.closePath();
  },
  estrella(g) {
    const P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.31 : 0.52; P.push([Math.cos(a) * r, Math.sin(a) * r + 0.04]); }
    g.beginPath();
    P.forEach((p, i) => { const q = P[(i + 1) % 10], o = P[(i + 9) % 10], t = i % 2 ? 0.2 : 0.42; const a = [p[0] + (o[0] - p[0]) * t, p[1] + (o[1] - p[1]) * t], b = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; i ? g.lineTo(...a) : g.moveTo(...a); g.quadraticCurveTo(...p, ...b); });
    g.closePath();
  },
  medusa(g) {
    g.beginPath(); g.moveTo(-0.44, 0.14); g.bezierCurveTo(-0.46, -0.6, 0.46, -0.6, 0.44, 0.14);
    for (let i = 0; i < 4; i++) { const x = 0.44 - i * 0.22; g.lineTo(x - 0.01, 0.34); g.quadraticCurveTo(x - 0.08, 0.52, x - 0.16, 0.34); g.lineTo(x - 0.17, 0.26); g.lineTo(x - 0.21, 0.26); }
    g.closePath();
  },
  concha(g) {
    g.beginPath(); g.moveTo(-0.16, 0.44); g.lineTo(-0.2, 0.34); g.bezierCurveTo(-0.62, 0.14, -0.48, -0.36, -0.24, -0.34);
    g.quadraticCurveTo(-0.13, -0.5, 0, -0.42); g.quadraticCurveTo(0.13, -0.5, 0.24, -0.34); g.bezierCurveTo(0.48, -0.36, 0.62, 0.14, 0.2, 0.34); g.lineTo(0.16, 0.44); g.closePath();
  },
  alga(g) { // brote: gota con dos hojas
    g.beginPath(); g.moveTo(0, -0.26); g.bezierCurveTo(-0.06, -0.5, -0.36, -0.5, -0.4, -0.38); g.bezierCurveTo(-0.36, -0.24, -0.24, -0.2, -0.2, -0.2);
    g.bezierCurveTo(-0.5, -0.12, -0.52, 0.44, 0, 0.44); g.bezierCurveTo(0.52, 0.44, 0.5, -0.12, 0.2, -0.2); g.bezierCurveTo(0.24, -0.2, 0.36, -0.24, 0.4, -0.38); g.bezierCurveTo(0.36, -0.5, 0.06, -0.5, 0, -0.26); g.closePath();
  },
  erizo(g) {
    g.beginPath(); for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 + (i / 28) * TAU, r = i % 2 ? 0.37 : 0.475; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r + 0.01); } g.closePath();
  },
  pez(g) {
    g.beginPath(); g.moveTo(-0.44, 0.04); g.bezierCurveTo(-0.42, -0.42, 0.14, -0.44, 0.27, -0.12); g.lineTo(0.42, -0.3); g.quadraticCurveTo(0.5, -0.32, 0.48, -0.2); g.quadraticCurveTo(0.4, 0.04, 0.48, 0.26);
    g.quadraticCurveTo(0.5, 0.38, 0.42, 0.36); g.lineTo(0.27, 0.2); g.bezierCurveTo(0.14, 0.5, -0.42, 0.48, -0.44, 0.04); g.closePath();
    g.moveTo(-0.2, -0.28); g.quadraticCurveTo(-0.02, -0.56, 0.12, -0.44); g.lineTo(0.12, -0.26); g.closePath();
  },
  foam(g) { g.beginPath(); for (const [x, y, r] of [[-0.2, -0.17, 0.24], [0.17, -0.2, 0.25], [-0.22, 0.17, 0.23], [0.2, 0.17, 0.25], [0, 0, 0.3]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } },
  globo(g) { g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, r = i % 2 ? 0.5 : 0.42; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); },
  pulpo(g) {
    g.beginPath(); g.moveTo(-0.34, 0.1); g.bezierCurveTo(-0.52, -0.6, 0.52, -0.6, 0.34, 0.1);
    g.bezierCurveTo(0.56, 0.2, 0.5, 0.5, 0.3, 0.42); g.quadraticCurveTo(0.22, 0.52, 0.1, 0.42); g.quadraticCurveTo(0, 0.52, -0.1, 0.42); g.quadraticCurveTo(-0.22, 0.52, -0.3, 0.42); g.bezierCurveTo(-0.5, 0.5, -0.56, 0.2, -0.34, 0.1); g.closePath();
  },
};

function details(g, kind, [, dark, light]) {
  g.fillStyle = g.strokeStyle = dark; g.lineWidth = 0.028; g.lineCap = 'round';
  if (kind === 'coral') { g.fillStyle = light; for (const [x, y] of [[-0.33, -0.17], [-0.165, -0.3], [0, -0.355], [0.165, -0.3], [0.33, -0.17]]) { ell(g, x, y, 0.042); g.fill(); } }
  if (kind === 'estrella') for (const [x, y] of [[0, -0.33], [-0.36, -0.07], [0.36, -0.07], [-0.21, 0.33], [0.21, 0.33]]) { ell(g, x, y, 0.03); g.fill(); }
  if (kind === 'concha') for (const x of [-0.3, -0.12, 0.12, 0.3]) { g.beginPath(); g.moveTo(x * 0.5, 0.36); g.quadraticCurveTo(x * 1.35, 0.1, x * 1.1, -0.3); g.stroke(); }
  if (kind === 'pez') { g.fillStyle = light; g.beginPath(); g.ellipse(-0.14, 0.27, 0.18, 0.09, 0.1, 0, TAU); g.fill(); g.beginPath(); g.moveTo(0.35, -0.12); g.lineTo(0.4, -0.18); g.moveTo(0.34, 0.03); g.lineTo(0.4, 0.03); g.moveTo(0.35, 0.18); g.lineTo(0.4, 0.23); g.stroke(); }
  if (kind === 'alga') { g.beginPath(); g.moveTo(-0.05, -0.27); g.quadraticCurveTo(-0.16, -0.38, -0.31, -0.38); g.moveTo(0.05, -0.27); g.quadraticCurveTo(0.16, -0.38, 0.31, -0.38); g.stroke(); }
  if (kind === 'medusa') { g.fillStyle = light; for (const [x, y, r] of [[-0.2, -0.2, 0.06], [0.02, -0.27, 0.045], [0.22, -0.17, 0.055]]) { ell(g, x, y, r); g.fill(); } }
  if (kind === 'globo') { g.fillStyle = '#fff3df'; g.beginPath(); g.arc(0, 0.1, 0.3, 0.15, Math.PI - 0.15); g.fill(); }
  if (kind === 'pulpo') { g.fillStyle = light; for (const x of [-0.3, -0.1, 0.1, 0.3]) { ell(g, x, 0.35, 0.035); g.fill(); } }
}

/** mood: 0 normal, 1 parpadeo, 2 apuro, 3 alegría */
function face(g, kind, mood) {
  const x = kind === 'pez' ? -0.1 : 0, y = { coral: 0.08, estrella: 0.0, medusa: -0.02, concha: 0.02, alga: 0.08, erizo: 0, pez: 0, globo: -0.06, pulpo: -0.1 }[kind], s = 0.135;
  g.lineWidth = 0.04; g.lineCap = 'round'; g.strokeStyle = g.fillStyle = INK;
  if (kind === 'erizo') { g.fillStyle = COLORS.erizo[2]; ell(g, 0, 0.04, 0.27, 0.23); g.fill(); g.fillStyle = INK; }
  for (const d of [-1, 1]) {
    const ex = x + d * s;
    if (mood === 1) { g.beginPath(); g.moveTo(ex - 0.05, y); g.lineTo(ex + 0.05, y); g.stroke(); } else if (mood === 3) { g.beginPath(); g.arc(ex, y + 0.025, 0.05, Math.PI, 0); g.stroke(); } else {
      g.fillStyle = INK; ell(g, ex, y, mood === 2 ? 0.062 : 0.052, mood === 2 ? 0.075 : 0.066); g.fill();
      g.fillStyle = '#fff'; ell(g, ex - 0.018, y - 0.025, 0.021); g.fill();
      if (mood === 2) { g.beginPath(); g.moveTo(ex + d * 0.06, y - 0.1); g.lineTo(ex - d * 0.05, y - 0.14); g.stroke(); }
    }
  }
  g.beginPath();
  if (mood === 3) { g.fillStyle = INK; g.arc(x, y + 0.085, 0.06, 0, Math.PI); g.fill(); } else if (mood === 2) { g.arc(x, y + 0.15, 0.04, Math.PI, 0); g.stroke(); } else { g.arc(x, y + 0.075, 0.045, 0.2, Math.PI - 0.2); g.stroke(); }
}

export function creature(g, kind, mood = 0) {
  const C = COLORS[kind], shape = SHAPES[kind];
  g.save();
  g.lineJoin = 'round';
  shape(g); g.strokeStyle = kind === 'concha' || kind === 'foam' ? '#0b354066' : '#0b354088'; g.lineWidth = 0.075; g.stroke();
  shape(g); g.fillStyle = C[0]; g.fill();
  g.save(); shape(g); g.clip();
  // sombra abajo a la derecha y luz arriba a la izquierda, recortadas a la forma
  g.fillStyle = C[1]; g.beginPath(); g.rect(-0.6, -0.6, 1.2, 1.2); g.ellipse(-0.07, -0.09, 0.51, 0.49, 0, 0, TAU, true); g.fill('evenodd');
  g.strokeStyle = C[2]; g.lineWidth = 0.075; g.lineCap = 'round'; g.beginPath(); g.arc(-0.03, -0.02, kind === 'estrella' ? 0.3 : 0.345, Math.PI * 1.06, Math.PI * 1.36); g.stroke();
  g.restore();
  if (kind === 'foam') { g.strokeStyle = C[1]; g.lineWidth = 0.03; for (const [x, y, r] of [[-0.14, -0.12, 0.13], [0.17, 0.06, 0.15], [-0.12, 0.2, 0.09]]) { ell(g, x, y, r); g.stroke(); g.fillStyle = '#fff'; ell(g, x - r * 0.35, y - r * 0.35, r * 0.24); g.fill(); } } else { details(g, kind, C); face(g, kind, mood); }
  g.restore();
}

/** Láminas de criaturas ya pintadas al tamaño de casilla, para no redibujar curvas en cada cuadro. */
export class Sprites {
  constructor() { this.map = new Map(); this.size = 0; }
  resize(px) { px = Math.max(8, Math.round(px)); if (px !== this.size) { this.size = px; this.map.clear(); } }
  get(kind, mood = 0) {
    const key = kind + mood;
    if (!this.map.has(key)) {
      const c = document.createElement('canvas'), n = Math.ceil(this.size * 1.12);
      c.width = c.height = n;
      const g = c.getContext('2d');
      g.translate(n / 2, n / 2); g.scale(this.size, this.size);
      creature(g, kind, mood);
      this.map.set(key, c);
    }
    return this.map.get(key);
  }
}

/** Nilo, nutria con gorro de lluvia, en su barca. Origen: la línea de agua. u = ancho de la barca. mood: calma, alegre, susto */
export function nilo(g, u, t, mood) {
  g.save(); g.scale(u, u); g.lineJoin = g.lineCap = 'round';
  const up = mood === 'alegre' ? Math.abs(Math.sin(t * 9)) * 0.05 : 0;
  g.save(); g.translate(-0.06, -0.12 - up);
  // cuerpo y chaleco
  g.fillStyle = '#8a5a3c'; round(g, -0.13, -0.2, 0.26, 0.3, 0.1); g.fill();
  g.fillStyle = '#f2553d'; round(g, -0.135, -0.16, 0.27, 0.26, 0.07); g.fill();
  g.fillStyle = '#fff0d6'; g.fillRect(-0.02, -0.16, 0.04, 0.26);
  // brazos
  g.strokeStyle = '#74482e'; g.lineWidth = 0.065; g.beginPath();
  if (mood === 'alegre') { g.moveTo(-0.12, -0.1); g.lineTo(-0.24, -0.3); g.moveTo(0.12, -0.1); g.lineTo(0.24, -0.3); } else if (mood === 'susto') { g.moveTo(-0.12, -0.08); g.lineTo(-0.15, -0.27); g.moveTo(0.12, -0.08); g.lineTo(0.15, -0.27); } else { g.moveTo(-0.12, -0.1); g.lineTo(-0.17, 0.02); g.moveTo(0.12, -0.1); g.lineTo(0.2, 0.0 + Math.sin(t * 1.6) * 0.015); }
  g.stroke();
  // cabeza
  g.translate(0, -0.31);
  g.fillStyle = '#74482e'; ell(g, -0.15, -0.02, 0.045); g.fill(); ell(g, 0.15, -0.02, 0.045); g.fill();
  g.fillStyle = '#9b6746'; ell(g, 0, 0, 0.17, 0.145); g.fill();
  g.fillStyle = '#f7dfbd'; ell(g, 0, 0.055, 0.105, 0.078); g.fill();
  g.fillStyle = '#4a2a1c'; ell(g, 0, 0.018, 0.034, 0.024); g.fill();
  g.strokeStyle = '#4a2a1c'; g.lineWidth = 0.013; g.beginPath();
  if (mood === 'alegre') { g.fillStyle = '#7a2b2b'; g.arc(0, 0.055, 0.042, 0, Math.PI); g.fill(); } else if (mood === 'susto') { ell(g, 0, 0.085, 0.02, 0.026); g.stroke(); } else { g.arc(-0.025, 0.055, 0.026, 0, Math.PI); g.moveTo(0.051, 0.055); g.arc(0.025, 0.055, 0.026, 0, Math.PI); g.stroke(); }
  g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * 0.08, 0.05); g.lineTo(d * 0.17, 0.035); g.moveTo(d * 0.08, 0.07); g.lineTo(d * 0.165, 0.085); } g.stroke();
  g.fillStyle = '#1c1512'; const blink = t % 3.7 < 0.13;
  for (const d of [-1, 1]) { ell(g, d * 0.072, -0.025, 0.02, blink ? 0.004 : mood === 'susto' ? 0.03 : 0.024); g.fill(); }
  // gorro de lluvia
  g.fillStyle = '#e0a21c'; g.beginPath(); g.ellipse(0, -0.082, 0.23, 0.048, 0, 0, TAU); g.fill();
  g.fillStyle = '#ffcb3a'; g.beginPath(); g.moveTo(-0.14, -0.09); g.bezierCurveTo(-0.14, -0.27, 0.14, -0.27, 0.14, -0.09); g.quadraticCurveTo(0, -0.05, -0.14, -0.09); g.fill();
  g.strokeStyle = '#ffe48c'; g.lineWidth = 0.02; g.beginPath(); g.arc(-0.005, -0.1, 0.1, Math.PI * 1.1, Math.PI * 1.4); g.stroke();
  g.restore();
  // barca
  g.fillStyle = '#c93c37'; g.beginPath(); g.moveTo(-0.5, -0.14); g.quadraticCurveTo(0, -0.03, 0.5, -0.17); g.quadraticCurveTo(0.42, 0.1, 0.28, 0.12); g.lineTo(-0.3, 0.12); g.quadraticCurveTo(-0.43, 0.08, -0.5, -0.14); g.fill();
  g.strokeStyle = '#fff0d6'; g.lineWidth = 0.045; g.beginPath(); g.moveTo(-0.485, -0.125); g.quadraticCurveTo(0, -0.012, 0.485, -0.15); g.stroke();
  g.restore();
}

/** Rivales, de medio cuerpo. Origen: el centro. */
export function rival(g, id, u, t, mood) {
  g.save(); g.scale(u, u); g.lineJoin = g.lineCap = 'round';
  const eye = (x, y, r) => { g.fillStyle = '#fff'; ell(g, x, y, r); g.fill(); g.fillStyle = INK; ell(g, x + Math.sin(t) * r * 0.25, y + r * 0.1, r * 0.5); g.fill(); };
  const mouth = (y, w) => { g.strokeStyle = INK; g.lineWidth = 0.035; g.beginPath(); mood === 'susto' ? g.arc(0, y + w, w, Math.PI * 1.15, Math.PI * 1.85) : g.arc(0, y - w * 0.5, w, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); };
  if (id === 'tenaza') {
    const s = Math.sin(t * 3) * 0.12;
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.strokeStyle = '#b5482c'; g.lineWidth = 0.07; g.beginPath(); g.moveTo(0.28, 0.1); g.lineTo(0.4, -0.12); g.stroke(); g.translate(0.41, -0.2); g.rotate(0.3 + s); g.fillStyle = '#e8693f'; g.beginPath(); g.arc(0, 0, 0.15, -1.2, 4.2); g.lineTo(0, -0.02); g.closePath(); g.fill(); g.restore(); }
    g.strokeStyle = '#b5482c'; g.lineWidth = 0.045; g.beginPath(); g.moveTo(-0.11, -0.05); g.lineTo(-0.13, -0.24); g.moveTo(0.11, -0.05); g.lineTo(0.13, -0.24); g.stroke();
    g.fillStyle = '#e8693f'; ell(g, 0, 0.12, 0.35, 0.24); g.fill(); g.fillStyle = '#ffb38a'; ell(g, 0, 0.23, 0.23, 0.11); g.fill();
    eye(-0.13, -0.26, 0.085); eye(0.13, -0.26, 0.085); mouth(0.14, 0.1);
  } else if (id === 'percebe') {
    g.fillStyle = '#7d8a86'; g.beginPath(); g.moveTo(-0.44, 0.4); g.quadraticCurveTo(-0.36, 0.2, 0, 0.22); g.quadraticCurveTo(0.36, 0.2, 0.44, 0.4); g.fill();
    g.fillStyle = '#4c3b46'; round(g, -0.16, -0.05, 0.32, 0.36, 0.1); g.fill();
    g.fillStyle = '#e9dcc6'; g.beginPath(); g.moveTo(-0.27, 0.06); g.quadraticCurveTo(-0.32, -0.28, 0, -0.44); g.quadraticCurveTo(0.32, -0.28, 0.27, 0.06); g.quadraticCurveTo(0, 0.14, -0.27, 0.06); g.fill();
    g.strokeStyle = '#b39f85'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(0, -0.43); g.lineTo(0, -0.18); g.moveTo(-0.13, -0.33); g.lineTo(-0.16, -0.2); g.moveTo(0.13, -0.33); g.lineTo(0.16, -0.2); g.stroke();
    eye(-0.1, -0.1, 0.07); eye(0.1, -0.1, 0.07);
    g.strokeStyle = INK; g.lineWidth = 0.03; g.beginPath(); g.moveTo(-0.17, -0.2); g.lineTo(-0.04, -0.16); g.moveTo(0.17, -0.2); g.lineTo(0.04, -0.16); g.stroke();
    g.fillStyle = '#f7f2e8'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(0.12, -0.03, 0.2, 0.06, 0.27, 0.02 + Math.sin(t * 2) * 0.02); g.bezierCurveTo(0.2, 0.16, 0.06, 0.12, 0, 0.05); g.bezierCurveTo(-0.06, 0.12, -0.2, 0.16, -0.27, 0.02 + Math.sin(t * 2) * 0.02); g.bezierCurveTo(-0.2, 0.06, -0.12, -0.03, 0, 0); g.fill();
  } else {
    g.strokeStyle = '#262a5c'; g.lineWidth = 0.035; g.beginPath(); g.moveTo(-0.05, -0.2); g.bezierCurveTo(-0.05, -0.5, 0.26, -0.5, 0.3, -0.3); g.stroke();
    g.fillStyle = '#ffe98a55'; ell(g, 0.3, -0.25, 0.13 + Math.sin(t * 3) * 0.02); g.fill(); g.fillStyle = '#ffe98a'; ell(g, 0.3, -0.25, 0.06); g.fill();
    g.fillStyle = '#3d4390'; g.beginPath(); g.moveTo(-0.38, 0.06); g.bezierCurveTo(-0.36, -0.34, 0.36, -0.34, 0.38, 0.06); g.bezierCurveTo(0.36, 0.44, -0.36, 0.44, -0.38, 0.06); g.fill();
    g.fillStyle = '#1b1d47'; g.beginPath(); g.ellipse(0, 0.16, 0.28, mood === 'susto' ? 0.15 : 0.1, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 0.1 - 0.035, 0.08 + Math.abs(i) * 0.012); g.lineTo(i * 0.1 + 0.035, 0.08 + Math.abs(i) * 0.012); g.lineTo(i * 0.1, 0.17); g.fill(); }
    eye(-0.16, -0.08, 0.085); eye(0.16, -0.08, 0.085);
  }
  g.restore();
}
