"""Graba los toques sueltos (arpa, celesta, timbal…) que usan los efectos del juego, con la orquesta de muestras de orquesta.py.

    apt install fluidsynth fluid-soundfont-gm ffmpeg && pip install mido numpy scipy soundfile
    git clone https://github.com/sgossner/VSCO-2-CE && VSCO=…/VSCO-2-CE python efectos.py

Escribe audio/toques.mp3 y las líneas PASO y TOQUES de js/partitura.js. La música sale de grabaciones.py.
"""
import json, os, random, re, subprocess, tempfile
import numpy as np, soundfile as sf
import orquesta; from orquesta import SR, tocar

AQUI = os.path.dirname(os.path.abspath(__file__))
TOQUES = [(i, n) for i, l in dict(arpa=range(48, 97, 4), celesta=range(60, 97, 4), glock=range(80, 101, 4), fagot=range(43, 60, 4), trompa=range(48, 69, 4), timbal=(41, 46, 50)).items() for n in l] + [('percusion', n) for n in (76, 77, 82, 81, 70)]; PASO = 1.6
def toques():
    az = random.Random(5); s = round(PASO * SR); y = np.zeros((len(TOQUES) * s, 2)); de = {76: 'clave', 77: 'madera', 82: 'cascabel', 81: 'triangulo', 70: 'pandereta'}
    for k, (i, n) in enumerate(TOQUES): z = tocar([(de[n] if i == 'percusion' else i, 0.05, 0.9, n, 0.6, 0)], 1.55, az, False, 0.35)[:s]; z = z * 0.5 / max(1e-4, np.abs(z).max()); z[-4000:] *= np.linspace(1, 0, 4000)[:, None]; y[k * s:k * s + len(z)] = z
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/a.wav', y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-ar', '32000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', os.path.join(AQUI, '..', 'audio', 'toques.mp3')], check=True)

if __name__ == '__main__':
    orquesta.banco(); orquesta.sala(); toques(); ruta = os.path.join(AQUI, '..', 'js', 'partitura.js'); s = open(ruta).read()
    s = re.sub(r'export const PASO = .*;', f'export const PASO = {PASO};', s); open(ruta, 'w').write(re.sub(r'export const TOQUES = .*;', lambda _: f'export const TOQUES = {json.dumps(TOQUES, separators=(",", ":"))};', s))
