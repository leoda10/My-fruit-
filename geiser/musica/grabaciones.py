"""Prepara la música de Géiser a partir de grabaciones de orquesta de licencia libre.

    python3 grabaciones.py CARPETA            # todo
    python3 grabaciones.py CARPETA isla oz    # solo esos cuentos
    python3 grabaciones.py CARPETA --mapa manana 20   # estructura de una grabación: volumen, brillo y parecidos

CARPETA guarda las grabaciones con el nombre corto de OBRAS (manana.flac, gruta.flac…). Requisitos: ffmpeg con rubberband, numpy, scipy, librosa, pyloudnorm.
De cada una se toma un trozo que empieza y acaba en el mismo punto de la música, así que se repite sin costura. Se detectan sus pulsos y
sus acordes para que los efectos del juego caigan a compás y en armonía, y se iguala el volumen sin aplastar la orquesta.
"""
import glob, json, os, re, subprocess, sys
import numpy as np, librosa, pyloudnorm
from scipy.signal import butter, sosfiltfilt
from scipy.ndimage import gaussian_filter1d

SR, RA, HOP, PRE, SALE = 44100, 22050, 256, 0.4, 32000   # RA: frecuencia a la que se analiza
AQUI = os.path.dirname(os.path.abspath(__file__))
LUFS = (-23.5, -22, -21)
# cuento: por cada versión, (grabación, principio más o menos, final más o menos, margen, tempo, semitonos y, si se sabe, pulsos por minuto); None: no hay versión intermedia
TEMAS = json.load(open(os.path.join(AQUI, 'temas.json')))

