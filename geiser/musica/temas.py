"""Las partituras. Son obras de dominio público, arregladas para esta orquesta (las notas se comprobaron con las ediciones de Mutopia):

biblioteca  Satie, Gymnopédie nº 1          caperucita  Grieg, En la gruta del rey de la montaña
isla        Greensleeves (tradicional)      alicia      Debussy, Arabesque nº 1
leguas      Beethoven, Claro de luna, I     nieves      Leontóvich, Shchedryk
noches      Satie, Gnossienne nº 1          oz          Dvořák, Largo de la Novena
polilla     Fauré, Pavana

Notas «C4/1.5»: altura y duración en pulsos; «A3+C4/2» acorde; «r/1» silencio; «|» solo separa compases y comprueba que cuadran.
"""
import re
from fractions import Fraction as F
from orquesta import midi

def voz(s, pulso, desde=0, tr=0):
    """Texto → [(inicio, duración, [notas])]."""
    out = []; t = F(desde) * pulso
    for c, comp in enumerate(s.replace('\n', ' ').split('|')):
        t0 = t
        for tok in comp.split():
            n, d = tok.split('/', 1); d = F(d)
            if n != 'r': out.append((float(t), float(d), [midi(x) + tr for x in n.split('+')]))
            t += d
        assert t - t0 in (0, pulso) or not comp.split(), (c, comp, float(t - t0))
    return out
def fig(s, d, pulso, desde=0, tr=0): return voz(' '.join(x if x == '|' else f'{x}/{d}' for x in s.split()), pulso, desde, tr)   # figuras de notas iguales
def rep(x, n): return ' | '.join([x] * n)

# ------------------------------------------------------------ Satie: Gymnopédie nº 1 (3/4, re mayor)
def gymnopedie():
    m = 'r/3 | r/3 | r/3 | r/3 | r/1 F#5/1 A5/1 | G5/1 F#5/1 C#5/1 | B4/1 C#5/1 D5/1 | A4/3 | F#4/12'.replace('F#4/12', 'F#4/3 | F#4/3 | F#4/3 | F#4/3') + \
        ' | r/1 F#5/1 A5/1 | G5/1 F#5/1 C#5/1 | B4/1 C#5/1 D5/1 | A4/3 | C#5/3 | F#5/3 | E4/3 | E4/3 | E4/3 | A4/1 B4/1 C5/1 | E5/1 D5/1 B4/1 | D5/1 C5/1 B4/1 | D5/3 | D5/2 D5/1 | E5/1 F5/1 G5/1 | A5/1 C5/1 D5/1 | E5/1 D5/1 B4/1 | D5/3 | D5/2 D5/1 | G5/3 | F#5/3 | B4/1 A4/1 B4/1 | C#5/1 D5/1 E5/1 | C#5/1 D5/1 E5/1 | F#4/3 | C5/3 | D5/3'
    a, b = 'r/1 B3+D4+F#4/2', 'r/1 A3+C#4+F#4/2'
    ac = ' | '.join([a, b] * 8 + [b, a, 'r/1 G3+B3/2', 'r/1 B3+D4+G4/2', 'r/1 F3+A3+D4/2', 'r/1 A3+C4+E4/2', 'r/1 G3+B3+E4/2', 'r/1 D3+G3+B3+E4/2', 'r/1 C3+E3+A3+D4/2', 'r/1 C3+F#3+A3+D4/2', 'r/1 A3+C4+F4/2', 'r/1 A3+C4+E4/2', 'r/1 D3+G3+B3+E4/2', 'r/1 C3+E3+A3+D4/2', 'r/1 C3+F#3+A3+D4/2',
                     'r/1 B3+E4+G4/2', 'r/1 A3+C#4+F#4/2', 'r/1 B3+D4+F#4/2', 'r/1 C#4+E4+A4/2', 'r/1 A3+C#4+F#4+A4/2', 'r/1 A3+D4/1 B3+D4+G4/1', 'r/1 C4+E4+A4/2', 'r/1 D4+F#4+A4/2'])
    ba = ' | '.join(x + '/3' for x in ['G2', 'D2'] * 8 + ['F#2', 'B1', 'E2', 'E2', 'D2', 'A1'] + ['D2'] * 9 + ['E2', 'F#2', 'B1', 'E2', 'E2', 'E2', 'A1', 'D2'])
    ch = [(7, 0), (2, 0)] * 8 + [(6, 1), (11, 1), (4, 1), (7, 0), (2, 1), (9, 1), (4, 1), (4, 1), (9, 1), (2, 0), (5, 0), (9, 1), (4, 1), (9, 1), (2, 0), (4, 1), (6, 1), (11, 1), (9, 0), (6, 1), (7, 0), (9, 1), (2, 0)]
    return dict(pulso=3, compases=39, mel=voz(m, 3), ac=voz(ac, 3), ba=voz(ba, 3), acordes=[[i, *c] for i, c in enumerate(ch)])

