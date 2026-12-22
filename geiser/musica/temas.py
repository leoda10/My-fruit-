"""Temas originales de Géiser, uno por libro. Solo partitura; la orquesta está en componer.py.

Cada sección tiene acordes (un compás entre barras; dos acordes en un compás se reparten el tiempo)
y melodía («E5/1.5» = mi de la octava 5, tiempo y medio; «r» = silencio). Las notas por debajo de do4 las toca el villano.
Los nombres de nota van en cifrado inglés.
"""
TEMAS = {
    # Vals de caja de música: asombro al entrar en la sala hundida. El giro mágico es bVI-bVII-I.
    'biblioteca': dict(tono='D', pulso=3, bpm=82, estilo='vals', guia='celesta', segunda='flauta', tercera='caja', fondo='coro', solo=(0,), forma='A A2 B A2', partes={
        'A': ('D | F#m | G | Gm | D | Bm7 | Em7 | A7',
              'F#5/2 A5/1 | C#6/2 A5/1 | B5/1.5 A5/.5 G5/1 | Bb5/2 G5/1 | A5/2 F#5/1 | D5/1.5 E5/.5 F#5/1 | G5/2 E5/1 | A5/3'),
        'A2': ('D | F#m | G | Gm | D | Bb | C | D',
               'F#5/2 A5/1 | C#6/2 E6/1 | D6/1.5 B5/.5 G5/1 | Bb5/1 D6/1 G5/1 | F#5/2 A5/1 | D6/2 Bb5/1 | C6/1 G5/1 C6/1 | D6/3'),
        'B': ('G | A | F#m7 | Bm | Em7 | Gm | D | A7',
              'B5/1 D6/1 G6/1 | E6/2 C#6/1 | A5/1 C#6/1 E6/1 | D6/2 B5/1 | G5/1 B5/1 D6/1 | Bb5/2 D5/1 | F#5/1 A5/1 D6/1 | C#6/2 E5/1')}),
    # De puntillas por el bosque: la niña canta en mayor y el lobo contesta en menor, con fagot.
    'caperucita': dict(tono='G', pulso=4, bpm=98, estilo='puntillas', guia='flauta', segunda='celesta', tercera='clarinete', fondo='cuerda', forma='A A2 B A2', partes={
        'A': ('G | C | G | D7 | Em | Cm | G | D7',
              'D5/1 G5/.5 A5/.5 B5/1 D6/1 | C6/.5 B5/.5 A5/.5 G5/.5 E5/1.5 r/.5 | D5/1 G5/.5 A5/.5 B5/1 G5/1 | A5/3 r/1 | E5/1 G5/.5 B5/.5 E6/1 D6/1 | Eb6/1 D6/.5 C6/.5 G5/2 | B5/1 G5/1 D5/1 G5/1 | F#5/1 A5/2 r/1'),
        'A2': ('G | C | G | D7 | Em | Cm | G D7 | G',
               'D5/1 G5/.5 A5/.5 B5/1 D6/1 | E6/.5 D6/.5 C6/.5 B5/.5 G5/1.5 r/.5 | D5/1 G5/.5 A5/.5 B5/1 G5/1 | A5/3 r/1 | E5/1 G5/.5 B5/.5 E6/1 D6/1 | Eb6/1 D6/.5 C6/.5 G5/2 | B5/1 D6/1 C6/.5 A5/.5 F#5/1 | G5/3 r/1'),
        'B': ('Gm | Gm | Eb | Eb | Cm | Cm | D7 | D7',
              'G3/.5 Bb3/.5 D4/.5 Bb3/.5 C#4/1 D4/1 | Bb5/.5 D6/.5 G6/1 r/2 | G3/.5 Bb3/.5 Eb4/.5 Bb3/.5 D4/1 Eb4/1 | G5/.5 Bb5/.5 Eb6/1 r/2 | C4/1 G3/1 Eb3/1 G3/1 | C6/.5 Eb6/.5 G6/1 r/2 | D3/1 F#3/1 A3/1 C4/1 | D5/.5 F#5/.5 A5/.5 C6/.5 D6/2')}),
    # Mar abierto en seis por ocho: trompa y arpa que sube y baja como las olas. En medio, un salto a otra luz (re bemol).
    'isla': dict(tono='F', pulso=6, unidad=0.5, bpm=62, estilo='olas', guia='trompa', segunda='flauta', tercera='caja', fondo='cuerda', forma='A A2 B A2', partes={
        'A': ('F | Bb | F | C | Dm | Bb | Eb | C',
              'C5/2 F5/1 A5/3 | G5/2 F5/1 D5/3 | C5/2 F5/1 A5/2 C6/1 | G5/5 r/1 | A5/2 D6/1 F6/3 | D6/2 C6/1 Bb5/3 | G5/3 Bb5/3 | C6/5 r/1'),
        'A2': ('F | Bb | F | C | Dm | Bb | C7 | F',
               'C5/2 F5/1 A5/3 | G5/2 F5/1 D5/3 | C5/2 F5/1 A5/2 C6/1 | G5/5 r/1 | A5/2 D6/1 F6/3 | D6/2 C6/1 Bb5/3 | E5/2 G5/1 C6/2 Bb5/1 | A5/5 r/1'),
        'B': ('Db | Ab | Db | Ab | Bbm | Gb | C7 | C7',
              'Ab5/3 F5/2 Ab5/1 | C6/3 Ab5/3 | Db6/2 C6/1 Ab5/3 | Eb5/5 r/1 | F5/2 Bb5/1 Db6/3 | Db6/2 Bb5/1 Gb5/3 | G5/3 C6/3 | Bb5/3 E5/3')}),
    # Vals que se cae por la madriguera: do, de golpe mi mayor, luego la bemol. Nada está donde debería.
    'alicia': dict(tono='C', pulso=3, bpm=112, estilo='vals', guia='caja', segunda='clarinete', tercera='celesta', fondo='cuerda', forma='A A2 B A2', partes={
        'A': ('C | C | E | E7 | F | Fm | C | G7',
              'G5/1 E5/1 G5/1 | C6/2 B5/1 | B5/1 G#5/1 B5/1 | E6/2 D6/1 | C6/1 A5/1 C6/1 | C6/1 Ab5/1 F5/1 | G5/1 C6/1 E6/1 | D6/2 r/1'),
        'A2': ('C | C | E | E7 | F | Ab | G7 | C',
               'G5/1 E5/1 G5/1 | C6/2 B5/1 | B5/1 G#5/1 B5/1 | E6/2 D6/1 | A5/1 C6/1 F6/1 | Eb6/2 C6/1 | D6/1 B5/1 G5/1 | C6/3'),
        'B': ('Ab | Ab | Eb | Eb | Db | Db | G7 | G7',
              'Eb5/1 Ab5/1 C6/1 | Eb6/2 C6/1 | Bb5/1 G5/1 Bb5/1 | Eb5/2 r/1 | F5/1 Ab5/1 Db6/1 | F6/2 Db6/1 | D6/1 B5/1 F5/1 | G5/2 r/1')}),
    # El fondo del mar: lento, coro y arpa, y el órgano del Nautilus muy lejos.
    'leguas': dict(tono='Em', pulso=4, bpm=68, estilo='abismo', guia='vibrafono', segunda='chelo', tercera='celesta', fondo='coro', forma='A A2 B A2', partes={
        'A': ('Em | C | Am | B | Em | Gm | F | B7',
              'B4/2 E5/1 F#5/1 | G5/3 E5/1 | A5/2 C6/1 A5/1 | F#5/3 D#5/1 | B4/2 E5/1 G5/1 | Bb5/3 G5/1 | A5/2 F5/1 C6/1 | B5/3 r/1'),
        'A2': ('Em | C | Am | B | Em | Gm | Am B7 | Em',
               'B4/2 E5/1 F#5/1 | G5/3 E5/1 | A5/2 C6/1 A5/1 | F#5/3 D#5/1 | B4/2 E5/1 G5/1 | Bb5/3 G5/1 | A5/1 C6/1 B5/1 D#5/1 | E5/4'),
        'B': ('C | D | Em | Em | C | D | G | B7',
              'E5/1 G5/1 C6/2 | D6/3 A5/1 | B5/2 G5/1 E5/1 | B4/4 | E5/1 G5/1 C6/1 E6/1 | F#6/2 D6/1 A5/1 | B5/2 D6/2 | D#6/3 B5/1')}),
    # Nieve que cae: celesta en corcheas, y el paso helado de la menor a fa menor.
    'nieves': dict(tono='Am', pulso=4, bpm=88, estilo='nieve', guia='celesta', segunda='flauta', tercera='cristal', fondo='coro', forma='A A2 B A2', partes={
        'A': ('Am | Fm | Am | Fm | C | Ab | Dm | E7',
              'E5/1 A5/1 C6/1.5 B5/.5 | C6/1 Ab5/1 F5/2 | E5/1 A5/1 C6/1 E6/1 | F6/2 C6/2 | E6/1.5 D6/.5 C6/1 G5/1 | Eb6/1.5 C6/.5 Ab5/2 | F5/1 A5/1 D6/1 F6/1 | E6/2 B5/1 G#5/1'),
        'A2': ('Am | Fm | Am | Fm | C | Ab | Dm E7 | Am',
               'E5/1 A5/1 C6/1.5 B5/.5 | C6/1 Ab5/1 F5/2 | E5/1 A5/1 C6/1 E6/1 | F6/2 C6/2 | E6/1.5 D6/.5 C6/1 G5/1 | Eb6/1.5 C6/.5 Ab5/2 | F6/1 D6/1 B5/1 G#5/1 | A5/4'),
        'B': ('F | G | C | Am | F | G | E | E7',
              'C6/2 A5/1 C6/1 | D6/2 B5/1 D6/1 | E6/2 C6/1 G5/1 | A5/3 E5/1 | A5/1 C6/1 F6/1 E6/1 | D6/2 G5/1 B5/1 | G#5/2 B5/2 | E6/3 r/1')}),
    # Noche en el bazar: escala oriental, oboe y arpa que imita un laúd.
    'noches': dict(tono='D', pulso=4, bpm=92, estilo='bazar', guia='oboe', segunda='flauta', tercera='arpa', fondo='cuerda', forma='A A2 B A2', partes={
        'A': ('D | D | Eb | D | Gm | Cm | Eb | D',
              'A5/1.5 Bb5/.25 A5/.25 G5/1 F#5/1 | G5/.5 F#5/.5 Eb5/.5 F#5/.5 D5/2 | G5/1.5 Bb5/.5 G5/1 Eb5/1 | F#5/3 r/1 | D5/1 G5/1 Bb5/1.5 A5/.5 | G5/1 Eb5/1 C6/1.5 Bb5/.5 | G5/1 Bb5/1 G5/1 Eb5/1 | F#5/.5 Eb5/.5 D5/3'),
        'A2': ('D | D | Eb | D | Gm | Cm | Eb | D',
               'A5/1.5 Bb5/.25 A5/.25 G5/1 F#5/1 | G5/.5 F#5/.5 Eb5/.5 F#5/.5 D5/2 | G5/1.5 Bb5/.5 Eb6/1 Bb5/1 | A5/3 r/1 | D6/1 Bb5/.5 A5/.5 G5/1 Bb5/1 | C6/1 G5/.5 Eb5/.5 G5/2 | Bb5/.5 G5/.5 Eb5/.5 G5/.5 Bb5/1 G5/1 | F#5/.5 Eb5/.5 D5/3'),
        'B': ('Gm | F | Eb | D | Gm | F | Eb | D',
              'Bb5/2 D6/2 | C6/1.5 Bb5/.5 A5/1 F5/1 | G5/1 Bb5/1 Eb6/1 D6/1 | A5/3 r/1 | G5/1 Bb5/1 D6/1 G6/1 | F6/1.5 Eb6/.5 C6/1 A5/1 | Bb5/1 Eb6/1 D6/.5 C6/.5 Bb5/1 | A5/1 F#5/1 D5/2')}),
    # Paseo por el camino amarillo, con esperanza; en medio se levanta el ciclón.
    'oz': dict(tono='Bb', pulso=4, bpm=104, estilo='paseo', guia='clarinete', segunda='flauta', tercera='glock', fondo='cuerda', forma='A A2 B A2', partes={
        'A': ('Bb | C7 | Eb | Ebm | Bb | Gm | Cm7 | F7',
              'F5/1 Bb5/.5 C6/.5 D6/1 Bb5/1 | C6/1.5 Bb5/.5 G5/1 E5/1 | G5/1 Bb5/.5 C6/.5 Eb6/1 Bb5/1 | Bb5/1.5 Gb5/.5 Eb5/2 | F5/1 Bb5/.5 C6/.5 D6/1 F6/1 | D6/1.5 C6/.5 Bb5/1 G5/1 | Eb5/1 G5/1 C6/1 Eb6/1 | C6/2 A5/1 r/1'),
        'A2': ('Bb | C7 | Eb | Ebm | Bb | Gm | Cm7 F7 | Bb',
               'F5/1 Bb5/.5 C6/.5 D6/1 Bb5/1 | C6/1.5 Bb5/.5 G5/1 E5/1 | G5/1 Bb5/.5 C6/.5 Eb6/1 Bb5/1 | Bb5/1.5 Gb5/.5 Eb5/2 | F5/1 Bb5/.5 C6/.5 D6/1 F6/1 | D6/1.5 C6/.5 Bb5/1 G5/1 | Eb6/1 C6/1 A5/.5 C6/.5 F5/1 | Bb5/3 r/1'),
        'B': ('Gm | Gm | Eb | Eb | Cm | Cm | D7 | F7',
              'D6/.5 C6/.5 Bb5/.5 C6/.5 D6/1 G5/1 | Bb5/.5 A5/.5 G5/.5 A5/.5 Bb5/2 | Bb5/.5 C6/.5 Bb5/.5 G5/.5 Eb6/1 Bb5/1 | G5/3 r/1 | C6/.5 Bb5/.5 G5/.5 Bb5/.5 C6/1 Eb6/1 | G5/2 C6/2 | A5/1 C6/1 D6/1 F#5/1 | F5/1 A5/1 C6/1 Eb6/1')}),
    # Caja de música encantada en una biblioteca a oscuras.
    'polilla': dict(tono='Cm', pulso=3, bpm=94, estilo='vals', guia='caja', segunda='chelo', tercera='celesta', fondo='coro', forma='A A2 B A2', partes={
        'A': ('Cm | Ab | Fm | G | Cm | Db | G7 | Cm',
              'G5/2 Eb5/1 | C6/2 Ab5/1 | F5/1 Ab5/1 C6/1 | B5/2 G5/1 | Eb6/2 C6/1 | F5/1 Ab5/1 Db6/1 | D6/1 B5/1 F5/1 | G5/3'),
        'A2': ('Cm | Ab | Fm | G | Cm | Db | G7 | Cm',
               'G5/2 Eb5/1 | C6/2 Eb6/1 | F6/1 C6/1 Ab5/1 | B5/2 G5/1 | Eb6/2 C6/1 | Db6/1 Ab5/1 F5/1 | D5/1 F5/1 B5/1 | C6/3'),
        'B': ('Eb | Gb | Ab | Abm | Eb | Db | Fm | G7',
              'Bb5/2 G5/1 | Bb5/2 Gb5/1 | C6/2 Ab5/1 | B5/2 Ab5/1 | Bb5/1 Eb6/1 G6/1 | F6/2 Db6/1 | C6/1 Ab5/1 F5/1 | G5/2 B5/1')}),
}

# Remates cortos: al ganar, la cadencia mágica (bVI-bVII-I) con arpa; al perder, la caja de música se queda sin cuerda.
REMATES = {
    'gana': dict(tono='D', pulso=4, bpm=126, estilo='remate', guia='celesta', segunda='trompa', tercera='glock', fondo='cuerda', forma='A', partes={
        'A': ('Bb C | D', 'D5/.5 F5/.5 Bb5/1 E5/.5 G5/.5 C6/1 | F#5/.5 A5/.5 D6/3')}),
    'pierde': dict(tono='Dm', pulso=3, bpm=84, estilo='remate', guia='caja', segunda='fagot', tercera='celesta', fondo='cuerda', forma='A', partes={
        'A': ('Dm | Gm | Dm', 'A5/1 F5/1 D5/1 | Bb4/1 A4/1 G4/1 | D4/3')}),
}
