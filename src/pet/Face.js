import * as THREE from 'three';

// Expresiones de la cara, pintadas en una textura.
// Provisionales: cuando lleguen los dibujos, cada expresión será una imagen.
const INK = '#2a1018';
const EYE_L = 74, EYE_R = 182, EYE_Y = 100, MOUTH_Y = 168;

function eyeOpen(x, cx, y, s = 1) {
  x.fillStyle = INK;
  x.beginPath(); x.ellipse(cx, y, 15 * s, 21 * s, 0, 0, 7); x.fill();
  x.fillStyle = '#fff';
  x.beginPath(); x.arc(cx + 5 * s, y - 8 * s, 5.5 * s, 0, 7); x.fill();
  x.beginPath(); x.arc(cx - 5 * s, y + 8 * s, 2.5 * s, 0, 7); x.fill();
}
function stroke(x, w = 7) { x.strokeStyle = INK; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; }
function eyeHappy(x, cx, y) { stroke(x); x.beginPath(); x.moveTo(cx - 15, y + 7); x.quadraticCurveTo(cx, y - 16, cx + 15, y + 7); x.stroke(); }
function eyeSleep(x, cx, y) { stroke(x); x.beginPath(); x.moveTo(cx - 15, y); x.quadraticCurveTo(cx, y + 14, cx + 15, y); x.stroke(); }
function eyeLine(x, cx, y) { stroke(x); x.beginPath(); x.moveTo(cx - 14, y + 2); x.lineTo(cx + 14, y + 2); x.stroke(); }
function eyeHeart(x, cx, y) {
  x.fillStyle = '#ff2d6a';
  x.beginPath(); x.moveTo(cx, y + 18);
  x.bezierCurveTo(cx - 26, y - 2, cx - 12, y - 24, cx, y - 9);
  x.bezierCurveTo(cx + 12, y - 24, cx + 26, y - 2, cx, y + 18); x.fill();
}
function brows(x, sad) {
  stroke(x, 5);
  const d = sad ? 1 : -1;
  x.beginPath(); x.moveTo(EYE_L - 16, EYE_Y - 30 + 6 * d); x.lineTo(EYE_L + 12, EYE_Y - 32 - 6 * d); x.stroke();
  x.beginPath(); x.moveTo(EYE_R + 16, EYE_Y - 30 + 6 * d); x.lineTo(EYE_R - 12, EYE_Y - 32 - 6 * d); x.stroke();
}
function mouthSmile(x) { stroke(x, 6); x.beginPath(); x.moveTo(110, MOUTH_Y); x.quadraticCurveTo(128, MOUTH_Y + 20, 146, MOUTH_Y); x.stroke(); }
function mouthFrown(x) { stroke(x, 6); x.beginPath(); x.moveTo(112, MOUTH_Y + 12); x.quadraticCurveTo(128, MOUTH_Y - 4, 144, MOUTH_Y + 12); x.stroke(); }
function mouthBig(x) {
  x.fillStyle = INK;
  x.beginPath(); x.moveTo(104, MOUTH_Y - 4); x.quadraticCurveTo(128, MOUTH_Y + 46, 152, MOUTH_Y - 4); x.closePath(); x.fill();
  x.fillStyle = '#ff7f9a'; x.beginPath(); x.ellipse(128, MOUTH_Y + 14, 11, 7, 0, 0, 7); x.fill();
}
function mouthO(x, r = 10) { x.fillStyle = INK; x.beginPath(); x.ellipse(128, MOUTH_Y + 6, r * 0.8, r, 0, 0, 7); x.fill(); }
function mouthChomp(x) { x.fillStyle = INK; x.beginPath(); x.ellipse(128, MOUTH_Y + 6, 20, 17, 0, 0, 7); x.fill(); x.fillStyle = '#ff7f9a'; x.beginPath(); x.ellipse(128, MOUTH_Y + 14, 10, 6, 0, 0, 7); x.fill(); }
function mouthWavy(x) {
  stroke(x, 5); x.beginPath();
  for (let i = 0; i <= 24; i++) x.lineTo(110 + i * 1.5, MOUTH_Y + 6 + Math.sin(i / 24 * Math.PI * 3) * 4);
  x.stroke();
}
function cheeks(x, a = 0.75) {
  x.fillStyle = `rgba(255,140,175,${a})`;
  x.beginPath(); x.ellipse(32, 156, 20, 12, 0, 0, 7); x.fill();
  x.beginPath(); x.ellipse(224, 156, 20, 12, 0, 0, 7); x.fill();
}