# ------------------------------------------------------------ Grieg: En la gruta del rey de la montaña (4/4, si menor)
def gruta():
    a = 'B1/.5 C#2/.5 D2/.5 E2/.5 F#2/.5 D2/.5 F#2/1 | F2/.5 C#2/.5 F2/1 E2/.5 C2/.5 E2/1 | B1/.5 C#2/.5 D2/.5 E2/.5 F#2/.5 D2/.5 F#2/.5 B2/.5 | A2/.5 F#2/.5 D2/.5 F#2/.5 A2/2'
    b = 'F#2/.5 G#2/.5 A#2/.5 B2/.5 C#3/.5 A#2/.5 C#3/1 | D3/.5 A#2/.5 D3/1 C#3/.5 A#2/.5 C#3/1 | F#2/.5 G#2/.5 A#2/.5 B2/.5 C#3/.5 A#2/.5 C#3/1 | D3/.5 A#2/.5 D3/1 C#3/2'
    A, B = [voz(x, 4) for x in (a, b)]; forma = 'AABBAAAA'; mel = []; ba = []; ac = []; ch = []
    for k, x in enumerate(forma):
        mel += [(t + k * 16, d, n) for t, d, n in (A if x == 'A' else B)]
        for c in range(4):
            r = ('B1', 'F#1', 'B3+D4+F#4') if x == 'A' and c < 3 else ('D2', 'A1', 'A3+D4+F#4') if x == 'A' else ('F#1', 'C#2', 'A#3+C#4+F#4'); t = k * 16 + c * 4
            if x == 'A' and c == 1: r2 = [('B1', 'F#1', 'B3+C#4+F4'), ('B1', 'F#1', 'B3+C4+E4')]
            elif x == 'B' and c in (1, 3): r2 = [('F#1', 'C#2', 'A#3+D4+F#4'), ('F#1', 'C#2', 'A#3+C#4+F#4')]
            else: r2 = [r, r]
            for h, (p, q, s) in enumerate(r2): ba += [(t + 2 * h, 1, [midi(p)]), (t + 2 * h + 1, 1, [midi(q)])]; ac += [(t + 2 * h + 1, 1, [midi(z) for z in s.split('+')])]
            ch.append([k * 4 + c, *((11, 1) if x == 'A' and c < 3 else (2, 0) if x == 'A' else (6, 0))])
    return dict(pulso=4, compases=32, mel=mel, ba=ba, ac=ac, forma=forma, acordes=ch)

# ------------------------------------------------------------ Greensleeves (6/8, la menor). Un pulso = una corchea
def greensleeves():
    a = 'C5/2 D5/1 E5/1.5 F#5/.5 E5/1 | D5/2 B4/1 G4/1.5 A4/.5 B4/1 | C5/2 A4/1 A4/1.5 G#4/.5 A4/1 | B4/2 G#4/1 E4/2 A4/1 | C5/2 D5/1 E5/1.5 F#5/.5 E5/1 | D5/2 B4/1 G4/1.5 A4/.5 B4/1 | C5/1.5 B4/.5 A4/1 G#4/1.5 F#4/.5 G#4/1 | A4/5 '
    b = 'G5/3 G5/1.5 F#5/.5 E5/1 | D5/2 B4/1 G4/1.5 A4/.5 B4/1 | C5/2 A4/1 A4/1.5 G#4/.5 A4/1 | B4/2 G#4/1 E4/3 | G5/3 G5/1.5 F#5/.5 E5/1 | D5/2 B4/1 G4/1.5 A4/.5 B4/1 | C5/1.5 B4/.5 A4/1 G#4/1.5 F#4/.5 G#4/1 | '
    m = a + 'A4/1 | ' + a + 'r/1 | ' + b + 'A4/6 | ' + b + 'A4/5 A4/1'
    A = 'Am C|G Em|Am F|E E|Am C|G Em|Am E|Am Am'.split('|'); B = 'C C|G Em|Am F|E E|C C|G Em|Am E|Am Am'.split('|')
    C = {'Am': ('A2', [9, 0, 4], 1), 'C': ('C3', [0, 4, 7], 0), 'G': ('G2', [7, 11, 2], 0), 'Em': ('E2', [4, 7, 11], 1), 'F': ('F2', [5, 9, 0], 0), 'E': ('E2', [4, 8, 11], 0)}
    ch = [k for c in (A + A + B + B) for k in c.split()]; ba = [(i * 3, 3, [midi(C[k][0])]) for i, k in enumerate(ch)]
    ac = [(i * 3, 3, [min((p + 12 * o for o in range(3, 8)), key=lambda q: abs(q - z)) for p, z in zip(sorted(C[k][1], key=lambda p: (p - 7) % 12), (57, 60, 65))]) for i, k in enumerate(ch)]
    return dict(pulso=6, compases=32, mel=voz(m, 6), ba=ba, ac=ac, acordes=[[i / 2, midi(C[k][0]) % 12, C[k][2]] for i, k in enumerate(ch) if not i or ch[i - 1] != k])

