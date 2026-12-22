// El guion: quién sale en cada cuento y qué se va contando según marcha la partida.
// inicio: una frase por capítulo · llega: al unirse cada amigo · mal: cuando sube el peligro · vuelve: al salir de él
// gana: el final de cada capítulo · pierde: el final triste (siempre se puede volver a leer).
export const CUENTOS = {
  caperucita: { heroe: 'caperucita', amigos: ['petirrojo', 'conejo', 'ciervo', 'lenador'], final: 'abuela', villano: 'lobo',
    inicio: ['Caperucita sale con su cesta. El bosque escucha.', 'El sendero se estrecha entre los pinos.', 'La puerta de la abuela está abierta. Qué raro.'],
    llega: ['Un petirrojo le enseña el camino.', 'El conejo salta de su madriguera: ¡va con ella!', 'El ciervo aparta las ramas para que pase.', 'El leñador oye su canción y se une.'],
    mal: ['Se apaga el sol. Algo respira entre los árboles…', '¡Qué dientes tan grandes tienes!'], vuelve: 'El lobo se aparta. Vuelve la luz.',
    gana: ['Los animales la acompañan hasta el claro.', 'Ya se ve humo en la chimenea de la abuela.', 'La abuela sale a abrazarla. ¡Merienda para todos!'], pierde: 'El lobo llegó antes. Pero este cuento se puede leer otra vez.' },
  isla: { heroe: 'jim', amigos: ['loro', 'livesey', 'smollett', 'gunn'], final: 'cofre', villano: 'silver',
    inicio: ['Jim encuentra un mapa en el baúl del viejo marinero.', 'La Hispaniola echa el ancla frente a la isla.', 'La cruz roja está cerca. Y Silver también.'],
    llega: ['El loro grita: ¡Piezas de a ocho!', 'El doctor Livesey trae vendas y buen juicio.', 'El capitán Smollett despliega las velas.', 'Ben Gunn sale de su cueva. ¡Sabe el secreto!'],
    mal: ['Suben la bandera negra…', '¡Al abordaje!'], vuelve: 'Los piratas retroceden. Amaina el viento.',
    gana: ['¡Rumbo a la isla, con viento a favor!', 'Desde la empalizada se ve la cruz del mapa.', '¡El tesoro de Flint! Y todos a casa.'], pierde: 'Silver se lleva el mapa. Aún hay marea para intentarlo.' },
  alicia: { heroe: 'alicia', amigos: ['conejoblanco', 'gato', 'oruga', 'sombrerero'], final: 'hermana', villano: 'reina',
    inicio: ['Alicia cae, cae y cae por la madriguera.', 'Todos los caminos son de la Reina.', 'Empieza el juicio. Nadie sabe de qué.'],
    llega: ['¡Llego tarde! El Conejo Blanco le hace sitio.', 'Aparece una sonrisa. Luego, el gato.', '¿Quién eres tú?, pregunta la Oruga.', 'El Sombrerero sirve otra taza de té.'],
    mal: ['La Reina se está poniendo colorada…', '¡Que le corten la cabeza!'], vuelve: 'La Reina se distrae con el croquet. Uf.',
    gana: ['Alicia ya tiene el tamaño justo.', 'Las rosas blancas vuelven a ser blancas.', 'Solo eran naipes. Su hermana la despierta con un beso.'], pierde: 'Las cartas la rodean. Cierra los ojos y sueña otra vez.' },
  leguas: { heroe: 'aronnax', amigos: ['conseil', 'ned', 'nemo', 'delfin'], final: 'nautilus', villano: 'pulpo',
    inicio: ['El profesor Aronnax baja donde nadie ha bajado.', 'Se ven las columnas de la Atlántida.', 'Algo enorme se ha enganchado a la hélice.'],
    llega: ['Conseil clasifica hasta la última burbuja.', 'Ned Land llega con su arpón.', 'El capitán Nemo le tiende la mano.', 'Un delfín da vueltas alrededor del casco.'],
    mal: ['El agua se vuelve negra…', '¡Tentáculos en la escotilla!'], vuelve: 'La tinta se aclara. Entra luz de arriba.',
    gana: ['Las medusas les alumbran el camino.', 'La Atlántida les abre sus puertas.', '¡El Nautilus sale a flote bajo el sol!'], pierde: 'El pulpo los arrastra al fondo. Coge aire y vuelve.' },
  nieves: { heroe: 'gerda', amigos: ['corneja', 'princesa', 'bandolera', 'reno'], final: 'kay', villano: 'nieves',
    inicio: ['Gerda se calza los zapatos rojos y sale a buscar a Kay.', 'Cada vez hace más frío hacia el norte.', 'El palacio de hielo. Dentro, Kay no la reconoce.'],
    llega: ['La corneja sabe algo de un niño.', 'La princesa le regala un manguito de piel.', 'La pequeña bandolera le presta su reno.', 'El reno corre hacia la aurora.'],
    mal: ['El viento corta como el cristal…', 'La Reina de las Nieves alza su cetro.'], vuelve: 'Una rosa asoma entre la nieve.',
    gana: ['Las rosas le indican el camino.', 'Bajo la aurora ya se ve el palacio.', 'Una lágrima derrite el hielo. ¡Kay despierta!'], pierde: 'La nieve lo cubre todo. Debajo esperan las rosas.' },
  noches: { heroe: 'sherezade', amigos: ['dunia', 'simbad', 'caballo', 'aladino'], final: 'sultan', villano: 'genio',
    inicio: ['Mientras Sherezade cuente, llegará otra mañana.', 'El sultán pide otro cuento. La vasija tiembla.', 'La última noche. El genio ha roto el sello.'],
    llega: ['Hermana, cuéntanos un cuento, pide Duniazada.', 'De una ola sale Simbad el Marino.', 'El caballo de ébano despliega las alas.', 'Un muchacho frota una lámpara vieja…'],
    mal: ['Las lámparas parpadean…', 'El genio crece como una tormenta.'], vuelve: 'El humo se disipa. El cuento sigue.',
    gana: ['Canta el gallo: una noche más.', 'La luna se queda a escuchar el final.', 'Amanece la noche mil y una. El sultán sonríe.'], pierde: 'El cuento se cortó a la mitad. ¿Cómo seguía?' },
  oz: { heroe: 'dorothy', amigos: ['espantapajaros', 'hojalata', 'leon', 'mago'], final: 'glinda', villano: 'bruja',
    inicio: ['El ciclón deja a Dorothy y a Totó en Oz.', 'El camino amarillo entra en el bosque.', 'El castillo de la Bruja del Oeste. Hay un cubo de agua…'],
    llega: ['El Espantapájaros quiere un cerebro.', 'El Leñador de Hojalata quiere un corazón.', 'El León quiere ser valiente. ¡Ya lo es!', 'El Mago era solo un buen hombre.'],
    mal: ['El cielo se pone gris como en Kansas…', '¡Vuelan los monos alados!'], vuelve: 'El ciclón pasa de largo.',
    gana: ['Las amapolas se abren a su paso.', 'Brillan las torres de la Ciudad Esmeralda.', 'Glinda le enseña a volver: tres golpes de tacón. ¡A casa!'], pierde: 'El ciclón se la lleva. El camino amarillo sigue ahí.' },
  polilla: { heroe: 'hoja', amigos: ['caperucita', 'jim', 'alicia', 'dorothy'], final: 'fin', villano: 'polilla',
    inicio: ['Una hoja en blanco busca su cuento.', 'Faltan letras. Alguien se las ha comido.', 'Madame Polilla abre las alas sobre la última página.'],
    llega: ['Caperucita le trae la primera palabra.', 'Jim le dibuja un mapa.', 'Alicia le regala una pregunta.', 'Dorothy le enseña el camino a casa.'],
    mal: ['Se oye masticar…', '¡Se está comiendo el final!'], vuelve: 'Vuelven las letras a su sitio.',
    gana: ['Ya tiene título.', 'Ya tiene amigos.', 'Y colorín colorado, este libro ya tiene final.'], pierde: 'Quedó en blanco. Pero una hoja en blanco siempre espera.' },
};