function eyeTiny(x, cx, y) { // ojos muy abiertos de susto, con la pupila chiquita
  x.fillStyle = '#fff'; stroke(x, 5);
  x.beginPath(); x.ellipse(cx, y, 20, 23, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = INK; x.beginPath(); x.arc(cx, y, 6, 0, 7); x.fill();
}
function mouthTeeth(x) { // dientes apretados
  x.fillStyle = '#fff'; stroke(x, 5);
  x.beginPath(); x.roundRect(100, MOUTH_Y - 4, 56, 24, 10); x.fill(); x.stroke();
  x.lineWidth = 3;
  x.beginPath(); x.moveTo(102, MOUTH_Y + 8); x.lineTo(154, MOUTH_Y + 8);
  for (const px of [114, 128, 142]) { x.moveTo(px, MOUTH_Y - 2); x.lineTo(px, MOUTH_Y + 18); }
  x.stroke();
}
function sweat(x, cx, y) {
  x.fillStyle = '#8fdcff'; x.strokeStyle = '#2f7fb8'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(cx, y - 18); x.quadraticCurveTo(cx + 16, y + 4, cx, y + 10); x.quadraticCurveTo(cx - 16, y + 4, cx, y - 18); x.fill(); x.stroke();
}

const EXPR = {
  happy(x, blink) { cheeks(x); (blink ? eyeLine : eyeOpen)(x, EYE_L, EYE_Y); (blink ? eyeLine : eyeOpen)(x, EYE_R, EYE_Y); mouthSmile(x); },
  tickle(x) { cheeks(x, 1); eyeHappy(x, EYE_L, EYE_Y); eyeHappy(x, EYE_R, EYE_Y); mouthBig(x); },
  love(x) { cheeks(x, 1); eyeHeart(x, EYE_L, EYE_Y); eyeHeart(x, EYE_R, EYE_Y); mouthBig(x); },
  sad(x, blink) { cheeks(x, 0.4); brows(x, true); (blink ? eyeLine : eyeOpen)(x, EYE_L, EYE_Y + 4, 0.85); (blink ? eyeLine : eyeOpen)(x, EYE_R, EYE_Y + 4, 0.85); mouthFrown(x); },
  hungry(x, blink) { cheeks(x, 0.5); (blink ? eyeLine : eyeOpen)(x, EYE_L, EYE_Y, 0.95); (blink ? eyeLine : eyeOpen)(x, EYE_R, EYE_Y, 0.95); mouthWavy(x); },
  surprised(x) { cheeks(x); eyeOpen(x, EYE_L, EYE_Y, 1.2); eyeOpen(x, EYE_R, EYE_Y, 1.2); mouthO(x, 12); },
  sleep(x) { cheeks(x, 0.6); eyeSleep(x, EYE_L, EYE_Y); eyeSleep(x, EYE_R, EYE_Y); mouthO(x, 6); },
  grumpy(x) { cheeks(x, 0.4); brows(x, false); eyeLine(x, EYE_L, EYE_Y); eyeLine(x, EYE_R, EYE_Y); mouthWavy(x); },
  worried(x) { cheeks(x, 0.4); brows(x, true); eyeOpen(x, EYE_L, EYE_Y + 4, 0.95); eyeOpen(x, EYE_R, EYE_Y + 4, 0.95); mouthWavy(x); sweat(x, 226, 62); },
  scared(x) { cheeks(x, 0.25); brows(x, true); eyeTiny(x, EYE_L, EYE_Y + 6); eyeTiny(x, EYE_R, EYE_Y + 6); mouthTeeth(x); sweat(x, 228, 58); sweat(x, 28, 74); },
  blow(x) { cheeks(x, 1); eyeHappy(x, EYE_L, EYE_Y); eyeHappy(x, EYE_R, EYE_Y); mouthO(x, 7); },
  eat_open(x) { cheeks(x, 1); eyeHappy(x, EYE_L, EYE_Y); eyeHappy(x, EYE_R, EYE_Y); mouthChomp(x); },
  eat_closed(x) { cheeks(x, 1); eyeHappy(x, EYE_L, EYE_Y); eyeHappy(x, EYE_R, EYE_Y); mouthWavy(x); },
};
export const BLINKS = new Set(['happy', 'sad', 'hungry']);

export class Face {
  constructor(mesh) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = 256;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.flipY = false; // las UV de glTF tienen el origen arriba
    this.texture.anisotropy = 4;
    mesh.material = new THREE.MeshBasicMaterial({
      map: this.texture, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    mesh.castShadow = false;
    this.key = '';
  }

  set(expr, blink = false) {
    const key = expr + (blink ? '|b' : '');
    if (key === this.key) return;
    this.key = key;
    this.ctx.clearRect(0, 0, 256, 256);
    (EXPR[expr] || EXPR.happy)(this.ctx, blink);
    this.texture.needsUpdate = true;
  }
}