# ------------------------------------------------------------ Debussy: Arabesque nº 1 (4/4, mi mayor)
def arabesca():
    m = '''r/4 | r/4 | r/1 C#5/1 F#5/1 C#5/1 | C#5/1 C#5/1 F#5/1 A5/1 | A5/3 A5/1/3 G#5/1/3 F#5/1/3
      | r/1 E5/1/3 F#5/1/3 C#5/1/3 E5/1/3 B4/1/3 C#5/1/3 G#4/1/3 B4/1/3 F#4/1/3 | G#4/1/3 E4/1/3 G#4/1/3 D#4/2 C#4/1 | B3/.5 r/.5 E5/1/3 F#5/1/3 C#5/1/3 E5/1/3 B4/1/3 C#5/1/3 G#4/1/3 B4/1/3 F#4/1/3 | G#4/1/3 E4/1/3 G#4/1/3 D#4/2 C#4/1
      | B3/1/3 A3/1/3 B3/1/3 C#4/1.5 E4/.5 D#4/.5 E4/.5 | C#4/1 G#4/2 E4/1 | D#4/1/3 C#4/1/3 D#4/1/3 E4/1.5 G#4/.5 F#4/.5 G#4/.5 | E4/1 C#5/2 A#4/1/3 C#5/1/3 A#4/1/3 | G#4/1 E5/2 C#5/1/3 E5/1/3 C#5/1/3 | G#5/1.5 F#5/.5 G#5/1.5 F#5/.5 | G#5/1.5 F#5/.5 G#5/.5 F#5/1 G#5/.5
      | A5/2 G#5/2 | F#5/2 E5/2 | D#5/2 E5/1 G#5/.5 B5/.5 | D#5/2.5 C#5/.5 E5/.5 G#5/.5 | B4/2.5 A4/.5 C#5/.5 E5/.5 | G#4/2 r/1/3 A4/1/3 C#5/1/3 E5/1/3 G#5/1/3 F#5/1/3 | D#5/1 G#4/1 r/.5 F#4/.5 A4/.5 C#5/.5 | E4/2 r/1/3 F#4/1/3 A4/1/3 C#5/1/3 E5/1/3 D5/1/3 | G#4/1 F#4/2 D4/1 | C#4/4'''
    t = '1/3'; c1 = 'C#4 E4 A4 C#5 E5 F#5 G#5 D#5 B4 G#4 D#4 B3 | A3 C#4 F#4 A4 C#5 D#5 E5 B4 G#4 E4 B3 G#3'
    ar = fig(c1 + ' | F#3 A3 C#4 C#5 F#4 A4 E3 A3 C#4 C#5 F#4 A4 | D#3 A3 C#4 C#5 F#4 A4 C#3 A3 E4 A5 A4 C#5 | B2 F#3 A3 C#4 D#4 F#4 A4 C#5 D#5 C#5 B4 A4', t, 4)
    x, y = 'E2 B2 E3 G#3 B3 G#3 E3 B2', 'E2 C#3 E3 G#3 C#4 G#3 E3 B2'
    ar += fig(' | '.join([x, y, x, y, 'F#2 C#3 E3 F#3 A3 F#3 E3 C#3', 'G#2 C#3 E3 G#3 B3 G#3 E3 C#3', 'A2 E3 F#3 A3 C#4 A3 F#3 E3', 'A#2 E3 G#3 C#4 C#3 F#3 A#3 E4', 'E3 A#3 C#4 G#4 F#3 C#4 E4 A#4', 'A#3 E4 G#4 C#5 C#4 F#4 A#4 E5', 'A#3 E4 G#4 C#5 C#4 F#4 A#4 E5']), '.5', 4, 5)
    ar += fig(c1 + ' | ' + ' | '.join(['G3 C#4 D#4 A#4 D#4 C#4 G#3 C#4 E4 B4 E4 C#4', 'G3 C#4 D#4 A#4 D#4 C#4 E3 A3 C#4 G#4 C#4 A3', 'D#3 A3 B3 F#4 B3 A3 C#3 F#3 A3 E4 A3 F#3', 'C3 F#3 G#3 D#4 G#3 F#3 C#3 F#3 A3 E4 A3 F#3', 'C3 F#3 G#3 D#4 G#3 F#3 B2 F#3 A3 D4 A3 F#3', 'B2 E3 G#3 D4 G#3 E3 B2 F#3 A3 D4 A3 F#3', 'B2 E3 G#3 D4 G#3 E3 E2 B2 E3 F#3 G#3 B3', 'A1 A2 E3 G3 A3 B3 A3 E3 G3 A3 B3 A3']), t, 4, 16)
    ba = voz(' | '.join(['A2/2 G#2/2', 'F#2/2 E2/2', 'F#2/2 E2/2', 'D#2/2 C#2/2', 'B1/4', 'E2/4', 'E2/4', 'E2/4', 'E2/4', 'F#2/4', 'G#2/4', 'A2/4', 'A#2/2 C#2/2', 'E2/2 F#2/2', 'A#2/2 C#3/2', 'A#2/2 C#3/2', 'A2/2 G#2/2', 'F#2/2 E2/2', 'G2/2 G#2/2', 'G2/2 E2/2', 'D#2/2 C#2/2', 'C2/2 C#2/2', 'C2/2 B1/2', 'B1/4', 'B1/2 E2/2', 'A1/4']), 4)
    ac = voz(' | '.join(['C#4+E4+A4/2 D#4+G#4+B4/2', 'C#4+F#4+A4/2 B3+E4+G#4/2', 'C#4+F#4+A4/2 C#4+E4+A4/2', 'A3+D#4+F#4/2 A3+C#4+E4/2', 'A3+D#4+F#4/4', 'G#3+B3+E4/4', 'G#3+C#4+E4/4', 'G#3+B3+E4/4', 'G#3+C#4+E4/4', 'A3+C#4+E4/4', 'G#3+C#4+E4/4', 'A3+C#4+E4/4', 'G#3+C#4+E4/2 A#3+C#4+F#4/2', 'G#3+C#4+E4/2 A#3+C#4+F#4/2', 'G#3+C#4+E4/2 A#3+C#4+F#4/2', 'G#3+C#4+E4/2 A#3+C#4+F#4/2',
                         'C#4+E4+A4/2 D#4+G#4+B4/2', 'C#4+F#4+A4/2 B3+E4+G#4/2', 'A#3+C#4+D#4/2 B3+C#4+E4/2', 'A#3+C#4+D#4/2 A3+C#4+E4/2', 'A3+B3+F#4/2 A3+C#4+E4/2', 'G#3+D#4+F#4/2 A3+C#4+E4/2', 'G#3+D#4+F#4/2 A3+D4+F#4/2', 'G#3+D4+E4/2 A3+D4+F#4/2', 'G#3+D4+E4/2 G#3+B3+E4/2', 'G3+A3+C#4/4']), 4)
    ch = [[0, 9, 0], [.5, 8, 1], [1, 6, 1], [1.5, 4, 0], [2, 6, 1], [2.5, 9, 0], [3, 11, 0], [3.5, 9, 0], [4, 11, 0], [5, 4, 0], [6, 1, 1], [7, 4, 0], [8, 1, 1], [9, 6, 1], [10, 1, 1], [11, 6, 1], [12, 1, 1], [12.5, 6, 0], [13, 1, 1], [13.5, 6, 0], [14, 1, 1], [14.5, 6, 0], [15, 1, 1], [15.5, 6, 0], [16, 9, 0], [16.5, 8, 1], [17, 6, 1], [17.5, 4, 0], [18, 1, 1], [19, 9, 0], [20, 11, 0], [20.5, 6, 1], [21, 8, 0], [21.5, 6, 1], [22, 8, 0], [22.5, 2, 0], [23, 4, 0], [23.5, 2, 0], [24, 4, 0], [25, 9, 0]]
    return dict(pulso=4, compases=26, mel=voz(m, 4), ar=ar, ba=ba, ac=ac, acordes=ch)

