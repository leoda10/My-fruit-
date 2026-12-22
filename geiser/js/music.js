// Partituras. Son melodías clásicas de dominio público (o tradicionales), con arreglo y puentes propios.
// Notas: «B3:2» = si de la octava 3, dos pasos (un paso = semicorchea). «r» = silencio. «*» repite lo anterior.
// vol: iguala el volumen entre piezas (medido, no a oído).
// chords: un acorde por pulso (4 pasos), separados por espacio; «Am*4» = cuatro pulsos.
export const SONGS = {
  // Satie, Gymnopédie n.º 1 (1888). Biblioteca.
  biblioteca: { vol: 1.4, by: 'Satie', bpm: 74, beats: 3, style: 'vals', lead: 'arpa', color: 'cuerda', calm: true,
    tune: 'r:52 F#5:4 A5:4 G5:4 F#5:4 C#5:4 B4:4 C#5:4 D5:4 A4:12 F#4:12 F#4:12 F#4:12 F#4:12 r:4 F#5:4 A5:4 G5:4 F#5:4 C#5:4 B4:4 C#5:4 D5:4 A4:12 C#5:12 F#5:12 E4:12 E4:12 E4:12',
    chords: 'GM7*3 DM7*3 GM7*3 DM7*3 GM7*3 DM7*3 GM7*3 DM7*3 GM7*3 DM7*3 GM7*3 DM7*3 GM7*3 DM7*3 GM7*3 DM7*3 F#m*3 Bm*3 Em7*3 A7*3 DM7*3' },
  // Grieg, En la gruta del rey de la montaña (1875)
  gruta: { vol: 1.1, by: 'Grieg', bpm: 112, style: 'salto', lead: 'pizz', color: 'fagot',
    tune: 'B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:4 F4:2 C#4:2 F4:4 E4:2 C4:2 E4:4 B3:2 C#4:2 D4:2 E4:2 F#4:2 D4:2 F#4:2 B4:2 A4:2 F#4:2 D4:2 F#4:2 A4:8 * F#4:2 G#4:2 A#4:2 B4:2 C#5:2 A#4:2 C#5:4 D5:2 A#4:2 D5:4 C#5:2 A#4:2 C#5:4 F#4:2 G#4:2 A#4:2 B4:2 C#5:2 A#4:2 C#5:4 D5:2 A#4:2 D5:4 C#5:8 B4:2 C#5:2 D5:2 E5:2 F#5:2 D5:2 F#5:4 F5:2 C#5:2 F5:4 E5:2 C5:2 E5:4 B4:2 C#5:2 D5:2 E5:2 F#5:2 D5:2 F#5:2 B5:2 A5:2 F#5:2 D5:2 F#5:2 B5:8',
    chords: 'Bm*4 C#*2 C*2 Bm*4 D*4 Bm*4 C#*2 C*2 Bm*4 D*4 F#*4 F#aug*2 F#*2 F#*4 F#aug*2 F#*2 Bm*4 C#*2 C*2 Bm*4 D*2 Bm*2' },
  // Marinera tradicional (s. XIX)
  marinero: { vol: 1.2, by: 'Tradicional', bpm: 116, style: 'polca', lead: 'acordeon', color: 'flauta',
    tune: 'A4:2 A4:1 A4:1 A4:2 A4:1 A4:1 A4:2 D4:2 F4:2 A4:2 G4:2 G4:1 G4:1 G4:2 G4:1 G4:1 G4:2 C4:2 E4:2 G4:2 A4:2 A4:1 A4:1 A4:2 A4:1 A4:1 A4:2 B4:2 C5:2 D5:2 C5:2 A4:2 G4:2 E4:2 D4:4 D4:4 A4:6 A4:2 A4:2 D4:2 F4:2 A4:2 G4:6 G4:2 G4:2 C4:2 E4:2 G4:2 A4:6 A4:2 A4:2 B4:2 C5:2 D5:2 C5:2 A4:2 G4:2 E4:2 D4:4 D4:4 D5:4 A4:2 F4:2 D5:2 E5:2 F5:4 E5:4 C5:2 G4:2 E5:2 D5:2 C5:4 D5:4 A4:2 F4:2 D5:2 E5:2 F5:2 G5:2 A5:2 G5:2 E5:2 C5:2 D5:8',
    chords: 'Dm*4 C*4 Dm*4 C*2 Dm*2 Dm*4 C*4 Dm*4 C*2 Dm*2 Dm*4 C*4 Dm*4 C*2 Dm*2' },
  // Offenbach, galop de Orfeo en los infiernos (1858)
  cancan: { vol: 0.65, by: 'Offenbach', bpm: 138, style: 'polca', lead: 'clarinete', color: 'glock',
    tune: 'D5:8 E5:2 G5:2 F#5:2 E5:2 A5:4 A5:4 A5:2 B5:2 F#5:2 G5:2 E5:4 E5:4 E5:2 G5:2 F#5:2 E5:2 D5:2 D6:2 C#6:2 B5:2 A5:2 G5:2 F#5:2 E5:2 D5:8 E5:2 G5:2 F#5:2 E5:2 A5:4 A5:4 A5:2 B5:2 F#5:2 G5:2 E5:4 E5:4 E5:2 G5:2 F#5:2 E5:2 D5:2 A5:2 E5:2 F#5:2 D5:8 F#5:2 A4:2 F#5:2 A4:2 F#5:2 G5:2 F#5:2 E5:2 E5:2 A4:2 E5:2 A4:2 E5:2 F#5:2 E5:2 D5:2 D5:2 F#4:2 D5:2 F#4:2 D5:2 E5:2 F#5:2 G5:2 A5:4 C#5:4 E5:4 A4:4',
    chords: 'D*2 A7*2 D*4 A7*4 D*2 A7*2 D*2 A7*2 D*4 A7*4 D*1 A7*1 D*2 D*4 A7*4 Bm*4 A7*4' },
  // Chaikovski, El lago de los cisnes (1876)
  cisnes: { vol: 1, by: 'Chaikovski', bpm: 84, style: 'arpegio', lead: 'oboe', color: 'cuerda',
    tune: 'F#5:8 B4:2 C#5:2 D5:2 E5:2 F#5:6 D5:2 F#5:6 D5:2 F#5:6 B4:2 D5:2 B4:2 G4:2 D5:2 B4:10 E5:2 D5:2 C#5:2 F#5:8 B4:2 C#5:2 D5:2 E5:2 F#5:6 D5:2 F#5:6 D5:2 F#5:6 B4:2 D5:2 B4:2 G4:2 D5:2 B4:12 r:4 C#5:4 D5:4 E5:6 C#5:2 F#5:4 E5:4 D5:8 E5:4 F#5:4 G5:6 E5:2 A5:4 G5:4 F#5:4 A#4:4',
    chords: 'Bm*8 Bm*2 G*2 Em*2 F#7*2 Bm*8 Bm*2 G*2 Bm*4 A7*4 D*4 Em*4 F#7*4' },
  // Chaikovski, Danza del hada de azúcar (1892)
  hada: { vol: 0.8, by: 'Chaikovski', bpm: 88, style: 'salto', lead: 'celesta', color: 'clarinete',
    tune: 'r:2 G5:1 E5:1 G5:2 F#5:2 D#5:2 E5:2 D5:1 D5:1 D5:2 C#5:1 C#5:1 C#5:2 C5:1 C5:1 C5:2 B4:1 E5:1 C5:1 E5:1 B4:4 r:2 G4:1 E4:1 G4:2 F#4:2 C5:2 B4:2 G5:1 G5:1 G5:2 F#5:1 F#5:1 F#5:2 E5:1 E5:1 E5:2 D#5:1 F#5:1 E5:1 F#5:1 D#5:4 r:2 G5:1 E5:1 G5:2 F#5:2 D#5:2 E5:2 D5:1 D5:1 D5:2 C#5:1 C#5:1 C#5:2 C5:1 C5:1 C5:2 B4:1 E5:1 C5:1 E5:1 B4:4 r:2 B4:1 G4:1 B4:2 A4:2 C5:2 A4:2 F#5:1 F#5:1 F#5:2 G5:1 F#5:1 E5:2 D#5:1 E5:1 F#5:2 E5:4 E4:4',
    chords: 'Em*3 G A7 Am Em*2 Em*2 Em Em B7 Em B7*2 Em*3 G A7 Am Em*2 Em Am Am B7 Em B7 Em*2' },
  // Mozart, Marcha turca (h. 1783)
  turca: { vol: 1.15, by: 'Mozart', bpm: 118, style: 'marcha', lead: 'laud', color: 'flauta',
    tune: 'C5:2 r:2 D5:1 C5:1 B4:1 C5:1 E5:2 r:2 F5:1 E5:1 D#5:1 E5:1 B5:1 A5:1 G#5:1 A5:1 B5:1 A5:1 G#5:1 A5:1 C6:4 A5:2 C6:2 B5:2 A5:2 G5:2 A5:2 B5:2 A5:2 G5:2 A5:2 B5:2 A5:2 G5:2 F#5:2 E5:4 E5:2 F5:2 G5:2 G5:2 A5:1 G5:1 F5:1 E5:1 D5:4 E5:2 F5:2 G5:2 G5:2 A5:1 G5:1 F5:1 E5:1 D5:4 C5:2 D5:2 E5:2 E5:2 F5:1 E5:1 D5:1 C5:1 B4:4 C5:2 D5:2 E5:2 E5:2 F5:1 E5:1 D5:1 C5:1 B4:4 B4:1 A4:1 G#4:1 A4:1',
    chords: 'Am*8 Em*4 Em B7 Em C C*2 G C C*2 G Am Am*2 E Am Am*2 E*2' },
  // Rossini, final de la obertura de Guillermo Tell (1829)
  galope: { vol: 1, by: 'Rossini', bpm: 126, style: 'galope', lead: 'trompeta', color: 'flauta',
    tune: 'B4:2 B4:1 B4:1 B4:2 B4:1 B4:1 E5:2 F#5:2 G#5:2 B4:1 B4:1 B4:2 B4:1 B4:1 B4:2 E5:1 G#5:1 F#5:2 D#5:2 B4:2 B4:1 B4:1 B4:2 B4:1 B4:1 B4:2 B4:1 B4:1 E5:2 F#5:2 G#5:2 E5:1 G#5:1 B5:5 A5:1 G#5:1 F#5:1 E5:2 G#5:2 E5:2 r:2 G#5:2 G#5:1 G#5:1 G#5:2 F#5:1 E5:1 C#5:2 E5:2 C#5:2 r:2 F#5:2 F#5:1 F#5:1 F#5:2 E5:1 D#5:1 B4:2 D#5:2 F#5:2 r:2 G#5:2 G#5:1 G#5:1 A5:2 G#5:1 F#5:1 E5:2 C#5:2 A4:2 r:2 B4:2 C#5:2 D#5:2 E5:2 F#5:4 B4:2 B4:1 B4:1',
    chords: 'E*4 E*2 B7*2 E*4 E B7 E*2 E*2 C#m*2 B7*4 E A A*2 B7*4' },
  // Bach, Tocata y fuga en re menor (h. 1705)
  tocata: { vol: 1.3, by: 'Bach', bpm: 92, style: 'organo', lead: 'organo', color: 'cuerda',
    tune: 'A5:1 G5:1 A5:6 r:2 G5:1 F5:1 E5:1 D5:1 C#5:2 D5:8 r:8 A4:1 G4:1 A4:6 r:2 E4:2 F4:2 C#4:2 D4:8 r:8 r:1 A4:1 G4:1 A4:1 F4:1 A4:1 E4:1 A4:1 D4:1 A4:1 C#4:1 A4:1 D4:1 A4:1 E4:1 A4:1 F4:1 A4:1 A3:1 A4:1 B3:1 A4:1 C#4:1 A4:1 D4:1 A4:1 E4:1 A4:1 F4:1 A4:1 G4:1 A4:1 r:1 D5:1 C5:1 D5:1 Bb4:1 D5:1 A4:1 D5:1 G4:1 D5:1 F#4:1 D5:1 G4:1 D5:1 A4:1 D5:1 Bb4:1 D5:1 D4:1 D5:1 E4:1 D5:1 F#4:1 D5:1 G4:1 D5:1 A4:1 D5:1 C#5:2 E5:2',
    chords: 'Dm*2 Dm A7 Dm*4 Dm*2 A7*2 Dm*4 Dm*2 Dm A7 Dm A7 Dm*2 Gm*2 Gm D7 Gm D7 Gm A7' },
};
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = (s) => N[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (Number(s.slice(-1)) + 1);
const KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], aug: [0, 4, 8] };
/** Devuelve { notes: [{ at, len, n }], beats: [{ root, tones }], steps } */
export function parse(song) {
  const notes = [], beats = [], [body, rest] = song.tune.split(' * ');
  let at = 0;
  for (const tok of (rest === undefined ? body : `${body} ${body} ${rest}`).split(' ')) { const [p, d] = tok.split(':'); if (p !== 'r') notes.push({ at, len: +d, n: midi(p) }); at += +d; }
  for (const tok of song.chords.split(' ')) { const [c, k = 1] = tok.split('*'), m = c.match(/^([A-G][#b]?)(.*)$/), root = midi(m[1] + '2'); for (let i = 0; i < k; i++) beats.push({ root: root > 45 ? root - 12 : root, tones: KIND[m[2]] }); }
  return { notes, beats, steps: at };
}
