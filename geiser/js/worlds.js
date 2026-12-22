// Mundos, criaturas, poderes y viaje de Géiser. Solo datos: para añadir un mundo basta con añadir una entrada.
//
// W      columnas del pozo
// g      cuánto frena el agua a un grupo que sube (casillas/s²)
// sink   velocidad máxima a la que vuelve a hundirse (casillas/s)
// h, v   fuerza del chorro horizontal y del vertical
// first  factor del primer empujón; grow: cuánto crece cada empujón siguiente
// load   cuánto pesa cada criatura del grupo
// rate   criaturas por segundo al empezar; fall: velocidad de caída
// grace  segundos que aguanta una columna llena
// mix    frecuencia de cada criatura (en el orden de KINDS)
export const KINDS = ['coral', 'estrella', 'medusa', 'concha', 'alga', 'erizo', 'pez'];
export const ROWS = 11;

export const WORLDS = {
  laguna: { name: 'Laguna Mansa', note: 'Todo flota con calma. Buen sitio para aprender.', W: 7, g: 3.0, sink: 1.5, h: 10.4, v: 10.4, first: 1, grow: 0.25, load: 0.055, rate: 1.25, fall: 3.6, grace: 7, mix: [5, 5, 5, 5, 0, 0, 4],
    sky: ['#a9e3ea', '#fff1cf'], sea: ['#1fb8b2', '#0b7285'], well: '#07505f', rock: ['#eec189', '#c98f58'], decor: 'arena', key: 0 },
  algas: { name: 'Bosque de Algas', note: 'Los grupos bajan muy despacio: encadena empujones.', W: 8, g: 3.2, sink: 0.75, h: 5.6, v: 5.4, first: 0.9, grow: 0.4, load: 0.03, rate: 1.45, fall: 3.2, grace: 7, mix: [3, 4, 2, 0, 7, 4, 3],
    sky: ['#cfe9b4', '#fbf6d2'], sea: ['#35a47c', '#115f54'], well: '#0b423d', rock: ['#a3805a', '#6f5238'], decor: 'algas', key: 3 },
  arrecife: { name: 'Arrecife Carnaval', note: 'Ancho y rápido, con seis criaturas distintas.', W: 9, g: 4.2, sink: 2.2, h: 9.4, v: 9.4, first: 1, grow: 0.3, load: 0.026, rate: 2.0, fall: 5, grace: 6, mix: [6, 4, 5, 4, 3, 0, 5],
    sky: ['#ffc3b0', '#fff0d2'], sea: ['#25acd0', '#1366a0'], well: '#0d4774', rock: ['#f58a74', '#cc5a55'], decor: 'coral', key: 5 },
  barco: { name: 'Barco Hundido', note: 'Pesa muchísimo: el primer chorro apenas levanta. Remata en el aire.', W: 6, g: 5.4, sink: 2.0, h: 6.4, v: 6.2, first: 0.72, grow: 0.95, load: 0.03, rate: 1.15, fall: 4, grace: 7, mix: [4, 5, 0, 6, 3, 4, 0],
    sky: ['#c5d0d2', '#f4e7cd'], sea: ['#4f979b', '#23515f'], well: '#1a3b47', rock: ['#96694a', '#66432e'], decor: 'barco', key: -2 },
  hielo: { name: 'Grutas de Hielo', note: 'Las filas salen volando. Las columnas casi no suben.', W: 7, g: 3.6, sink: 1.7, h: 10.5, v: 3.6, first: 1, grow: 0.3, load: 0.024, rate: 1.5, fall: 4.4, grace: 6, mix: [0, 4, 5, 6, 0, 4, 6],
    sky: ['#cfe6ff', '#ffeaf0'], sea: ['#6cc6e2', '#2b82b2'], well: '#1b5e8a', rock: ['#eef9fc', '#b4d9e8'], decor: 'hielo', key: 7 },
  chimeneas: { name: 'Chimeneas Rojas', note: 'Una columna sale disparada de golpe. Poco margen si te llenas.', W: 7, g: 6.4, sink: 3.4, h: 6.2, v: 16, first: 1, grow: 0.5, load: 0.02, rate: 1.9, fall: 6, grace: 4, mix: [7, 5, 0, 3, 0, 5, 3],
    sky: ['#ff9f69', '#ffe2a6'], sea: ['#c9543e', '#702432'], well: '#4b1723', rock: ['#5b4044', '#33222a'], decor: 'chimenea', key: 2 },
  fosa: { name: 'Fosa Callada', note: 'Agua espesa. Cada empujón vale mucho más que el anterior.', W: 8, g: 6.0, sink: 1.3, h: 6.6, v: 6.6, first: 0.8, grow: 0.8, load: 0.026, rate: 1.6, fall: 3.6, grace: 5, mix: [0, 4, 6, 3, 3, 6, 4],
    sky: ['#3f4382', '#a184bd'], sea: ['#33448c', '#14163f'], well: '#0f1132', rock: ['#4d5490', '#2c305c'], decor: 'fosa', key: -4 },
  remolino: { name: 'Ojo del Remolino', note: 'La marea cambia: a ratos todo flota y a ratos todo pesa.', W: 9, g: 4.4, sink: 1.9, h: 8.4, v: 8.4, first: 0.9, grow: 0.45, load: 0.024, rate: 2.0, fall: 4.8, grace: 5, mix: [4, 4, 4, 4, 4, 4, 0], tide: 16,
    sky: ['#79d3c0', '#ffe487'], sea: ['#2196a4', '#40338a'], well: '#251f59', rock: ['#d29bd6', '#94609f'], decor: 'remolino', key: 4 },
};