# ------------------------------------------------------------ Beethoven: Claro de luna, I (do # menor). Un compás aquí = medio compás suyo
def luna():
    m = 'r/4 | r/4 | r/4 | r/4 | r/3 G#4/.75 G#4/.25 | G#4/3 G#4/.75 G#4/.25 | G#4/2 A4/2 | G#4/2 F#4/1 B4/1 | E4/2 r/2 | r/3 G4/.75 G4/.25 | G4/3 G4/.75 G4/.25 | G4/3 F#4/1 | F#4/2 G4/1 E4/1 | F#4/2 F#4/2 | B3/1 r/2 B4/1 | C5/3 A#4/1 | B4/3 B4/1 | C5/3 A#4/1 | B4/2 B4/2 | B4/2 A4/2 | G4/2 F#4/2 | C#4/2 C#4/1 C#4/1 | F#3/1 r/2 C#5/.75 C#5/.25 | C#5/3 C#5/.75 C#5/.25 | C#5/2 C5/1 C#5/1 | D#5/3 D#5/1 | E5/2 D#5/1 C#5/1 | C5/4'
    ar = '''G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 | G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 | A3 C#4 E4 A3 C#4 E4 A3 D4 F#4 A3 D4 F#4 | G#3 C4 F#4 G#3 C#4 E4 G#3 C#4 D#4 F#3 C4 D#4
      | E3 G#3 C#4 G#3 C#4 E4 G#3 C#4 E4 G#3 C#4 E4 | G#3 D#4 F#4 G#3 D#4 F#4 G#3 D#4 F#4 G#3 D#4 F#4 | G#3 C#4 E4 G#3 C#4 E4 A3 C#4 F#4 A3 C#4 F#4 | G#3 B3 E4 G#3 B3 E4 A3 B3 D#4 A3 B3 D#4 | G#3 B3 E4 G#3 B3 E4 G#3 B3 E4 G#3 B3 E4
      | G3 B3 E4 G3 B3 E4 G3 B3 E4 G3 B3 E4 | G3 B3 F4 G3 B3 F4 G3 B3 F4 G3 B3 F4 | G3 C4 E4 G3 B3 E4 G3 C#4 E4 F#3 C#4 E4 | F#3 B3 D4 F#3 B3 D4 G3 B3 C#4 E3 B3 C#4 | F#3 B3 D4 F#3 B3 D4 F#3 A#3 C#4 F#3 A#3 C#4 | B3 D4 F#4 B3 D4 F#4 B3 D#4 F#4 B3 D#4 F#4
      | B3 E4 G4 B3 E4 G4 B3 E4 G4 B3 E4 G4 | B3 D#4 F#4 B3 D#4 F#4 B3 D#4 F#4 B3 D#4 F#4 | B3 E4 G4 B3 E4 G4 B3 E4 G4 B3 E4 G4 | B3 D#4 F#4 B3 D#4 F#4 B3 D4 F4 B3 D4 F4 | B3 C#4 G#4 B3 C#4 G#4 A3 C#4 F#4 A3 C#4 F#4 | G3 B3 D4 G3 B3 D4 F#3 A3 D#4 F#3 A3 D#4
      | C#3 F#3 A3 C#3 F#3 A3 C#3 F#3 G#3 C#3 F3 G#3 | F#3 A3 C#4 A3 C#4 F#4 C#4 F#4 A4 C#4 F#4 A4 | C#4 G#4 B4 C#4 G#4 B4 C#4 G#4 B4 C#4 G#4 B4 | C#4 F#4 A4 C#4 F#4 A4 C4 F#4 A4 C#4 F#4 A4 | D#4 F#4 G#4 D#4 F#4 G#4 D#4 F#4 G#4 D#4 F#4 G#4 | E4 G#4 C#5 E4 G#4 C#5 D#4 F#4 A4 C#4 E4 A#4 | C4 D#4 G#4 C4 D#4 A4 C4 D#4 F#4 C4 D#4 G#4'''
    ba = 'C#2/4 | B1/4 | A1/2 F#1/2 | G#1/2 G#1/2 | C#2/4 | C2/4 | C#2/2 F#1/2 | B1/2 B1/2 | E2/4 | E2/4 | D2/4 | C2/1 B1/1 A#1/2 | B1/2 E2/1 G2/1 | F#2/2 F#1/2 | B1/4 | B1/1 E2/1 G2/1 E2/1 | B1/4 | B1/1 E2/1 G2/1 E2/1 | B1/2 G#1/2 | F1/2 F#1/2 | B1/2 C2/2 | C#2/2 C#2/2 | F#1/4 | F1/4 | F#1/2 D#2/1 C#2/1 | C2/3 C2/1 | C#2/2 F#1/1 G1/1 | G#1/4'
    ch = [[0, 1, 1], [2, 9, 0], [2.5, 2, 0], [3, 8, 0], [4, 1, 1], [5, 8, 0], [6, 1, 1], [6.5, 6, 1], [7, 4, 0], [7.5, 11, 0], [8, 4, 0], [9, 4, 1], [10, 7, 0], [11, 0, 0], [12, 11, 1], [13, 11, 1], [13.5, 6, 0], [14, 11, 1], [14.5, 11, 0], [15, 4, 1], [16, 11, 0], [17, 4, 1], [18, 11, 0], [19, 1, 0], [19.5, 6, 1], [20, 11, 1], [21, 6, 1], [21.5, 1, 0], [22, 6, 1], [23, 1, 0], [24, 6, 1], [25, 8, 0], [26, 1, 1], [27, 8, 0]]
    ar = fig(ar, '1/3', 4); ac = []
    for c in range(28):   # el colchón: las tres notas de cada mitad del compás
        for h in (0, 2): ac.append((c * 4 + h, 2, sorted({n for t, d, [n] in ar if c * 4 + h - 1e-6 <= t < c * 4 + h + 0.99})))
    return dict(pulso=4, compases=28, mel=voz(m, 4), ar=ar, ba=voz(ba, 4), ac=ac, acordes=ch)

