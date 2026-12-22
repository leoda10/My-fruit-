"""Una orquesta de muestras: toca notas sueltas grabadas de verdad (VSCO 2 Community Edition, de Versilian Studios y Sam Gossner, CC0)
y las pone en una sala con eco largo. El coro, la celesta y la caja de música salen de FluidR3 GM (Frank Wen, licencia MIT).

La primera vez mide la afinación de cada grabación y lo guarda en ~/.cache/geiser para no repetirlo.
"""
import glob, os, pickle, re, subprocess, tempfile
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100; VSCO = os.environ.get('VSCO', os.path.expanduser('~/vsco-2-ce')); SF2 = os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'); CACHE = os.path.expanduser('~/.cache/geiser/banco.pkl')
NOTA = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s): m = re.fullmatch(r'([A-G])([#b]*)(-?\d)', s); return NOTA[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)

# nombre: (archivos, tipo, volumen, panorama −1..1, distancia 0..1, ataque, caída). tipo: s sostenida · c se apaga sola · p percusión sin afinar · g FluidR3 (programa)
S = 'Strings/'; W = 'Woodwinds/'
INST = dict(
    violines=(S + 'Violin Section/susVib/*', 's', 0.9, -0.42, 0.62, 0.16, 0.5), violas=(S + 'Viola Section/susvib/*', 's', 0.9, 0.12, 0.62, 0.16, 0.5), chelos=(S + 'Cello Section/susvib/*', 's', 0.95, 0.36, 0.58, 0.13, 0.5), bajos=(S + 'Solo Contrabass/SusVib/*', 's', 1.0, 0.46, 0.55, 0.1, 0.5),
    vtrem=(S + 'Violin Section/Trem/*', 's', 0.8, -0.42, 0.7, 0.12, 0.45), atrem=(S + 'Viola Section/trem/*', 's', 0.8, 0.14, 0.7, 0.12, 0.45), ctrem=(S + 'Cello Section/trem/*', 's', 0.85, 0.36, 0.65, 0.1, 0.45),
    vpizz=(S + 'Violin Section/Pizz/*', 'c', 0.8, -0.38, 0.5, 0, 0.5), apizz=(S + 'Viola Section/pizz/*', 'c', 0.8, 0.1, 0.5, 0, 0.5), cpizz=(S + 'Cello Section/pizzT/*', 'c', 0.95, 0.34, 0.5, 0, 0.6), bpizz=(S + 'Solo Contrabass/Pizz/*', 'c', 1.0, 0.45, 0.5, 0, 0.7),
    vspic=(S + 'Violin Section/Spic/*', 'c', 0.8, -0.4, 0.5, 0, 0.25), aspic=(S + 'Viola Section/spic/*', 'c', 0.8, 0.1, 0.5, 0, 0.25), cspic=(S + 'Cello Section/spic/*', 'c', 0.9, 0.34, 0.5, 0, 0.25),
    violin=(S + 'Solo Violin/Arco Vib/*', 's', 0.8, -0.2, 0.45, 0.07, 0.35), arpa=(S + 'Harp/*', 'c', 1.0, -0.26, 0.5, 0, 1.6),
    flauta=(W + 'Flute/susvib/*', 's', 0.8, -0.12, 0.5, 0.05, 0.3), flautavib=(W + 'Flute/expvib/*', 's', 0.8, -0.12, 0.5, 0.06, 0.35), oboe=(W + 'Oboe/Vib/*', 's', 0.75, 0.08, 0.5, 0.04, 0.3), clarinete=(W + 'Clarinet/susLong/*', 's', 0.85, 0.2, 0.52, 0.05, 0.3), fagot=(W + 'Bassoon/vib/*', 's', 0.85, 0.28, 0.5, 0.04, 0.25), fagotst=(W + 'Bassoon/stac/*', 'c', 0.8, 0.28, 0.45, 0, 0.2), piccolo=(W + 'Piccolo/Sus/*', 's', 0.6, -0.1, 0.55, 0.05, 0.3),
    trompa=('Brass/F Horn/sus/*', 's', 0.85, -0.34, 0.8, 0.07, 0.45), trombon=('Brass/Tenor Trombone/sus/*', 's', 0.8, 0.4, 0.8, 0.06, 0.4), tuba=('Brass/Tuba/sus/*', 's', 0.8, 0.44, 0.75, 0.06, 0.4),
    glock=('Percussion/Glock/*', 'c', 0.55, 0.3, 0.7, 0, 1.6), marimba=('Percussion/Marimba/*', 'c', 0.8, 0.24, 0.5, 0, 0.8), xilofono=('Percussion/Xylo/*', 'c', 0.5, 0.26, 0.5, 0, 0.6), timbal=('Percussion/Timpani/*Hit*', 'c', 0.95, 0.1, 0.75, 0, 1.6), redoble=('Percussion/Timpani/Rolls/*', 's', 0.9, 0.1, 0.8, 0.25, 0.8), organo=('Keys/Organ/Quiet/*Man*', 's', 0.5, 0, 0.9, 0.12, 0.5),
    gong=('Percussion/gongHit*', 'p', 0.6, 0.1, 0.9, 0, 3), triangulo=('Percussion/Triangle6-Hit_*', 'p', 0.4, 0.3, 0.7, 0, 2), lluvia=('Percussion/BellTree*', 'p', 0.35, -0.3, 0.8, 0, 3), plato=('Percussion/susCymb1-cresc-Median*', 'p', 0.5, 0.2, 0.8, 0, 2), roce=('Percussion/susCymb1-bow*', 'p', 0.4, -0.2, 0.9, 0.2, 3), bombo=('Percussion/BDrumNewhit*', 'p', 0.8, 0, 0.8, 0, 2), caja=('Percussion/Snare2-HitNS*', 'p', 0.4, 0, 0.6, 0, 0.6), pandereta=('Percussion/Tamb1-Hit*', 'p', 0.4, 0.3, 0.6, 0, 0.8), cascabel=('Percussion/Sleighbells*', 'p', 0.35, -0.3, 0.7, 0, 1), clave=('Percussion/Claves*', 'p', 0.5, 0, 0.3, 0, 0.3), madera=('Percussion/LogDrumHi*', 'p', 0.6, 0, 0.4, 0, 0.4),
    celesta=(8, 'c', 0.75, 0.22, 0.6, 0, 1.2), musica=(10, 'c', 0.7, 0.1, 0.55, 0, 1.4), coro=(53, 's', 0.7, 0, 1.0, 0.35, 0.9), coroa=(52, 's', 0.6, 0, 1.0, 0.25, 0.8), vibra=(11, 'c', 0.7, -0.1, 0.7, 0, 1.6), cristal=(92, 's', 0.35, 0, 1.0, 0.4, 1.0))
