import * as THREE from 'three';

// Las cajitas de fruta: cada una con su dibujo, pintado aquí mismo.
export const FRUITS = {
  fresa: { base: '#ff5a6e', dark: '#c42a45', juice: 0xff3b55, draw: (x) => { berry(x, '#fff0f2', '#e02646'); } },
  naranja: { base: '#ff9d3c', dark: '#cc6414', juice: 0xff9420, draw: (x) => { slice(x, '#fff4e0', '#ff8a1f', 8); } },
  limon: { base: '#ffdc4a', dark: '#c99a12', juice: 0xffe04a, draw: (x) => { lemon(x); } },
  kiwi: { base: '#8fd64f', dark: '#4f9a26', juice: 0x86d63f, draw: (x) => { kiwi(x); } },
  mora: { base: '#5aa8ff', dark: '#2a68bf', juice: 0x4a90ff, draw: (x) => { blue(x); } },
  uva: { base: '#b27bf0', dark: '#7440b3', juice: 0xa060ea, draw: (x) => { grapes(x); } },
  durazno: { base: '#ffa9b8', dark: '#d1687f', juice: 0xff9fb0, draw: (x) => { peach(x); } },
  dorada: { base: '#ffe88a', dark: '#c98a00', juice: 0xffd23f, draw: (x) => { seed(x); } },
};
const S = 64, C = 32;
const circle = (x, cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
const leaf = (x, cx, cy, a) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = '#2f9a48'; x.beginPath(); x.ellipse(0, -6, 4, 8, 0, 0, 7); x.fill(); x.restore(); };

function berry(x, light, red) {
  x.fillStyle = red; x.strokeStyle = light; x.lineWidth = 3;
  x.beginPath(); x.moveTo(C, 52); x.bezierCurveTo(12, 40, 12, 20, C, 22); x.bezierCurveTo(52, 20, 52, 40, C, 52); x.stroke(); x.fill();
  for (const a of [-1.1, -0.4, 0.4, 1.1]) leaf(x, C, 23, a);
  for (const [a, b] of [[25, 32], [39, 32], [32, 38], [26, 42], [38, 42]]) circle(x, a, b, 1.8, '#ffe27a');
}
function slice(x, light, c, n) {
  circle(x, C, C, 19, light); circle(x, C, C, 16, c);
  x.strokeStyle = light; x.lineWidth = 2.5;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; x.beginPath(); x.moveTo(C, C); x.lineTo(C + Math.cos(a) * 16, C + Math.sin(a) * 16); x.stroke(); }
}
function lemon(x) {
  x.save(); x.translate(C, C); x.rotate(-0.5);
  x.fillStyle = '#fffbe0'; x.beginPath(); x.ellipse(0, 0, 22, 15, 0, 0, 7); x.fill();
  x.fillStyle = '#f2b90a'; x.beginPath(); x.ellipse(0, 0, 18, 12.5, 0, 0, 7); x.fill();
  x.beginPath(); x.ellipse(18, 0, 5, 4, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-6, -5, 6, 2.5, 0, 0, 7); x.fill();
  x.restore();
}
function kiwi(x) {
  circle(x, C, C, 20, '#7a5230'); circle(x, C, C, 16.5, '#5fb52c'); circle(x, C, C, 6, '#f3ffd0');
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; circle(x, C + Math.cos(a) * 10, C + Math.sin(a) * 10, 1.9, '#22310f'); }
}
function blue(x) {
  circle(x, C, 33, 19, '#dcecff'); circle(x, C, 33, 16, '#2f62c4');
  x.fillStyle = '#17336e'; x.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, a = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(C + r * Math.cos(a), 28 + r * Math.sin(a)); }
  x.fill(); circle(x, 25, 41, 3, '#8fb8ff');
}
function grapes(x) {
  const p = [[21, 26], [32, 26], [43, 26], [26, 36], [38, 36], [32, 46]];
  for (const [a, b] of p) circle(x, a, b, 9, '#f0e0ff');
  for (const [a, b] of p) { circle(x, a, b, 7, '#7a3cc4'); circle(x, a - 2, b - 2, 2, '#d8b4ff'); }
  leaf(x, 34, 20, 0.7);
}
function peach(x) {
  circle(x, 32, 35, 19, '#fff0ea'); circle(x, 32, 35, 16, '#ff8763');
  x.strokeStyle = '#c94e3a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(33, 19); x.quadraticCurveTo(24, 34, 32, 50); x.stroke();
  leaf(x, 36, 20, 0.9); circle(x, 24, 30, 3, '#ffd0bd');
}
function seed(x) {
  x.fillStyle = '#fff'; x.beginPath();
  for (let i = 0; i < 16; i++) { const r = i % 2 ? 13 : 25, a = (i * Math.PI) / 8; x.lineTo(C + r * Math.cos(a), C + r * Math.sin(a)); }
  x.fill();
  x.fillStyle = '#e69a00'; x.beginPath(); x.moveTo(C, 16); x.bezierCurveTo(50, 34, 42, 48, C, 48); x.bezierCurveTo(22, 48, 14, 34, C, 16); x.fill();
  x.fillStyle = '#fff3b0'; x.beginPath(); x.ellipse(27, 34, 3, 7, 0.4, 0, 7); x.fill();
}

const tiles = {};
export function tile(id) {
  if (tiles[id]) return tiles[id];
  const f = FRUITS[id], c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#3a1420'; x.fillRect(0, 0, S, S);              // contorno
  x.fillStyle = f.dark; x.beginPath(); x.roundRect(3, 3, 58, 58, 9); x.fill();
  x.fillStyle = f.base; x.beginPath(); x.roundRect(3, 3, 58, 52, 9); x.fill();
  x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.roundRect(7, 6, 50, 6, 3); x.fill();
  f.draw(x);
  return (tiles[id] = c);
}

const mats = {};
export function material(id) {
  if (!mats[id]) {
    const map = new THREE.CanvasTexture(tile(id));
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    mats[id] = new THREE.MeshLambertMaterial({ map });
  }
  return mats[id];
}

/** Icono del minijuego para la lista. */
export function gameIcon() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  [['fresa', 0, 1], ['kiwi', 1, 1], ['limon', 0, 0]].forEach(([id, i, j]) => x.drawImage(tile(id), i * 64, j * 64));
  x.translate(100, 30);
  x.rotate(0.45);
  x.drawImage(tile('mora'), -27, -27, 54, 54);
  return c.toDataURL();
}