# ------------------------------------------------------------ Leontóvich: Shchedryk (3/4, sol menor): cuatro notas que no paran, y todo cambia alrededor
def shchedryk():
    o = 'A#4/1 A4/.5 A#4/.5 G4/1'; o3 = 'D5/1 C5/.5 D5/.5 A#4/1'; alto = 'G5/1 F5/.5 G5/.5 D#5/1'
    mel = voz(' | '.join([o] * 20 + [o3] * 8 + [alto] * 4 + [o] * 16), 3)
    # segunda voz y bajos, por compases
    v = ['r/3'] * 4 + ['G4/3', 'F4/3', 'D#4/3', 'D4/3'] * 2 + ['G4/3', 'A#4/3', 'C5/3', 'A#4/3', 'G4/3', 'F4/3', 'D#4/3', 'D4/3'] + ['F4/3', 'D4/3', 'G4/3', 'A#4/3', 'F4/3', 'D4/3', 'G4/3', 'F#4/3'] + ['C5/3', 'A#4/3', 'C5/3', 'A4/3'] + ['G4/3', 'F4/3', 'D#4/3', 'D4/3'] * 2 + ['G4/3', 'D#4/3', 'D4/3', 'D4/3'] + ['r/3'] * 4
    A = {'g': ('G2', 'D3+G3+A#3', 1), 'gF': ('F2', 'D3+G3+A#3', 1), 'Eb': ('D#2', 'D#3+G3+A#3', 0), 'gD': ('D2', 'D3+G3+A#3', 1), 'c': ('C2', 'D#3+G3+C4', 1), 'Bb': ('A#1', 'D3+F3+A#3', 0), 'BbF': ('F2', 'D3+F3+A#3', 0), 'Dau': ('D2', 'D3+F#3+A#3', 0), 'Adis': ('A1', 'D#3+G3+C4', 1)}
    s = ['g'] * 4 + 'g gF Eb gD g gF Eb gD g Eb c gD g Bb Eb gD Bb BbF g gD Bb BbF g Dau c Eb c Adis g gF Eb gD g gF Eb gD c c gD gD g g g g'.split()
    assert len(v) == len(s) == 48, (len(v), len(s))
    ac = [(i * 3, 3, [midi(z) for z in A[k][1].split('+')]) for i, k in enumerate(s)]; ba = [(i * 3, 3, [midi(A[k][0])]) for i, k in enumerate(s)]
    raiz = {'g': 7, 'gF': 7, 'Eb': 3, 'gD': 7, 'c': 0, 'Dau': 2, 'Bb': 10, 'BbF': 10, 'Adis': 0}
    return dict(pulso=3, compases=48, mel=mel, v2=voz(' | '.join(v), 3), ac=ac, ba=ba, acordes=[[i, raiz[k], A[k][2]] for i, k in enumerate(s) if not i or raiz[s[i - 1]] != raiz[k]])