def lee(carpeta, n, ini=0, fin=None):
    f = [f for f in glob.glob(os.path.join(carpeta, n + '.*')) if not f.endswith('.p')][0]; b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ini)] + (['-t', str(fin - ini)] if fin else []) + ['-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2).astype(float)
def estira(y, tempo, tono):
    if tempo == 1 and not tono: return y
    b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', f'rubberband=tempo={tempo}:pitch={2 ** (tono / 12)}:transients=mixed:detector=compound:window=standard:pitchq=quality', '-f', 'f32le', '-'], input=y.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2).astype(float)

def rasgos(y, bpm=None):
    """Pulsos, y para cada pulso: notas que suenan, timbre y fuerza."""
    m = librosa.resample(y.mean(1), orig_sr=SR, target_sr=RA, res_type='polyphase'); on = librosa.onset.onset_strength(y=m, sr=RA, hop_length=HOP)
    tempo, p = librosa.beat.beat_track(onset_envelope=on, sr=RA, hop_length=HOP, tightness=60 if not bpm else 120, bpm=bpm, trim=False); p = np.unique(np.r_[p]); C = librosa.feature.chroma_cqt(y=librosa.effects.harmonic(m, margin=2.5), sr=RA, hop_length=HOP * 2, bins_per_octave=36, n_octaves=6); M = librosa.feature.mfcc(y=m, sr=RA, hop_length=HOP, n_mfcc=13)[1:]; r = librosa.feature.rms(y=m, hop_length=HOP)[0]
    q = lambda X, d=1: librosa.util.sync(X, np.unique(p // d), aggregate=np.median)[:, 1:]; n = len(p) - 1; c = q(C, 2)[:, :n]; c = c / (np.linalg.norm(c, axis=0) + 1e-9); k = q(M)[:, :n]; k = (k - k.mean(1, keepdims=True)) / (k.std(1, keepdims=True) + 1e-9); k /= np.linalg.norm(k, axis=0) + 1e-9; n = min(c.shape[1], k.shape[1])
    return dict(tempo=float(np.atleast_1d(tempo)[0]), p=p, t=p * HOP / RA, c=c[:, :n], k=k[:, :n], r=20 * np.log10(q(r[None])[0][:n] + 1e-6), on=on)
def lazo(R, a, b, margen, n=6):
    """El par de pulsos (principio, final) alrededor de los cuales la música se parece más."""
    t, F = R['t'], np.vstack([R['c'], 0.6 * R['k']]); N = F.shape[1]; S = F.T @ F / 1.36; dr = np.abs(R['r'][:, None] - R['r'][None]); mejor = (-9, 0, 0)
    for i in np.flatnonzero(np.abs(t - a) <= margen):
        for j in np.flatnonzero(np.abs(t - b) <= margen):
            if i < 1 or j + n >= N: continue
            k = np.arange(max(-n, -i), n); w = np.exp(-np.abs(k + 0.5) / 4); s = np.sum(w * S[i + k, j + k]) / w.sum() - 0.018 * np.sum(w * dr[i + k, j + k]) / w.sum() - 0.0008 * (abs(t[i] - a) + abs(t[j] - b))
            if s > mejor[0]: mejor = (s, i, j)
    return mejor
def encaja(y, a, b, v=0.09):
    """Ajusta el final muestra a muestra para que la onda siga donde empezó."""
    m = y.mean(1); w = round(0.35 * SR); d = round(v * SR); i, j = round(a * SR), round(b * SR); i = max(i, w); x = m[i - w:i + w]; z = m[max(0, j - w - d):j + w + d]; c = np.correlate(z, x, 'valid'); e = np.sqrt(np.convolve(z ** 2, np.ones(len(x)), 'valid')) + 1e-9; k = int(np.argmax(c / e)); return i, max(0, j - w - d) + k + w, float((c / e)[k] / (np.linalg.norm(x) + 1e-9))
def iguala(y, meta, fuerza=0.45, lazo=None):
    """Sube los pasajes muy suaves y contiene los muy fuertes, despacio; luego fija el volumen y recorta picos."""
    y = sosfiltfilt(butter(2, 32, 'hp', fs=SR, output='sos'), y, axis=0); a, L = lazo or (0, len(y)); mo = 'wrap' if lazo else 'nearest'; e = np.sqrt(gaussian_filter1d((y[a:a + L] ** 2).mean(1)[::441], 90, mode=mo) + 1e-10); db = 20 * np.log10(e); med = np.percentile(db, 70); g = np.clip((med - db) * fuerza, -5, 9); g = gaussian_filter1d(g, 60, mode=mo); G = np.interp(np.arange(len(y)) - a, np.arange(len(g)) * 441, g, period=L if lazo else None); y = y * (10 ** (G / 20))[:, None]
    y = y * 10 ** ((meta - pyloudnorm.Meter(SR).integrated_loudness(y)) / 20); pk = np.abs(y).max(1); lim = 0.79; env = gaussian_filter1d(np.maximum(1, librosa.util.frame(np.r_[np.zeros(220), pk, np.zeros(220)], frame_length=441, hop_length=1).max(0) / lim), 120); return np.clip(y / env[:len(y), None], -0.97, 0.97)
def acordes(R, a, b):
    P = [];
    for r in range(12):
        for m in (0, 1): v = np.zeros(12); v[[r, (r + (3 if m else 4)) % 12, (r + 7) % 12]] = [1, 0.8, 0.9]; P.append(v / np.linalg.norm(v))
    i = np.flatnonzero((R['t'] >= a - 0.05) & (R['t'] < b - 0.05)); i = i[i < R['c'].shape[1]]; X = np.array(P) @ R['c'][:, i]; D = np.zeros_like(X); B = np.zeros(X.shape, int); D[:, 0] = X[:, 0]
    for k in range(1, X.shape[1]): best = int(np.argmax(D[:, k - 1])); q = D[best, k - 1] - 0.26; st = D[:, k - 1] >= q; D[:, k] = X[:, k] + np.where(st, D[:, k - 1], q); B[:, k] = np.where(st, np.arange(24), best)
    s = [int(np.argmax(D[:, -1]))]
    for k in range(X.shape[1] - 1, 0, -1): s.append(int(B[s[-1], k]))
    s = s[::-1]; o = []   # modo: 0 mayor, 1 menor, 2 sin tercera clara (los efectos tocan solo fundamental y quinta)
    for k in [k for k in range(len(s)) if k == 0 or s[k] != s[k - 1]]:
        z = next((q for q in range(k, len(s)) if s[q] != s[k]), len(s)); c = R['c'][:, i[k:z]].mean(1); r, m = s[k] // 2, s[k] % 2; t = c[(r + (3 if m else 4)) % 12]; o.append([0 if k == 0 else round(float(R['t'][i[k]] - a), 3), r, m if t > 1.15 * c.mean() and t > c[(r + (4 if m else 3)) % 12] * 1.25 else 2])
    return o
def guarda(n, y, q='4'):
    f = os.path.join(AQUI, '..', 'audio', n + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', str(SALE), '-c:a', 'libmp3lame', '-q:a', q, '-map_metadata', '-1', f], input=y.astype(np.float32).tobytes(), check=True); return os.path.getsize(f)

def tema(carpeta, n, v, o):
    g, a, b, mar, tempo, tono, bpm = (*o, None)[:7]; ini = max(0, a - mar - 14); y = lee(carpeta, g, ini, b + mar + 14); a -= ini; b -= ini; y = estira(y, tempo, tono); a, b = a / tempo, b / tempo; R = rasgos(y, bpm and bpm * tempo); s, i, j = lazo(R, a, b, mar) if mar else (1, 0, 0); A, B, c = encaja(y, R['t'][i], R['t'][j]) if mar else (round(a * SR), round(b * SR), 1); L = B - A;   # sin margen: pieza entera, de principio a fin
    pre = round(PRE * SR); y = np.vstack([np.zeros((pre * 3, 2)), y, np.zeros((pre * 3, 2))]); A += pre * 3; B += pre * 3
    z = y[A - pre:B + pre].copy(); X = round(0.3 * SR); fin = round(0.06 * SR); w = np.clip(np.arange(-X, fin) / (X - 0), -1, 0) + 1   # el final se funde con lo que sonaba justo antes del principio
    w = np.clip(np.arange(X) / (X - fin), 0, 1); w = (w * w * (3 - 2 * w))[:, None]; k = pre + L; z[k - X:k] = z[k - X:k] * np.sqrt(1 - w * (1 - 0)) * 1 + y[A - X:A] * np.sqrt(w) if c < 0.5 else z[k - X:k] * (1 - w) + y[A - X:A] * w; z[k:k + pre] = y[A:A + pre]
    z = iguala(z, LUFS[v] if n != 'magia' else -21.5, lazo=(pre, L)); k = pre + L; z[:pre] = z[L:L + pre] * np.linspace(0, 1, pre)[:, None] ** 0.2; tam = guarda(f'{n}{v}' if n != 'magia' else 'magia', z, '4' if L < 80 * SR or n == 'biblioteca' else '5')
    t0 = A / SR - PRE * 3; P = [round(float(x - t0), 3) for x in R['t'] if -0.03 <= x - t0 < L / SR - 0.12]; P = [max(0, x) for x in P]; d = float(np.median(np.diff(P)))
    print(f"{n}{v} {g:10s} {ini + t0 * tempo:6.1f}–{ini + (t0 + L / SR) * tempo:6.1f} dura {L / SR:5.1f} s · {60 / d:5.1f} ppm · parecido {s:.2f} · onda {c:.2f} · {tam // 1024} KB", flush=True)
    return dict(dura=round(L / SR, 5), pulso=round(d, 4), pulsos=P, frases=P[::8], acordes=acordes(R, t0, t0 + L / SR))

def remate(carpeta, n, g, a, b, meta, sube=0.02, baja=1.6):
    y = lee(carpeta, g, a, b); i = np.arange(len(y)) / SR; e = np.clip(i / sube, 0, 1) * np.clip((len(y) / SR - i) / baja, 0, 1) ** 1.5; print(n, guarda(n, iguala(y, meta, 0.2) * e[:, None]) // 1024, 'KB')
def mapa(carpeta, g, paso, ini=0, fin=None):
    y = lee(carpeta, g, ini, fin); R = rasgos(y); m = y.mean(1); d = len(m) / SR; m = m[::2]; ce = librosa.feature.spectral_centroid(y=m, sr=RA, hop_length=512)[0]; r = librosa.feature.rms(y=m, hop_length=512)[0]; print(g, f'{d:.1f} s · {R["tempo"]:.0f} ppm · suelo {20 * np.log10(np.percentile(r, 2) + 1e-7):.0f} dB · pico {20 * np.log10(np.abs(y).max() + 1e-9):.1f}')
    N = 'Do Do# Re Re# Mi Fa Fa# Sol Sol# La La# Si'.split()
    for s in np.arange(0, d, paso):
        i, j = int(s * RA / 512), int((s + paso) * RA / 512); q = (R['t'] >= s) & (R['t'] < s + paso); q = q[:R['c'].shape[1]]; ac = acordes(R, s, s + paso)[:6] if q.sum() > 2 else []; print(f'{ini + s:6.0f} {(ini + s) // 60:3.0f}:{(ini + s) % 60:02.0f} {20 * np.log10(r[i:j].mean() + 1e-7):6.1f} dB  brillo {ce[i:j].mean():5.0f}  ataques {np.mean(R["on"][int(s * RA / HOP):int((s + paso) * RA / HOP)]):4.1f}  ppm {60 * q.sum() / paso:4.0f}  ' + ' '.join(N[x[1]] + ['', 'm', '5'][x[2]] for x in ac))
    F = np.vstack([R['c'], 0.6 * R['k']]); S = F.T @ F / 1.36; n = 8; K = S.shape[0] - n; T = np.zeros((K, K))
    for k in range(n): T += S[k:K + k, k:K + k] / n
    T[np.tril_indices(K, 24)] = -1; T[np.triu_indices(K, 220)] = -1; o = []
    for _ in range(12): i, j = np.unravel_index(np.argmax(T), T.shape); o.append(f"{ini + R['t'][i]:.1f}→{ini + R['t'][j]:.1f} ({T[i, j]:.2f})"); T[max(0, i - 12):i + 12, max(0, j - 12):j + 12] = -1
    print('  se repite:', ' '.join(o))

def lazos(carpeta, g, bpm=0, corto=32, largo=100):
    """Los mejores bucles de una grabación, con su volumen medio y su energía."""
    y = lee(carpeta, g); R = rasgos(y, bpm or None); t, F = R['t'], np.vstack([R['c'], 0.6 * R['k']]); S = F.T @ F / 1.36; N = S.shape[0]; n = 8; dr = np.abs(R['r'][:, None] - R['r'][None]); T = np.full((N, N), -9.0); w = np.exp(-np.abs(np.arange(-n, n) + 0.5) / 5); w /= w.sum()
    for d in range(4, N - 2 * n): di = np.diagonal(S, d) - 0.018 * np.diagonal(dr, d); v = np.convolve(di, w[::-1], 'valid'); i = np.arange(len(v)) + n; ok = (t[i + d] - t[i] >= corto) & (t[i + d] - t[i] <= largo); T[i[ok], i[ok] + d] = v[ok]
    o = [f"{g} {len(y) / SR:.0f}s {60 / np.median(np.diff(t)):.0f}ppm | " + ' '.join(f"{R['r'][(t[:N] >= a) & (t[:N] < a + 15)].mean():.0f}" for a in range(0, int(t[-1]) - 5, 15))]
    for _ in range(7): i, j = np.unravel_index(np.argmax(T), T.shape); q = slice(i, j); o.append(f"   {t[i]:6.1f}–{t[j]:6.1f} ({t[j] - t[i]:5.1f}s) parecido {T[i, j]:.2f}  {R['r'][q].mean():.0f}±{R['r'][q].std():.0f} dB"); T[max(0, i - 16):i + 16, max(0, j - 16):j + 16] = -9
    print('\n'.join(o))

if __name__ == '__main__':
    carpeta, *r = sys.argv[1:]
    if r and r[0] == '--mapa': mapa(carpeta, r[1], *map(float, r[2:])); raise SystemExit
    if r and r[0] == '--lazos': lazos(carpeta, r[1], *map(float, r[2:])); raise SystemExit
    ruta = os.path.join(AQUI, '..', 'js', 'partitura.js'); s = open(ruta).read(); m = re.search(r'TEMAS = (.*);', s); F = json.loads(m[1]) if m else {}
    from concurrent.futures import ProcessPoolExecutor
    T = [(n, v, o) for n, l in TEMAS['temas'].items() if not r or n in r for v, o in enumerate(l) if o]
    with ProcessPoolExecutor(3) as ex: R = list(ex.map(tema, [carpeta] * len(T), *zip(*T))) if T else []
    for n in {t[0] for t in T}: F[n] = [None] * len(TEMAS['temas'][n])
    for (n, v, o), x in zip(T, R): F[n][v] = dict(x, entra=TEMAS['entra'].get(n, [0, 0.36, 0.6])[v])
    for n, o in TEMAS['remates'].items():
        if not r or n in r: remate(carpeta, n, *o)
    open(ruta, 'w').write(re.sub(r'export const TEMAS = .*;', lambda _: 'export const TEMAS = ' + json.dumps(F, separators=(',', ':')) + ';', s))
