"""Orquesta los temas y los graba con instrumentos muestreados (FluidR3 GM, licencia MIT) usando FluidSynth.

    apt install fluidsynth fluid-soundfont-gm ffmpeg && pip install mido numpy scipy soundfile pyloudnorm
    python componer.py [tema ...]

De cada tema salen tres grabaciones con los mismos compases: 0 tranquila, 1 tensa, 2 desesperada.
El juego salta de una a otra en la barra de compás. Cada archivo trae un poco de música antes y después del bucle,
con la costura fundida, para que no se note aunque el navegador añada unos milisegundos al abrir el MP3.
También graba los remates de ganar y perder y «toques.mp3», las notas sueltas con las que se tocan los efectos.
"""
import json, os, random, re, subprocess, sys, tempfile
import mido, numpy as np, pyloudnorm, soundfile as sf
from scipy.signal import butter, sosfilt
from temas import TEMAS, REMATES

AQUI = os.path.dirname(os.path.abspath(__file__)); SALIDA = os.path.join(AQUI, '..', 'audio')
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; SR = 44100; TPB = 480; PRE = 0.4
VEL = [1.0, 1.16, 1.4]; SUBE = [0, 0, 1]; LUFS = [-25.0, -23.5, -21.5]   # tempo, transporte y sonoridad de cada versión
OCT = dict(trompa=-1, clarinete=-1, oboe=-1, chelo=-1, marcato=-1)   # la melodía está escrita aguda: cada uno la toca en su registro
NOTA = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
TIPO = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10)}
# instrumento: programa GM, volumen, panorama, reverberación
ORQ = dict(celesta=(8, 92, 50, 70), glock=(9, 60, 80, 80), caja=(10, 100, 56, 74), vibrafono=(11, 92, 54, 80), cristal=(98, 40, 70, 90), arpa=(46, 88, 40, 66),
           cuerda=(49, 74, 64, 80), coro=(52, 52, 64, 96), tremolo=(44, 60, 74, 72), pizz=(45, 86, 76, 56), contrabajo=(43, 80, 84, 44), chelo=(42, 84, 78, 70), flauta=(73, 78, 48, 76),
           clarinete=(71, 78, 58, 70), oboe=(68, 70, 56, 74), fagot=(70, 88, 76, 60), trompa=(60, 74, 44, 88), timbal=(47, 74, 64, 70), organo=(19, 34, 64, 96), marcato=(48, 78, 60, 60), campana=(14, 44, 70, 96))
midi = lambda s: NOTA[s[0]] + s.count('#') - s[1:].count('b') + 12 * (int(s[-1]) + 1)
def acorde(s):
    m = re.match(r'([A-G][#b]?)(.*)$', s); return (NOTA[m[1][0]] + ('#' in m[1]) - ('b' in m[1])) % 12, TIPO[m[2]]