# ------------------------------------------------------------ Satie: Gnossienne nº 1 (fa menor). Los mordentes van como notas muy cortas antes del pulso
def gnossienne():
    def g(s, desde):   # «C5>B4/2»: mordente C5 y luego B4
        out = []
        for t, d, n in voz(re.sub(r'(\S+)>(\S+)/', r'\2+\1/', s), 4, desde): out.append((t, d, n[:1])); len(n) > 1 and out.append((t - 0.14, 0.16, n[1:]))
        return out
    t1 = 'r/1 C5/.5 D#5/.5 D5/1 C5/1 | C5>B4/2 C5>B4/2 | r/1 C5/.5 D#5/.5 D5/1 C5/1 | E5>F5/2 E5>F5/2 | r/1 C5/.5 D#5/.5 D5/1 C5/1 | C5>B4/2 G#4>G4/2 | F4>G4/1 F4>G4/2.5 r/.5 | G#4>G4/1 G4>F4/3 | F4/4'
    t2 = 'G#4>A#4/2 G#4>G4/2 | G#4>A#4/2 G#4>G4/2 | G#4>G4/1 G4>F4/3 | F4/4'
    t3 = 'r/.5 C5/.5 D5/.5 E5/.5 F5/.5 G5/.5 B5/.5 G5/.5 | F5/1 G5>F5/3 | G5>F5/2 F5>E5/2 | C#5>C5/2 C5>B4/2 | G#4>G4/1 G4>F4/3 | F4/4'
    t4 = 'r/1 C5/.5 D#5/.5 D5/1 C5/1 | C5>B4/4 | r/1 C5/.5 D#5/.5 D5/1 C5/1 | E5>F5/4'
    f, c, b = ('F2', 'G#3+C4+F4'), ('C2', 'D#3+G3+C4'), ('A#1', 'F3+A#3+C#4'); s = [f] * 6 + [c, f, f] + [b, b, f, f] + [f] * 6 + [b, b, f, f] + [f] * 4
    ba = [(i * 4, 4, [midi(x[0])]) for i, x in enumerate(s)]; ac = [q for i, x in enumerate(s) for q in ((i * 4 + 1, 2, [midi(z) for z in x[1].split('+')]), (i * 4 + 3, 1, [midi(z) for z in x[1].split('+')]))]
    return dict(pulso=4, compases=27, mel=g(t1, 0) + g(t2, 9) + g(t3, 13) + g(t2, 19) + g(t4, 23), ba=ba, ac=ac, acordes=[[0, 5, 1], [6, 0, 1], [7, 5, 1], [9, 10, 1], [11, 5, 1], [19, 10, 1], [21, 5, 1]])