PORNUM = {'organo'}

def leer(f):
    y, r = sf.read(f, dtype='float32', always_2d=True); y = np.repeat(y, 2, 1) if y.shape[1] == 1 else y[:, :2]
    if r != SR: n = int(len(y) * SR / r); y = np.stack([np.interp(np.arange(n) * r / SR, np.arange(len(y)), y[:, c]) for c in (0, 1)], 1).astype('float32')
    return y
def arranque(y): m = np.abs(y).max(1); return max(0, int(np.argmax(m > m.max() * 0.02)) - 60)
def altura(y, cerca=None):
    """Nota MIDI (con decimales) que suena, por autocorrelación."""
    import librosa
    m = y.mean(1); a = min(len(m) // 3, int(0.25 * SR)); z = m[a:a + int(1.6 * SR)]
    if len(z) < 9000: z = m[:12000]
    lo, hi = (27, 4400) if cerca is None else (440 * 2 ** ((cerca - 69 - 1) / 12), 440 * 2 ** ((cerca - 69 + 1) / 12))
    f = librosa.yin(z, fmin=lo, fmax=min(hi, 9000), sr=SR, frame_length=8192 if lo < 60 else 4096); return 69 + 12 * np.log2(np.median(f) / 440)
def afinar(y, n):
    """Cuántos semitonos se desvía de la nota n, mirando los picos de sus tres primeros armónicos."""
    m = y.mean(1)[int(0.05 * SR):int(1.5 * SR)]; N = 1 << 19; F = np.abs(np.fft.rfft(m * np.hanning(len(m)), N)); f = 440 * 2 ** ((n - 69) / 12); s = p = 0
    for h in (1, 2, 3):
        a, b = (int(h * f * 2 ** (c / 12) * N / SR) for c in (-0.6, 0.6)); i = a + int(np.argmax(F[a:b])); w = float(F[i]) / h; s += w * 12 * np.log2(i * SR / N / (h * f)); p += w
    return s / p
def fuerza(y, i):
    """Fuerza de la grabación tal como la nota el oído (con el filtro K de la norma de sonoridad)."""
    import pyloudnorm
    z = y[i:i + int(1.2 * SR)]
    for f in pyloudnorm.Meter(SR)._filters.values(): z = f.apply_filter(z)
    z = z[int(0.1 * SR):] if len(z) > 0.2 * SR else z; return float(np.sqrt((z ** 2).mean()) + 1e-6)

def medir(nombre):
    """Para cada grabación: (archivo, nota real, capa, dónde empieza, fuerza)."""
    pat, tipo = INST[nombre][:2]; out = []
    if isinstance(pat, int):   # FluidR3: se graba una nota cada tres semitonos
        d = os.path.join(os.path.dirname(CACHE), nombre); os.makedirs(d, exist_ok=True)
        import mido
        for n in range(36, 97, 3):
            f = f'{d}/{n}.wav'
            if not os.path.exists(f):
                M = mido.MidiFile(ticks_per_beat=480); T = mido.MidiTrack(); M.tracks.append(T); T += [mido.Message('program_change', program=pat), mido.Message('note_on', note=n, velocity=84), mido.Message('note_off', note=n, time=960 * (8 if tipo == 's' else 3)), mido.Message('note_on', note=n, velocity=1, time=960)]; M.save(f + '.mid')
                subprocess.run(['fluidsynth', '-ni', '-R', '0', '-C', '0', '-g', '0.8', '-r', str(SR), '-F', f, SF2, f + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            y = leer(f); i = arranque(y); out.append((f, n, 1, i, fuerza(y, i)))
        return nombre, out
    fs = [f for f in sorted(glob.glob(os.path.join(VSCO, pat))) if f.endswith('.wav')]; assert fs, nombre
    for f in fs:
        y = leer(f); i = arranque(y); b = os.path.basename(f)[:-4]; v = re.search(r'_v(\d)', b); v = int(v[1]) if v else dict(pp=1, p=1, mp=1, mf=2, f=3, ff=3).get(b.split('_')[-1], 1)
        if tipo == 'p': out.append((f, 60, v, i, fuerza(y, i))); continue
        if nombre in ('timbal', 'redoble'): z = y[i:i + int(1.5 * SR)].mean(1); F = np.abs(np.fft.rfft(z * np.hanning(len(z)), 1 << 18)); a, b = (int(q * (1 << 18) / SR) for q in (62, 235)); n = 69 + 12 * np.log2((a + int(np.argmax(F[a:b]))) * SR / (1 << 18) / 440); out.append((f, n, v, i, fuerza(y, i))); continue
        if nombre in PORNUM: n = altura(y[i:]); out.append((f, n, v, i, fuerza(y, i))); continue
        k = re.search(r'_([A-G]#?)(-?\d)(?=_|$)', b); out.append((f, midi(k[1] + k[2]), v, i, fuerza(y, i), y))
    if len(out[0]) == 6:   # el número de octava de los archivos no siempre es el mismo: se mide y luego se afina cada una
        dif = [round((altura(o[5][o[3]:]) - o[1]) / 12) for o in out[::max(1, len(out) // 9)]]; oc = 12 * int(np.median(dif)); r = []
        for f, n, v, i, e, y in out: r.append((f, n + oc + afinar(y[i:], n + oc), v, i, e))
        out = r
    return nombre, out

_banco = None; _voz = {}
def banco():
    global _banco
    if _banco is None:
        if os.path.exists(CACHE): _banco = pickle.load(open(CACHE, 'rb'))
        else: _banco = {}
        falta = [k for k in INST if k not in _banco]
        if falta:
            from concurrent.futures import ProcessPoolExecutor
            os.makedirs(os.path.dirname(CACHE), exist_ok=True)
            with ProcessPoolExecutor(4) as ex: _banco.update(ex.map(medir, falta))
            pickle.dump(_banco, open(CACHE, 'wb'))
    return _banco
def voz(f, i, e):
    if f not in _voz: _voz[f] = leer(f)[i:] * (0.1 / e)
    return _voz[f]

def nota(inst, d, n, v, az, corte=0.0):
    """Una nota: d segundos, altura n, fuerza v (0..1). corte: segundos de ataque que se saltan, para ligar."""
    sordina = inst.endswith('_s'); inst = inst.removesuffix('_s'); pat, tipo, vol, pan, lejos, at, rel = INST[inst]; L = banco()[inst]
    if tipo == 'p': ca = sorted({x[2] for x in L}); c = ca[min(len(ca) - 1, int(v * len(ca)))]; x = az.choice([q for q in L if q[2] == c]); k = 1.0
    else:
        m = min(abs(x[1] - n) for x in L); cerca = [x for x in L if abs(x[1] - n) < m + 0.75]; ca = sorted({x[2] for x in cerca}); c = ca[min(len(ca) - 1, int(v * 1.02 * len(ca)))]; x = az.choice([q for q in cerca if q[2] == c]); k = 2 ** ((n - x[1]) / 12)
    y = voz(x[0], x[3], x[4]); N = int((d + rel) * SR) if tipo == 's' else int(min((d + rel) * SR, (len(y) - 2) / k)); p = corte * SR + np.arange(N) * k
    if tipo == 's':   # nota más larga que la grabación: se vuelve atrás con un fundido
        fin = len(y) - int(0.35 * SR)
        if p[-1] > fin - 2:
            a = int(min(len(y) * 0.3, 1.2 * SR)); f = int(0.35 * SR); vuelta = fin - a - f; r = np.linspace(0, 1, f)[:, None]; bucle = y[a:fin].copy(); bucle[-f:] = bucle[-f:] * np.cos(r * np.pi / 2) + y[a:a + f] * np.sin(r * np.pi / 2); cola = bucle[f:]; veces = int((p[-1] - fin) / len(cola)) + 2; y = np.concatenate([y[:a + f], *[cola] * (veces + 1)])
    i = p.astype(int); q = (p - i)[:, None]; i = np.minimum(i, len(y) - 2); z = y[i] * (1 - q) + y[i + 1] * q
    g = np.ones(N); a = max(at, 0.004 if tipo != 's' else 0.02); a = int(min(a, d * 0.5) * SR) or 1; g[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2 if tipo == 's' else np.linspace(0, 1, a); r = min(N, int(rel * SR)); g[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    if tipo == 's' and d > 0.9: u = np.linspace(0, 1, N); g *= 0.74 + 0.26 * np.sin(np.pi * u ** 0.75)   # cada nota larga respira
    if sordina: z = 0.3 * z + 0.85 * sosfilt(butter(2, 1700, 'low', fs=SR, output='sos'), z, axis=0)
    z = z * g[:, None] * vol * (0.12 + 0.88 * v) ** 1.35; t = (pan + 1) * np.pi / 4; return z * [np.cos(t) * 1.25, np.sin(t) * 1.25], lejos, tarda(z, d) if tipo != 'c' or inst in ('vspic', 'aspic', 'cspic', 'fagotst') else 0

def tarda(z, d):
    """Segundos hasta que la nota «habla»: las cuerdas tardan, y si no se adelantan suenan siempre tarde."""
    e = (z[:int(min(max(d, 0.2), 1.2) * SR)] ** 2).mean(1); w = 441; e = np.sqrt(e[:len(e) // w * w].reshape(-1, w).mean(1)); return min(0.4, float(np.argmax(e > 0.5 * np.sqrt((e[len(e) // 4:] ** 2).mean()))) * w / SR)

_sala = None
def sala():
    """Respuesta de una sala grande de piedra y madera: primeras reflexiones y cola que pierde agudos."""
    global _sala
    if _sala is None:
        r = np.random.default_rng(7); n = int(4.2 * SR); t = np.arange(n) / SR; h = np.zeros((n, 2))
        for f0, f1, seg in ((60, 260, 3.4), (260, 900, 3.1), (900, 2600, 2.3), (2600, 6000, 1.35), (6000, 11000, 0.7)): h += sosfilt(butter(2, [f0, f1], 'band', fs=SR, output='sos'), r.standard_normal((n, 2)), axis=0) * np.exp(-6.9 * t / seg)[:, None] * {60: 0.8, 260: 1, 900: 1, 2600: 0.9, 6000: 0.7}[f0]
        s = np.minimum(1, t / 0.05)[:, None]; h *= s ** 1.5; h /= np.sqrt((h ** 2).sum(0)); pre = int(0.028 * SR); h = np.concatenate([np.zeros((pre, 2)), h])
        for ms, g in ((11, 0.24), (17, -0.2), (23, 0.17), (31, 0.14), (41, -0.11)): i = int(ms * SR / 1000); h[i, 0] += g; h[i + 90, 1] += g
        _sala = h
    return _sala

def tocar(ev, L, az, vuelta=True, eco=1.0):
    """ev: lista de (instrumento, inicio, duración, nota, fuerza, corte) en segundos. Devuelve L segundos; si vuelta, la cola del final suena al principio."""
    n = int(round(L * SR)); T = n + int(9 * SR); seco = np.zeros((T, 2)); humo = np.zeros((T, 2))
    for inst, t, d, k, v, corte in ev:
        z, lejos, antes = nota(inst, d, k, v, az, corte); i = int(round((t - antes) * SR)); z = z if vuelta or i >= 0 else z[-i:]; i = i % n if vuelta else max(0, i); z = z[:T - i]; seco[i:i + len(z)] += z * (1 - 0.55 * lejos); humo[i:i + len(z)] += z * lejos
    h = sala(); y = seco + np.stack([fftconvolve(humo[:, c], h[:, c])[:T] for c in (0, 1)], 1) * 0.62 * eco
    if not vuelta: f = int(1.5 * SR); y = y[:n]; y[-f:] *= np.linspace(1, 0, f)[:, None] ** 2; return y
    w = np.zeros((n, 2)); [np.add(w[:len(y[i:i + n])], y[i:i + n], out=w[:len(y[i:i + n])]) for i in range(0, T, n)]; y = w
    return y