class Partitura:
    def __init__(self, tema, nivel, azar):
        self.t, self.n, self.az, self.ev = tema, nivel, azar, {}; self.u = tema.get('unidad', 1)
        self.C = tema['pulso'] * self.u; self.ac, self.mel = [], []   # (inicio, duración, raíz, tipo) · (inicio, duración, nota, sección, compás)
        c = 0
        for s in tema['forma'].split():
            A, M = tema['partes'][s]
            for a, m in zip(A.split('|'), M.split('|')):
                ks = a.split(); t0 = c * self.C
                for i, k in enumerate(ks): self.ac.append((t0 + i * self.C / len(ks), self.C / len(ks), *acorde(k)))
                x = 0
                for tok in m.split():
                    p, d = tok.split('/'); d = float(d) * self.u
                    if p != 'r': self.mel.append((t0 + x, d, midi(p), s, c))
                    x += d
                assert abs(x - self.C) < 1e-6, (s, m, x)
                c += 1
        self.compases = c; self.largo = c * self.C
    def pon(self, inst, t, d, nota, vel, suelta=0.0):
        """Una nota con pequeñas imprecisiones de mano humana."""
        seg = self.az.gauss(0, 0.007) * self.t['bpm'] * VEL[self.n] / 60
        self.ev.setdefault(inst, []).append((t + suelta + seg, max(0.06, d), int(nota), int(max(8, min(118, vel + self.az.gauss(0, 2.5))))))

    # ---- voces
    def frase(self, t):   # arco de cada frase de cuatro compases: crece y descansa
        k = (t % (4 * self.C)) / (4 * self.C); return 7 * np.sin(np.pi * min(1, k * 1.15)) - 2
    def melodia(self, inst, oct=0, vel=70, secciones=None, legato=0.97, bajo=None):
        for t, d, n, s, c in self.mel:
            if (secciones and s not in secciones): continue
            if n < 60: self.pon(bajo or 'fagot', t, d * 0.8, n, vel + 6 + self.frase(t)); continue
            self.pon(inst, t, d * legato, n + 12 * (oct + OCT.get(inst, 0)), vel + self.frase(t) + (3 if t % self.C == 0 else 0))
    def voces(self, centro=62, n=3):
        """Acordes enlazados: cada voz va a la nota del acorde más cercana."""
        prev = None
        for t, d, r, k in self.ac:
            pcs = [(r + x) % 12 for x in (k if len(k) <= n else (k[1], k[3], k[2])[:n])]
            pcs = (pcs + pcs)[:n]
            if prev is None: v = sorted(min((p + 12 * o for o in range(3, 8)), key=lambda q: abs(q - centro + 5 - i * 4)) for i, p in enumerate(pcs))
            else:
                mejor = None
                import itertools
                for perm in itertools.permutations(pcs):
                    q = [min((p + 12 * o for o in range(3, 8)), key=lambda z: abs(z - a) + 0.12 * abs(z - centro)) for p, a in zip(perm, prev)]
                    if len(set(q)) < n: continue
                    coste = sum(abs(a - b) for a, b in zip(q, prev))
                    if mejor is None or coste < mejor[0]: mejor = (coste, q)
                v = mejor[1] if mejor else prev
            prev = v; yield t, d, r, k, sorted(v)
    def fondo(self, inst, vel, centro=62, n=3):
        for t, d, r, k, v in self.voces(centro, n):
            for x in v: self.pon(inst, t, d * 1.04, x, vel + self.frase(t) * 0.6)
    def contracanto(self, inst, vel, centro=57):
        """Línea lenta de notas guía (terceras y séptimas), por grados cercanos."""
        p = centro
        for t, d, r, k in self.ac:
            op = [(r + x) % 12 + 12 * o for x in (k[1], k[-1], k[0]) for o in range(3, 6)]; p = min(op, key=lambda q: abs(q - p) + 0.3 * abs(q - centro) + (0.8 if q == p else 0)); self.pon(inst, t, d * 0.98, p, vel + self.frase(t))
    def arpegio(self, inst, vel, paso, base=48, dibujo=(0, 1, 2, 3, 4, 3, 2, 1)):
        for t, d, r, k in self.ac:
            b = base + (r - base) % 12; esc = [b + 12 * o + x for o in range(3) for x in k[:3]]; esc[1] = b + 7; esc[2] = b + 12; esc[3] = b + 12 + k[1]; esc[4] = b + 19; esc[5] = b + 24; esc[6] = b + 24 + k[1]
            i = 0; x = 0
            while x < d - 1e-6:
                self.pon(inst, t + x, paso * 2.4, esc[dibujo[i % len(dibujo)]], vel + self.frase(t + x) * 0.5 + (4 if i == 0 else 0)); x += paso; i += 1
    def bajo(self, inst, vel, golpes, oct=36):
        for t, d, r, k in self.ac:
            b = oct + (r - oct) % 12; b = b - 12 if b > oct + 8 else b
            for g, x, l in golpes:
                if g < d - 1e-6: self.pon(inst, t + g, l, b + x, vel + (5 if g == 0 else 0))
    def acordes(self, inst, vel, golpes, largo=0.3, centro=62):
        for t, d, r, k, v in self.voces(centro):
            for g in golpes:
                if g < d - 1e-6:
                    for j, x in enumerate(v): self.pon(inst, t + g, largo, x, vel + self.frase(t) * 0.4, j * 0.008)
    def ostinato(self, inst, vel, paso, centro=55):
        for t, d, r, k, v in self.voces(centro):
            i = 0; x = 0
            while x < d - 1e-6: self.pon(inst, t + x, paso * 0.72, v[(0, 1, 2, 1)[i % 4]], vel + (9 if i % 4 == 0 else 0) + self.frase(t)); x += paso; i += 1
    def percu(self, nota, vel, golpes, cada=1):
        for c in range(0, self.compases, cada):
            for g in golpes: self.pon('percusion', c * self.C + g, 0.2, nota, vel)
    def timbal(self, vel, golpes):
        for t, d, r, k in self.ac:
            b = 41 + (r - 41) % 12
            for g, x in golpes:
                if g < d - 1e-6: self.pon('timbal', t + g, 0.5, b + x - (12 if b + x > 53 else 0), vel)
    def glissando(self, vel=46):
        """Arpa que sube al final de cada ocho compases."""
        for c in range(7, self.compases, 8):
            t0, d, r, k = [a for a in self.ac if a[0] <= c * self.C + 1e-6][-1]; esc = [12 * o + (r + x) % 12 for o in range(4, 8) for x in sorted((r + y) % 12 - r for y in (*k[:3], 2 if k[1] == 4 else 10))]; esc = sorted(set(esc)); ini = c * self.C + self.C * 0.5; p = self.C * 0.5 / len(esc)
            for i, n in enumerate(esc): self.pon('arpa', ini + i * p, 1.2, n, vel + i * 0.8)