# ------------------------------------------------------------ Dvořák: Largo de la Sinfonía del Nuevo Mundo (4/4, re bemol mayor)
def largo():
    m = 'r/4 | r/4 | r/4 | r/4 | F4/1.5 F4/.5 F4/2 | F4/.5 D#4/.5 F4/3'
    th = 'F4/.75 G#4/.25 G#4/1 F4/.75 D#4/.25 C#4/1 | D#4/.75 F4/.25 G#4/.75 F4/.25 D#4/2 | F4/.75 G#4/.25 G#4/1 F4/.75 D#4/.25 C#4/1 | D#4/.75 F4/.25 D#4/.75 C#4/.25 C#4/2'
    b = 'A#4/.75 C#5/.25 C#5/1 C5/.5 G#4/.5 A#4/1 | A#4/.5 C#5/.5 C5/.5 G#4/.5 A#4/2'; z = 'F4/.75 G#4/.25 G#4/1 C#5/.75 D#5/.25 F5/1 | D#5/.75 C#5/.25 D#5/.5 A#4/.5 C#5/2'
    mel = voz(' | '.join([th, b, b, th[:th.index('|', th.index('|') + 1)], z]), 4, 6)
    met = voz('E2+B2+G#3+B3+E4/2 D2+A#2+F3+A#3+F4/2 | E2+B2+G#3+B3+E4/2 C#2+C#3+F3+C#4+F4/2 | A1+C#3+E3+A3+E4/2 F#2+C#3+A3+C#4+F#4/2 | C#2+F3+G#3+C#4+G#4/4', 4)
    a5 = 'F3+G#3+C#4/2 F3+G#3+C#4/2 | D#3+G#3+C4/1 F3+G#3+C#4/3'; ac = voz(a5 + ' | F3+G#3+C#4/4 | F#3+G#3+C4/4 | F3+G#3+C#4/2 F3+A3+C#4/2 | F#3+A#3+C#4/1 F#3+G#3+C4/1 F3+G#3+C#4/2 | F#3+A#3+C#4/2 F#3+G#3+C#4/2 | F#3+A#3+C#4/4 | F#3+A#3+C#4/2 F#3+G#3+C#4/2 | F#3+A#3+C#4/4 | F3+G#3+C#4/4 | F#3+G#3+C4/4 | F3+C4/1 F#3+A#3/1 F3+G#3+C#4/2 | F#3+A#3+C#4/1 F#3+G#3+C4/1 F3+G#3+C#4/2', 4, 4)
    ba = voz('C#2/4 | G#1/1 C#2/3 | C#2/4 | G#1/4 | C#2/2 F2/2 | F#2/1 G#1/1 C#2/2 | F#1/4 | F#1/4 | F#1/4 | F#1/4 | C#2/4 | G#1/4 | C#2/1 C2/1 A#1/1 G#1/1 | F#1/1 G#1/1 C#2/2', 4, 4)
    eco = voz('F4/.75 G#4/.25 G#4/1 C#5/.75 D#5/.25 F5/1 | D#5/.75 C#5/.25 D#5/.5 A#4/.5 C#5/2', 4, 18); ac += voz('F3+C4/1 F#3+A#3/1 F3+G#3+C#4/2 | F#3+A#3+C#4/1 F#3+G#3+C4/1 F3+G#3+C#4/2', 4, 18); ba += voz('C#2/1 C2/1 A#1/1 G#1/1 | F#1/1 G#1/1 C#2/2', 4, 18)
    ch = [[0, 4, 0], [.5, 10, 0], [1, 4, 0], [1.5, 1, 0], [2, 9, 0], [2.5, 6, 1], [3, 1, 0], [7, 8, 0], [8, 1, 0], [9, 6, 0], [9.5, 1, 0], [10, 6, 0], [14, 1, 0], [15, 8, 0], [16, 1, 0], [17, 6, 0], [17.5, 1, 0], [19, 6, 0], [19.5, 1, 0]]
    return dict(pulso=4, compases=20, intro=voz(m, 4), mel=mel, eco=eco, metal=met, ac=ac, ba=ba, acordes=ch)

