// Estado de la mascota: necesidades, nombre y guardado en el navegador.
const KEY = 'mi-frutita-3d-v1';
const MAX_AWAY_MIN = 8 * 60; // como mucho cuentan 8 horas de ausencia

export const clamp = (v) => Math.max(0, Math.min(100, v));

export function loadState() {
  const s = {
    nombre: 'Fresita', comida: 75, alegria: 80, energia: 70, limpio: 70,
    nacio: Date.now(), last: Date.now(), durmiendo: false, bowlFull: true, comidas: null, ultimoRegalo: null, recordDerrumbe: 0,
  };
  try { Object.assign(s, JSON.parse(localStorage.getItem(KEY)) || {}); } catch { /* sin guardado */ }
  const away = Math.min((Date.now() - s.last) / 60000, MAX_AWAY_MIN);
  if (away > 0) tick(s, away, s.durmiendo);
  s.awayMinutes = away;
  return s;
}

export function saveState(s) {
  s.last = Date.now();
  const { awayMinutes, ...data } = s;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* almacenamiento no disponible */ }
}

/** Avanza el tiempo `min` minutos. Dormida gasta menos y recupera energía. */
export function tick(s, min, asleep) {
  s.comida = clamp(s.comida - min * (asleep ? 0.45 : 0.9));
  s.alegria = clamp(s.alegria - min * (asleep ? 0.15 : 0.6));
  s.limpio = clamp(s.limpio - min * 0.35);
  s.energia = clamp(s.energia + min * (asleep ? 6 : -0.5));
}