def orquestar(P):
    if P.t['estilo'] == 'remate':
        g = P.t['guia']; P.melodia(g, 0, 78); P.fondo('cuerda', 50 if g == 'celesta' else 38); P.bajo('contrabajo', 56, [(0, 0, 2.6)])
        if g == 'celesta': P.melodia('trompa', 0, 62); P.arpegio('arpa', 60, 0.25, 50, (0, 1, 2, 3, 4, 5, 6, 5)); P.melodia('glock', 0, 46); P.timbal(54, [(0, 0)]); P.percu(81, 40, (0,))
        else: P.arpegio('arpa', 40, 1, 45, (0, 2, 3)); P.contracanto('fagot', 52, 50)
        return
    T, n, C, u = P.t, P.n, P.C, P.u; g, s2, s3, f, e = T['guia'], T['segunda'], T['tercera'], T['fondo'], T['estilo']; m = C / 2
    ligada = {'flauta', 'clarinete', 'oboe', 'trompa', 'chelo'}
    if n == 0:   # tranquila: un solista, arpa y un colchón muy suave
        P.melodia(g, 0, 66, ('A', 'A2')); P.melodia(s2, 0, 60, ('B',)); P.fondo(f, 44); P.glissando(38)
        if g in ligada: P.melodia(s3 if s3 != 'arpa' else 'celesta', int(s3 in ('celesta', 'arpa')), 36, ('A2',))
    elif n == 1:   # tensa: entra la orquesta pequeña y el pulso
        P.melodia(g, 0, 72, ('A', 'A2')); P.melodia(s2, 0, 68, ('A2', 'B')); P.melodia(s3, int(s3 == 'celesta'), 44, ('B', 'A2')); P.fondo('cuerda', 52); P.contracanto('trompa' if g != 'trompa' else 'chelo', 54); P.glissando(46)
    else:   # desesperada: cuerdas en semicorcheas, trémolo, timbales; la melodía, en octavas
        P.melodia('marcato', 0, 78); P.melodia('flauta', 0, 62, bajo='trompa'); P.melodia('glock', 0, 44, ('A2', 'B')); P.fondo('tremolo', 66, 58); P.contracanto('trompa', 74, 55); P.ostinato('pizz', 64, 0.5 if C != 3 else 0.5); P.ostinato('marcato', 46, 0.25, 52)
    fuerza = (0, 8, 16)[n]
    if e == 'vals':
        P.bajo('contrabajo' if n == 0 else 'pizz', 54 + fuerza, [(0, 0, 1.4)] if n < 2 else [(0, 0, 0.6), (2, 7, 0.4)])
        P.arpegio('arpa', 46 + fuerza // 2, 0.5, dibujo=(0, 2, 3, 4, 3, 2))
        if n: P.acordes('pizz', 40 + fuerza, (1, 2))
    elif e == 'puntillas':
        P.bajo('pizz', 58 + fuerza, [(0, 0, 0.4), (2, 7, 0.4)] if n < 2 else [(0, 0, 0.3), (1, 7, 0.3), (2, 12, 0.3), (3, 7, 0.3)]); P.acordes('pizz' if n else 'arpa', 38 + fuerza // 2, (1, 3))
        if n == 0: P.arpegio('arpa', 34, 1, dibujo=(0, 2, 3, 4))
        else: P.arpegio('arpa', 44, 0.5)
    elif e == 'olas':
        P.arpegio('arpa', 50 + fuerza // 2, 0.5, 41, (0, 1, 2, 3, 2, 1) if n == 0 else (0, 2, 3, 4, 3, 2)); P.bajo('contrabajo', 52 + fuerza, [(0, 0, 1.4), (1.5, 7, 1.4)] if n else [(0, 0, 2.8)])
        if n: P.acordes('pizz', 42 + fuerza // 2, (1, 2.5))
    elif e == 'abismo':
        P.arpegio('arpa', 46 + fuerza // 2, 0.5, 40, (0, 1, 2, 3, 4, 3, 2, 1)); P.bajo('contrabajo', 54 + fuerza, [(0, 0, 3.8)] if n == 0 else [(0, 0, 1.6), (2, 7, 1.6)]); P.fondo('organo', 40 + fuerza, 50)
    elif e == 'nieve':
        P.arpegio('arpa', 40 + fuerza // 2, 0.5, 45); P.arpegio('celesta' if n else 'cristal', 30 + fuerza // 2, 0.5, 69, (4, 2, 3, 1, 4, 2, 3, 2)); P.bajo('contrabajo', 50 + fuerza, [(0, 0, 3.6)] if n == 0 else [(0, 0, 1.6), (2, 0, 1.6)])
    elif e == 'bazar':
        P.bajo('pizz', 58 + fuerza, [(0, 0, 0.6), (1.5, 7, 0.4), (2.5, 0, 0.4)]); P.arpegio('arpa', 48 + fuerza // 2, 0.5, 50, (0, 2, 1, 2, 3, 2, 1, 2)); P.percu(54, 26 + fuerza, (1, 3)); P.percu(64, 30 + fuerza, (0, 1.5, 2.5)); P.percu(63, 22 + fuerza, (0.5, 1, 3, 3.5))
    elif e == 'paseo':
        P.bajo('pizz', 56 + fuerza, [(0, 0, 0.5), (2, 7, 0.5)] if n < 2 else [(0, 0, 0.3), (1, 7, 0.3), (2, 12, 0.3), (3, 7, 0.3)]); P.acordes('arpa', 42 + fuerza // 2, (1, 3), 0.9)
        if n: P.acordes('pizz', 38 + fuerza // 2, (0.5, 1.5, 2.5, 3.5))
    if n >= 1: P.percu(81, 30 + n * 6, (0,), 2)                    # triángulo
    if n == 1 and e not in ('abismo', 'nieve', 'bazar'): P.percu(82, 22, np.arange(0, C, 0.5))   # sonaja, casi un susurro
    if n == 2:
        P.timbal(66, [(0, 0), (m, 7)] if C != 3 else [(0, 0), (2, 7), (2.5, 7)]); P.percu(82, 34, np.arange(0, C, 0.5)); P.percu(36, 46, (0, m) if C != 3 else (0,))
        for c in range(7, P.compases, 8):   # redoble que empuja a la frase siguiente
            for i in range(int(C * 4)): P.pon('timbal', c * C + i / 4, 0.3, 41 + (P.ac[0][2] - 41) % 12, 34 + i * 34 / (C * 4))
        P.percu(49, 30, (0,), 8)

def tocar(ruta, notas, seg, neg):
    """notas: [(instrumento, segundo, duración, nota, fuerza)] -> audio estéreo."""
    f = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); f.tracks.append(tr); k = TPB / neg; ms = [(0, mido.MetaMessage('set_tempo', tempo=int(neg * 1e6)))]; canales = {}
    for inst, t, d, nota, vel in notas:
        if inst not in canales:
            c = canales[inst] = 9 if inst == 'percusion' else [x for x in range(16) if x != 9 and x not in canales.values()][0]; prog, vol, pan, rev = ORQ.get(inst, (0, 62, 64, 70))
            ms += [(0, mido.Message('program_change', channel=c, program=prog))] * (c != 9) + [(0, mido.Message('control_change', channel=c, control=a, value=v)) for a, v in ((7, vol), (10, pan), (91, rev), (93, 6))]
        c = canales[inst]; ms += [(t * k, mido.Message('note_on', channel=c, note=nota, velocity=vel)), ((t + d) * k, mido.Message('note_off', channel=c, note=nota))]
    ms.sort(key=lambda x: (x[0], x[1].type == 'note_on')); ant = 0
    for t, m in ms: tr.append(m.copy(time=int(t) - ant)); ant = int(t)
    tr.append(mido.MetaMessage('end_of_track', time=int(4 * k)))
    with tempfile.TemporaryDirectory() as d:
        f.save(d + '/a.mid'); subprocess.run(['fluidsynth', '-q', '-ni', '-g', '0.5', '-r', str(SR), '-R', '1', '-C', '1', *sum((['-o', x] for x in ('synth.reverb.room-size=0.72', 'synth.reverb.level=0.62', 'synth.reverb.damp=0.35', 'synth.reverb.width=0.9', 'synth.polyphony=512')), []), '-F', d + '/a.wav', SF2, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        y, _ = sf.read(d + '/a.wav')
    y = np.vstack([y, np.zeros((max(0, int(seg * SR) - len(y)), 2))])[:int(seg * SR)]
    y = sosfilt(butter(2, 45, 'high', fs=SR, output='sos'), y, axis=0); return 0.62 * sosfilt(butter(1, 5200, 'low', fs=SR, output='sos'), y, axis=0) + 0.38 * y   # agudos más dulces

def guardar(nombre, y, lufs=None, kbps=80, canales=2):
    if lufs is not None: y = y * 10 ** ((lufs - pyloudnorm.Meter(SR).integrated_loudness(y)) / 20)
    pico = np.abs(y).max()
    if pico > 0.6: y = np.tanh(y / 0.6 * 0.9) / np.tanh(0.9 * pico / 0.6) * 0.6
    os.makedirs(SALIDA, exist_ok=True)
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/a.wav', y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-ar', '32000', '-ac', str(canales), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', os.path.join(SALIDA, nombre + '.mp3')], check=True)

def grabar(nombre, nivel):
    T = TEMAS.get(nombre) or REMATES[nombre]; P = Partitura(T, nivel, random.Random(f'{nombre}{nivel}')); orquestar(P); neg = 60 / (T['bpm'] * VEL[nivel] * (1.5 if T.get('unidad') else 1)); L = P.largo * neg
    if nombre in REMATES: guardar(nombre, tocar(nombre, [(i, t * neg + 0.03, d * neg, n, v) for i, l in P.ev.items() for t, d, n, v in l], L + 2.2, neg), -23); return None
    # tres vueltas: se corta la del medio, que ya trae la cola de la anterior
    sube = lambda i: 0 if i == 'percusion' else SUBE[nivel]
    y = tocar(nombre, [(i, max(0, (t + v * P.largo + 1) * neg), d * neg, n + sube(i), f) for i, l in P.ev.items() for v in range(3) for t, d, n, f in l], 3 * L + 3 * neg, neg)
    i = round((neg + L - PRE) * SR); n = round((L + 2 * PRE) * SR); y = y[i:i + n].copy(); a = round(PRE * SR); b = a + round(L * SR); h, m = round(0.07 * SR), round(0.08 * SR)   # costura
    r = np.sin(np.linspace(0, np.pi / 2, m))[:, None] ** 2; y[b - h - m:b - h] = y[b - h - m:b - h] * (1 - r) + y[a - h - m:a - h] * r; q = len(y) - (b - h); y[b - h:] = y[a - h:a - h + q]
    guardar(f'{nombre}{nivel}', y, LUFS[nivel]); return dict(tema=nombre, nivel=nivel, compas=round(P.C * neg, 5), compases=P.compases)

TOQUES = [(i, n) for i, l in dict(arpa=range(48, 97, 4), celesta=range(60, 97, 4), glock=range(72, 93, 4), pizz=range(36, 61, 4), fagot=range(36, 57, 4), trompa=range(48, 69, 4), timbal=(41, 46, 51)).items() for n in l] + [('percusion', n) for n in (76, 77, 82, 81, 70)]
PASO = 1.6
def toques(_=0):
    y = tocar('toques', [(i, k * PASO + 0.05, 0.9, n, 92) for k, (i, n) in enumerate(TOQUES)], len(TOQUES) * PASO, 0.5); s = round(PASO * SR)
    for k in range(len(TOQUES)): z = y[k * s:(k + 1) * s]; z *= 0.5 / max(1e-4, np.abs(z).max()); z[-4000:] *= np.linspace(1, 0, 4000)[:, None]   # todas igual de fuertes y con final suave
    guardar('toques', y, None, 64, 1)

if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    quien = sys.argv[1:] or [*TEMAS, *REMATES, 'toques']
    with ProcessPoolExecutor(4) as ex:
        otro = ex.submit(toques) if 'toques' in quien else None
        r = [ex.submit(grabar, q, n) for q in quien if q != 'toques' for n in (TEMAS.get(q, {}).get('solo', (0, 1, 2)) if q in TEMAS else (0,))]; r = [x.result() for x in r]; otro and otro.result()
    ruta = os.path.join(AQUI, '..', 'js', 'partitura.js'); ficha = {}
    if os.path.exists(ruta): ficha = json.loads(re.search(r'FICHA = (.*);', open(ruta).read())[1])
    for x in filter(None, r):
        T = TEMAS[x['tema']]; C = T['pulso'] * T.get('unidad', 1); f = ficha.setdefault(x['tema'], {}); f['compases'] = x['compases']; f.setdefault('compas', [0, 0, 0])[x['nivel']] = x['compas']
        f['acordes'] = [[round(a[0] / C, 3), a[2], int(a[3][1] == 3)] for a in Partitura(T, 0, random.Random(1)).ac]
    with open(ruta, 'w') as s: s.write('// Lo escribe musica/componer.py: compases, segundos por compás en cada versión y acordes [compás, raíz, menor] de cada tema.\n' + f'export const PRE = {PRE};\nexport const FICHA = {json.dumps(ficha, separators=(",", ":"))};\n' + f'export const PASO = {PASO};\nexport const TOQUES = {json.dumps(TOQUES, separators=(",", ":"))};\n')