# ------------------------------------------------------------ Fauré: Pavana (4/4, fa # menor)
def pavana():
    m = '''r/4 | F#4/1.75 G#4/.25 A4/1.75 B4/.25 | A4/.5 G#4/.5 A4/.5 F#4/.5 G#4/1.75 A4/.25 | G#4/.5 F#4/.5 G#4/.5 E4/.5 F#4/1.5 F4/.5 | C#4/4 | C#5/1.75 D5/.25 E5/1.75 F#5/.25 | E5/.5 D5/.5 E5/.5 C#5/.5 D5/1.75 E5/.25 | D5/.5 C#5/.5 D5/.5 B4/.5 C#5/1.5 C5/.5 | C#5/3 r/1
      | F#4/1.75 G#4/.25 A4/1.75 B4/.25 | A4/.5 G#4/.5 A4/.5 F#4/.5 G#4/1.75 A4/.25 | G#4/.5 F#4/.5 G#4/.5 E4/.5 F#4/1.5 F4/.5 | C#4/4 | A4/1.75 B4/.25 C#5/1.75 D5/.25 | C#5/.5 B4/.5 C#5/.5 A4/.5 B4/1.75 C#5/.25 | A4/.5 G#4/.5 A4/.5 F#4/.5 F#4/1 F4/1 | F#4/3 r/1
      | C#5/1.75 D#5/.25 F5/1 D#5/1/3 F5/1/3 F#5/1/3 | G#5/.5 F#5/.5 A5/.5 G#5/.5 F5/1.5 D#5/.5 | C#5/1.75 D#5/.25 E5/1 D#5/1/3 E5/1/3 F#5/1/3 | G#5/.5 F#5/.5 A5/.5 G#5/.5 E5/1.5 D#5/.5 | C#5/1 C5/1/3 C#5/1/3 D#5/1/3 E5/1.5 D#5/.5 | C#5/1 C5/1/3 C#5/1/3 D#5/1/3 E5/1.5 D#5/.5 | G#5/3 F#5/1/3 G#5/1/3 F#5/1/3 | F5/4'''
    g = '''F#2 A2 C#3 A2 F#2 A2 C#3 A2 | F#2 A2 C#3 A2 D2 C#3 F#3 C#3 | E2 B2 E3 B2 C#2 B2 E3 B2 | D2 A2 D3 A2 B1 A2 D3 A2 | C#2 G#2 F3 G#2 B1 G#2 F3 G#2 | A1 F#3 C#3 F#3 F#1 C#3 A2 C#3 | B1 F#3 A2 F#3 E2 B2 G3 B2 | A1 E3 G2 E3 D2 F#3 G#2 F#3 | C#2 G#2 C#3 D3 B2 C#3 A2 G#2
      | F#2 A2 C#3 A2 D2 C#3 F#3 C#3 | E2 B2 E3 B2 C#2 B2 E3 B2 | D2 A2 D3 A2 B1 A2 D3 A2 | C#2 G#2 F3 G#2 B1 G#2 F3 G#2 | A1 C#3 A2 C#3 G1 E3 A2 E3 | F#1 E3 A2 D3 E2 D3 G#2 C#3 | D2 C#3 F#3 B2 C#2 B2 C#3 B2 | F#1 C#2 F#2 A2 G#2 F#2 E2 D2
      | C#2 F2 G#2 F2 B1 G#2 C#3 G#2 | A1 C#3 F#2 C#3 G#1 C3 F#2 C3 | C#2 E2 G#2 E2 G#1 E2 B2 E2 | A1 E2 C#3 E2 B1 A2 B2 A2 | G#1 E2 G#2 E2 B1 A2 B2 A2 | G#1 E2 G#2 E2 B1 A2 B2 A2 | E2 B2 E3 B2 D2 F#2 B2 F#2 | C#2 G#2 A2 F#2 G#2 B2 C#3 A2'''
    ar = fig(g, '.5', 4); ba = [(c * 4 + h, 2, [min(n for t, d, [n] in ar if c * 4 + h - 1e-6 <= t < c * 4 + h + 0.4)]) for c in range(25) for h in (0, 2)]
    ch = [[0, 6, 1], [1.5, 2, 0], [2, 4, 0], [2.5, 1, 1], [3, 2, 0], [3.5, 11, 1], [4, 1, 0], [5, 6, 1], [6, 11, 1], [6.5, 4, 1], [7, 9, 0], [7.5, 2, 0], [8, 1, 1], [9, 6, 1], [9.5, 2, 0], [10, 4, 0], [10.5, 1, 1], [11, 2, 0], [11.5, 11, 1], [12, 1, 0], [13, 9, 0], [14, 6, 1], [14.5, 4, 0], [15, 11, 1], [15.5, 1, 0], [16, 6, 1], [17, 1, 0], [18, 6, 1], [18.5, 8, 0], [19, 1, 1], [19.5, 4, 0], [20, 9, 0], [20.5, 11, 0], [21, 4, 0], [21.5, 11, 0], [22, 4, 0], [22.5, 11, 0], [23, 4, 0], [23.5, 11, 1], [24, 1, 0]]
    ac = []
    for i, (t, r, mn) in enumerate(ch):
        fin = ch[i + 1][0] if i + 1 < len(ch) else 25; pcs = [r, r + (3 if mn else 4), r + 7]; ac.append((t * 4, (fin - t) * 4, sorted(min((p + 12 * o for o in range(2, 7)), key=lambda q: abs(q - z)) for p, z in zip(pcs, (54, 57, 61)))))
    return dict(pulso=4, compases=25, mel=voz(m, 4), ar=ar, ba=ba, ac=ac, acordes=ch)

# bpm de cada versión: tranquila, tensa y desesperada
TEMAS = dict(biblioteca=(gymnopedie, (74,)), caperucita=(gruta, (104, 132, 172)), isla=(greensleeves, (156, 192, 246)), alicia=(arabesca, (84, 104, 134)), leguas=(luna, (62, 78, 106)), nieves=(shchedryk, (126, 156, 196)), noches=(gnossienne, (74, 92, 124)), oz=(largo, (60, 76, 102)), polilla=(pavana, (72, 88, 116)))
