// Libros, villanos, poderes y capítulos de Géiser. Solo datos.
// Los cuentos son clásicos de dominio público; los personajes, textos y dibujos de aquí son propios.
//
// W      columnas del pozo
// g      cuánto frena el agua a un grupo que sube (casillas/s²)
// sink   velocidad máxima a la que vuelve a hundirse (casillas/s)
// h, v   fuerza del chorro horizontal y del vertical
// first  factor del primer empujón; grow: cuánto crece cada empujón siguiente
// load   cuánto pesa cada ficha del grupo
// rate   fichas por segundo al empezar; fall: velocidad de caída
// grace  segundos que aguanta una columna llena
// mix    frecuencia de cada ficha (en el orden de KINDS, que son los siete colores)
export const KINDS = ['rojo', 'oro', 'rosa', 'blanco', 'verde', 'lila', 'azul'];
export const ROWS = 11;

export const WORLDS = {
  caperucita: { name: 'Caperucita Roja', by: 'Perrault y Grimm', note: 'Bosque tranquilo. Los grupos ligeros salen de un solo chorro.', W: 7, g: 3.0, sink: 1.5, h: 10.4, v: 10.4, first: 1, grow: 0.25, load: 0.055, rate: 1.25, fall: 3.6, grace: 7, mix: [5, 5, 5, 0, 5, 4, 0], villain: 'lobo', song: 'gruta',
    sky: ['#f8a868', '#ffe8b0'], sea: ['#38a898', '#105868'], well: '#0c3c44', rock: ['#a87048', '#684028'], cover: ['#c83040', '#701028'], icon: 0, decor: 'bosque', key: 0 },
  isla: { name: 'La isla del tesoro', by: 'R. L. Stevenson', note: 'Los grupos bajan muy despacio: encadena empujones.', W: 8, g: 3.2, sink: 0.8, h: 5.8, v: 5.6, first: 0.9, grow: 0.4, load: 0.03, rate: 1.45, fall: 3.2, grace: 7, mix: [4, 5, 0, 4, 4, 3, 4], villain: 'silver', song: 'marinero',
    sky: ['#58c0f0', '#d8f8f0'], sea: ['#20b0c0', '#0c5888'], well: '#083c5c', rock: ['#e8c078', '#a87840'], cover: ['#287878', '#103848'], icon: 1, decor: 'isla', key: 1 },
  alicia: { name: 'Alicia en el País de las Maravillas', short: 'Alicia', by: 'Lewis Carroll', note: 'Ancho, rápido y con seis fichas distintas. Un disparate.', W: 9, g: 4.2, sink: 2.2, h: 9.4, v: 9.4, first: 1, grow: 0.3, load: 0.026, rate: 2.0, fall: 5, grace: 6, mix: [6, 4, 5, 4, 0, 4, 5], villain: 'reina', song: 'cancan',
    sky: ['#f8a0d0', '#fff0d0'], sea: ['#6098e8', '#4038a0'], well: '#282468', rock: ['#90d070', '#408848'], cover: ['#5848c0', '#281860'], icon: 6, decor: 'setas', key: 2 },
  leguas: { name: '20.000 leguas de viaje submarino', short: '20.000 leguas', by: 'Julio Verne', note: 'A esta hondura todo pesa. El primer chorro apenas levanta.', W: 6, g: 5.4, sink: 2.0, h: 6.4, v: 6.2, first: 0.72, grow: 0.95, load: 0.03, rate: 1.15, fall: 4, grace: 7, mix: [4, 5, 0, 5, 0, 4, 5], villain: 'nemo', song: 'cisnes',
    sky: ['#5888a0', '#d8d8b8'], sea: ['#207888', '#0c2c4c'], well: '#0a2038', rock: ['#b08850', '#684828'], cover: ['#1c5078', '#0c2038'], icon: 6, decor: 'coral', key: 3 },
  nieves: { name: 'La Reina de las Nieves', by: 'H. C. Andersen', note: 'Las filas salen volando. Las columnas casi no suben.', W: 7, g: 3.6, sink: 1.7, h: 10.5, v: 3.6, first: 1, grow: 0.3, load: 0.024, rate: 1.5, fall: 4.4, grace: 6, mix: [0, 4, 5, 6, 0, 4, 6], villain: 'nieves', song: 'hada',
    sky: ['#90b8f0', '#f0e8ff'], sea: ['#68b8e0', '#2c64a8'], well: '#183c70', rock: ['#f0f8ff', '#a0c8e8'], cover: ['#68a8d8', '#284878'], icon: 3, decor: 'hielo', key: 4 },
  noches: { name: 'Las mil y una noches', by: 'Anónimo', note: 'Una columna sale disparada de golpe. Casi no hay margen si te llenas.', W: 7, g: 6.4, sink: 3.4, h: 6.2, v: 16, first: 1, grow: 0.5, load: 0.02, rate: 1.9, fall: 6, grace: 4.5, mix: [5, 7, 0, 4, 0, 5, 4], villain: 'genio', song: 'turca',
    sky: ['#382870', '#f08070'], sea: ['#a85890', '#401858'], well: '#2c1040', rock: ['#e8a858', '#985030'], cover: ['#b86820', '#582010'], icon: 1, decor: 'arcos', key: 5 },
  oz: { name: 'El mago de Oz', by: 'L. Frank Baum', note: 'El ciclón manda: a ratos todo flota y a ratos todo pesa.', W: 9, g: 4.4, sink: 1.9, h: 8.4, v: 8.4, first: 0.9, grow: 0.45, load: 0.024, rate: 2.0, fall: 4.8, grace: 5, mix: [4, 4, 0, 4, 5, 4, 4], tide: 16, villain: 'bruja', song: 'galope',
    sky: ['#58a878', '#f0f0a0'], sea: ['#289878', '#104858'], well: '#0c3438', rock: ['#f0d050', '#a88020'], cover: ['#208848', '#0c4030'], icon: 4, decor: 'esmeralda', key: 6 },
  polilla: { name: 'El libro sin nombre', by: 'Nadie lo firma', note: 'Tinta espesa. Cada empujón vale mucho más que el anterior.', W: 8, g: 6.0, sink: 1.3, h: 6.8, v: 6.8, first: 0.8, grow: 0.8, load: 0.026, rate: 1.7, fall: 4.2, grace: 5, mix: [0, 5, 5, 4, 4, 5, 4], villain: 'polilla', song: 'tocata',
    sky: ['#281c40', '#806098'], sea: ['#403868', '#141028'], well: '#100c20', rock: ['#786090', '#403050'], cover: ['#483858', '#181020'], icon: 5, decor: 'libros', key: 7 },
};
export const BOOKS = Object.keys(WORLDS);
for (const k of BOOKS) WORLDS[k].id = k;