export const POWERS = {
  calma: { name: 'Calma', note: 'Todo cae y se hunde despacio.' },
  brio: { name: 'Brío', note: 'Los chorros empujan casi el doble.' },
  marea: { name: 'Marea', note: 'Solo llegan tres tipos de criatura.' },
};
export const POWER_TIME = 10;

export const RIVALS = {
  tenaza: { name: 'Tenaza', line: 'Cangrejo. Le gusta amontonar.', think: 1.25 },
  percebe: { name: 'Don Percebe', line: 'No se mueve de su roca, pero piensa rápido.', think: 0.9 },
  lucerna: { name: 'Lucerna', line: 'Pescadora de la fosa. Nunca parpadea.', think: 0.58 },
};

// goal: launch (cuántas), boost (empujones en el aire), chain (cadena de), raft (de una vez), survive (segundos), rival
export const JOURNEY = [
  { world: 'laguna', goal: 'launch', n: 40, text: 'Devuelve 40 criaturas a la superficie', tip: 'Junta tres iguales, en fila o en columna. Saldrán disparadas con todo lo que tengan encima.' },
  { world: 'laguna', goal: 'boost', n: 5, text: 'Da 5 empujones en el aire', tip: 'Un grupo que sube también se puede ordenar. Junta otras tres iguales dentro de él y volverá a coger fuerza.' },
  { world: 'algas', goal: 'launch', n: 90, time: 120, text: 'Devuelve 90 criaturas en 2 minutos', tip: 'Mantén pulsado Corriente para que lleguen más rápido.' },
  { world: 'algas', goal: 'rival', rival: 'tenaza', text: 'Gana a Tenaza', tip: 'Cada grupo grande que lanzas le manda espuma al rival.' },
  { world: 'arrecife', goal: 'chain', n: 3, text: 'Consigue una cadena de 3', tip: 'Si un grupo aterriza y enciendes otro trío al momento, la cadena sigue.' },
  { world: 'barco', goal: 'launch', n: 70, text: 'Devuelve 70 criaturas pesadas', tip: 'Aquí un solo chorro no basta. Prepara dos tríos antes de empezar.' },
  { world: 'barco', goal: 'rival', rival: 'percebe', text: 'Gana a Don Percebe', tip: 'La espuma se convierte en criaturas poco después de caer.' },
  { world: 'hielo', goal: 'raft', n: 20, text: 'Lanza 20 de un solo grupo', tip: 'Los tríos en fila levantan tres columnas a la vez. Hazlos cerca del fondo.' },
  { world: 'chimeneas', goal: 'survive', n: 90, text: 'Aguanta 90 segundos', tip: 'Los tríos en columna limpian al instante.' },
  { world: 'fosa', goal: 'boost', n: 10, text: 'Da 10 empujones en el aire', tip: 'Cuando el frasco se llene, usa tu poder: Brío va muy bien aquí.' },
  { world: 'remolino', goal: 'launch', n: 160, time: 150, text: 'Devuelve 160 criaturas en 2:30', tip: 'Mira la marea. Lanza cuando el agua esté ligera.' },
  { world: 'remolino', goal: 'rival', rival: 'lucerna', text: 'Gana a Lucerna y calma el remolino', tip: 'Último tramo. Cadenas largas, mucha espuma.' },
];