/** Cuántos amigos se han unido: dos en el primer capítulo y dos en el segundo. En las páginas sueltas (ch null) llegan los cuatro. */
export const amigos = (ch, k) => (ch === null ? [0.12, 0.34, 0.56, 0.78] : ch < 2 ? [0.3, 0.66] : []).filter((x) => k >= x).length + (ch ?? 0) * 2;

/** Va contando el cuento según marcha la partida. */
export class Narrador {
  constructor(id, ch) { this.T = CUENTOS[id]; this.ch = ch; this.n = amigos(ch, 0); this.cola = []; this.mal = 0; this.espera = 0; this.fin = null; this.di(this.T.inicio[ch ?? 0], 5); }
  /** quien: 'cuento', 'foe' (el villano) o 'pista'. ya: corta lo que se estuviera diciendo. */
  di(s, t = 4, quien = 'cuento', ya = false) { const x = { s, t, quien, edad: 0 }; if (ya) this.cola = [x, ...this.cola.slice(1).filter((q) => q.quien !== 'foe')]; else this.cola.push(x); }
  get dice() { return this.cola[0] || null; }
  /** o: { k: avance, peligro, fin } */
  update(dt, { k, peligro, fin }) {
    const T = this.T, a = this.cola[0]; if (a) { a.edad += dt; if ((a.t -= dt) <= 0) this.cola.shift(); } this.espera -= dt; if (this.fin) return;
    if (fin) { this.fin = fin; this.cola = []; this.di(fin === 'gana' ? T.gana[this.ch ?? 2] : T.pierde, 99); return; }
    for (const m = amigos(this.ch, k); this.n < m; this.n++) this.di(T.llega[this.n], 4, 'cuento', true);
    const m = peligro > 0.62 ? 2 : peligro > 0.4 ? 1 : peligro < 0.28 ? 0 : this.mal; if (m > this.mal && this.espera <= 0) { this.di(T.mal[m - 1], 3.2, 'cuento', true); this.espera = 7; } else if (!m && this.mal) { this.di(T.vuelve, 3.5); this.espera = 7; } this.mal = m;
  }
}