export const POWERS = {
  calma: { name: 'Calma', note: 'Todo cae y se hunde despacio.' },
  brio: { name: 'Brío', note: 'Los chorros empujan casi el doble.' },
  marea: { name: 'Marea', note: 'Solo llegan tres tipos de ficha.' },
};
export const POWER_TIME = 10;

// more/plus: cuánto crecen las metas (cantidad de dibujos y empujones / tamaño del grupo)
// rate: multiplica la lluvia · grace: el margen al rebosar · every: segundos entre trampas · think: lo que tarda el rival · rows: filas al empezar
export const LEVELS = {
  facil: { name: 'Fácil', note: 'Ritmo tranquilo y pocas trampas.', more: 1, plus: 0, rate: 1, ramp: 0.08, grace: 1, every: 36, think: 1.25, rows: 4 },
  dificil: { name: 'Difícil', note: 'Lluvia rápida y villanos sin paciencia.', more: 1.4, plus: 3, rate: 1.4, ramp: 0.11, grace: 0.8, every: 21, think: 0.75, rows: 5 },
  pesadilla: { name: 'Pesadilla', note: 'Aquí casi nadie llega al final.', more: 1.8, plus: 6, rate: 1.95, ramp: 0.15, grace: 0.55, every: 12, think: 0.42, rows: 6 },
};

/** trick: trampa que hace en la partida (ver Logic.trick) */
export const RIVALS = {
  lobo: { name: 'El Lobo', trick: 'soplido', cry: '¡SOPLIDO!', line: 'Pasa, pasa. La abuela soy yo. ¿No ves el gorro?', hit: '¡Soplaré y soplaré!', hurt: '¡Mis dientes!', lose: 'Vale, vale… devuelvo el camisón.', win: '¡Qué partida tan rica!' },
  silver: { name: 'John Silver', trick: 'canon', cry: '¡CAÑONAZO!', line: 'Lo que cae al agua es del pirata, grumete.', hit: '¡Fuego a babor!', hurt: '¡Por mis colmillos!', lose: 'Quédate el tesoro. El loro es mío.', win: 'A fregar la cubierta, grumete.' },
  reina: { name: 'La Reina de Corazones', trick: 'baraja', cry: '¡BARAJAD!', line: 'Aquí las reglas las pongo yo. Y las cambio yo.', hit: '¡A barajar he dicho!', hurt: '¡Eso es trampa!', lose: '¡Exijo repetir! ¡Lo exijo!', win: 'Gana la Reina. Como siempre.' },
  nemo: { name: 'Capitán Nemo', trick: 'tinta', cry: '¡TINTA!', line: 'Con ocho brazos toco el órgano y te gano a la vez.', hit: 'Apaguen las luces.', hurt: '¡Fuga en la sala dos!', lose: 'Emerge, marinero. Te lo has ganado.', win: 'El fondo te sienta bien.' },
  nieves: { name: 'La Reina de las Nieves', trick: 'hielo', cry: '¡HELADA!', line: 'Quédate muy quieto. Así no duele.', hit: 'Shhh… frío.', hurt: '¿Eso es… calor?', lose: 'Me gotea la corona. Vete ya.', win: 'Otra estatua para mi jardín.' },
  genio: { name: 'El Genio Gato', trick: 'prisa', cry: '¡DESEO!', line: 'Tres deseos. Los tres son míos, miau.', hit: '¡Deseo que corra el tiempo!', hurt: '¡Miauch!', lose: 'Vuelvo a la lámpara. Hay siesta.', win: 'Deseo concedido: he ganado yo.' },
  bruja: { name: 'La Bruja del Oeste', trick: 'ciclon', cry: '¡CICLÓN!', line: 'Con un solo ojo te veo mejor que tú con dos.', hit: '¡Gira, gira, gira!', hurt: '¡Agua no, agua no!', lose: 'Me derrito… de aburrimiento. ¡Adiós!', win: 'De aquí no sales ni con zapatos nuevos.' },
  polilla: { name: 'Madame Polilla', trick: 'todas', cry: '¡ÑAM!', line: 'Me comí el final de todos los cuentos. Falta el tuyo.', hit: 'Qué página tan crujiente…', hurt: '¡Mis alas de papel!', lose: 'Fin… Qué palabra tan amarga.', win: 'Y se los comió felices. Fin.' },
};

// goal: launch (cuántas), boost (empujones en el aire), chain (cadena de), raft (de una vez), survive (segundos), rival
const ch = (world, goal, n, text, tip, time) => ({ world, goal, n, text, tip, time, rival: goal === 'rival' ? WORLDS[world].villain : undefined });
export const JOURNEY = [
  ch('caperucita', 'launch', 60, 'Devuelve # dibujos', 'Junta tres iguales, en fila o en columna. ¡Suben con lo que tengan encima!'),
  ch('caperucita', 'boost', 5, 'Da # empujones en el aire', 'Junta otras tres dentro del grupo que sube y cogerá más fuerza.'),
  ch('caperucita', 'rival', 0, 'Quítale el gorro al Lobo', 'Cuanto más grande el grupo que lanzas, más espuma recibe el rival.'),
  ch('isla', 'launch', 120, 'Devuelve # en 2 minutos', 'Mantén pulsado Corriente para que lleguen más rápido.', 120),
  ch('isla', 'raft', 22, 'Lanza # de un solo grupo', 'Haz un trío en fila cerca del fondo: levanta tres columnas.'),
  ch('isla', 'rival', 0, 'Gana el tesoro a John Silver', 'La espuma se vuelve ficha poco después de caer.'),
  ch('alicia', 'launch', 170, 'Devuelve # en 1:45', 'No busques la jugada perfecta. Lanza algo siempre.', 105),
  ch('alicia', 'chain', 3, 'Consigue una cadena de #', 'Remata en el aire, o justo al aterrizar, y la cadena sigue.'),
  ch('alicia', 'rival', 0, 'Destrona a la Reina', 'Baraja columnas enteras. Ten siempre un plan B.'),
  ch('leguas', 'launch', 90, 'Devuelve # dibujos pesados', 'Aquí un solo chorro no basta. Prepara dos tríos antes de empezar.'),
  ch('leguas', 'boost', 10, 'Da # empujones en el aire', 'Cuando se llene la barra, usa tu poder.'),
  ch('leguas', 'rival', 0, 'Saca a flote al capitán Nemo', 'La tinta no borra nada: recuerda dónde estaba cada ficha.'),
  ch('nieves', 'raft', 23, 'Lanza # de un solo grupo', 'Aquí las filas vuelan. Las columnas, no.'),
  ch('nieves', 'survive', 90, 'Aguanta # segundos', 'Lo helado no se mueve ni hace trío. Rodéalo.'),
  ch('nieves', 'rival', 0, 'Derrite a la Reina', 'Si lanzas una ficha helada, también se va.'),
  ch('noches', 'launch', 170, 'Devuelve # en 1:50', 'Los tríos en columna limpian al instante.', 110),
  ch('noches', 'survive', 60, 'Aguanta # segundos', 'Guarda una columna casi lista para cuando corra el tiempo.'),
  ch('noches', 'rival', 0, 'Encierra al Genio Gato', 'Después de cada deseo suyo hay calma. Aprovéchala.'),
  ch('oz', 'launch', 220, 'Devuelve # en 2:15', 'Lanza cuando arriba ponga Ligera.', 135),
  ch('oz', 'boost', 9, 'Da # empujones en el aire', 'Con marea ligera los grupos aguantan más tiempo arriba.'),
  ch('oz', 'rival', 0, 'Moja a la Bruja del Oeste', 'El ciclón mueve todas las columnas un paso.'),
  ch('polilla', 'survive', 70, 'Aguanta # segundos sin final', 'Se sabe las trampas de todos los demás.'),
  ch('polilla', 'raft', 27, 'Lanza # de un solo grupo', 'Aquí el tercer empujón vale por cuatro.'),
  ch('polilla', 'rival', 0, 'Recupera el final', 'Cadenas largas, mucha espuma. Es la última página.'),
];
/** Capítulo i con la meta ajustada a la dificultad. */
export function chapter(i, level) {
  const c = JOURNEY[i], l = LEVELS[level], n = c.goal === 'launch' ? Math.round((c.n * l.more) / 5) * 5 : c.goal === 'boost' ? Math.round(c.n * (1 + (l.more - 1) * 0.6)) : c.goal === 'raft' ? c.n + l.plus : c.n;
  return { ...c, n, stage: i, text: c.text.replace('#', n) };
}
