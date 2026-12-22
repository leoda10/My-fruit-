"""Arregla y graba la música de Géiser con la orquesta de muestras de orquesta.py. Las partituras están en temas.py.

    apt install fluidsynth fluid-soundfont-gm ffmpeg && pip install mido numpy scipy soundfile pyloudnorm librosa
    git clone https://github.com/sgossner/VSCO-2-CE && VSCO=…/VSCO-2-CE python componer.py [tema[nivel] ...]

De cada tema salen tres grabaciones con los mismos compases: 0 tranquila, 1 tensa, 2 desesperada; el juego salta de una a otra en la barra.
Cada una se graba «en círculo»: la cola del final ya suena al principio, así que el bucle no tiene costura.
La mezcla se hace midiendo: cada grupo (melodía, armonía, bajo, adornos, velo, percusión) se lleva a su sonoridad respecto a la melodía.
"""
import json, os, random, re, subprocess, sys, tempfile
import numpy as np, pyloudnorm, soundfile as sf
from scipy.signal import butter, sosfilt
import orquesta; from orquesta import SR, tocar
from temas import TEMAS

AQUI = os.path.dirname(os.path.abspath(__file__)); SALIDA = os.path.join(AQUI, '..', 'audio'); PRE = 0.4; LUFS = [-24.5, -23.0, -21.0]; SUBE = [0, 0, 1]
# sonoridad de cada grupo respecto a la melodía (dB), por versión
MEZCLA = dict(mel=(0, 0, 0), arm=(-10, -9, -9), bajo=(-9, -8, -7.5), ador=(-7, -7, -8), velo=(-14, -13.5, -13), perc=(-15, -12, -9.5))

class Arreglo:
    def __init__(self, tema, nivel):
        f, bpm = TEMAS[tema]; self.p = f(); self.n = nivel; self.neg = 60 / bpm[nivel]; self.az = random.Random(f'{tema}{nivel}'); self.ev = {}; self.C = self.p['pulso']; self.L = self.p['compases'] * self.C
    def pon(self, g, inst, t, d, n, v, corte=0.0, fijo=False):
        inst += '_s' if self.n == 0 and inst in ('violin', 'violines', 'violas', 'chelos') else ''   # la versión tranquila lleva las cuerdas con sordina
        s = 0 if fijo else self.az.gauss(0, 0.007); self.ev.setdefault(g, []).append((inst, t * self.neg + s, max(0.05, d * self.neg), n + (0 if fijo else SUBE[self.n]), min(1, max(0.05, v + self.az.gauss(0, 0.018))), corte))
    def arco(self, t):   # las frases de cuatro compases crecen y descansan
        x = (t % (4 * self.C)) / (4 * self.C); return 0.1 * np.sin(np.pi * min(1, x * 1.1)) - 0.03
    def solo(self, notas, a=0, b=None):   # recorte por compases
        b = self.p['compases'] if b is None else b; return [x for x in notas if a * self.C - 0.3 <= x[0] < b * self.C - 1e-6]
    def canta(self, inst, notas, v, oct=0, g='mel', liga=1.0, corta=None):
        """Una melodía ligada: cada nota se funde con la siguiente."""
        fin = -9
        for t, d, ns in notas:
            for n in ns:
                une = abs(t - fin) < 0.02 and corta is None; self.pon(g, inst, t, corta if corta else d * liga + 0.06 / self.neg, n + 12 * oct, v + self.arco(t) + (0.03 if t % self.C < 0.01 else 0), 0.05 if une else 0)
            fin = t + d
    def cuerdas(self, ac, v, insts=('chelos', 'violas', 'violines'), g='arm', oct=0):
        """Acordes tenidos: cada voz guarda la nota mientras no cambia."""
        ult = {}
        for t, d, ns in ac:
            nuevas = {}
            for i, n in enumerate(sorted(ns)):
                k = insts[min(len(insts) - 1, i * len(insts) // max(1, len(ns)))]; e = ult.get((k, n))
                if e and abs(e[0] + e[1] - t) < 0.02 and e[1] < 3 * self.C: e[1] += d; nuevas[(k, n)] = e
                else: nuevas[(k, n)] = [t, d, k, n]
            for q, e in ult.items():
                if nuevas.get(q) is not e: self.pon(g, e[2], e[0], e[1] + 0.12 / self.neg, e[3] + 12 * oct, v + self.arco(e[0]) * 0.7)
            ult = nuevas
        for e in ult.values(): self.pon(g, e[2], e[0], e[1] + 0.12 / self.neg, e[3] + 12 * oct, v)
    def rasgueo(self, inst, ac, v, g='ador', oct=0, d=None, gap=0.035):
        for t, dd, ns in ac:
            for i, n in enumerate(sorted(ns)): self.pon(g, inst, t + i * gap / self.neg, d or dd, n + 12 * oct, v + self.arco(t) * 0.7 - i * 0.01)
    def bajo(self, inst, ba, v, d=1.0, oct=0, corta=None): [self.pon('bajo', inst, t, corta or dd * d, n + 12 * oct, v + (0.05 if t % self.C < 0.01 else 0)) for t, dd, ns in ba for n in ns]
    def golpes(self, inst, donde, v, cada=1, a=0, b=None, n=60, g='perc'): [self.pon(g, inst, c * self.C + x, 0.4, n, v, 0, True) for c in range(a, b or self.p['compases'], cada) for x in donde]
    def raices(self): return [(t * self.C, r) for t, r, m in self.p['acordes']]
    def raiz(self, t): return [r for q, r in self.raices() if q <= t + 0.01][-1]
    def timbales(self, donde, v, cada=1, a=0): [self.pon('perc', 'timbal', c * self.C + x, 1.2, 41 + (self.raiz(c * self.C + x) - 41) % 12, v) for c in range(a, self.p['compases'], cada) for x in donde]
    def redobles(self, compases, v): [self.pon('perc', 'redoble', c * self.C, self.C * 0.96, 41 + (self.raiz(c * self.C) - 41) % 12, v) for c in compases]
    def corre(self, inst, ac, paso, v, oct=0, g='ador', dib=(0, 1, 2, 1), d=0.8):   # acordes deshechos en notas rápidas
        for t, dd, ns in ac:
            ns = sorted(ns); i = 0
            while i * paso < dd - 1e-6: self.pon(g, inst, t + i * paso, paso * d, ns[dib[i % len(dib)] % len(ns)] + 12 * oct, v + (0.1 if i % len(dib) == 0 else 0) + self.arco(t) * 0.6); i += 1
    def brillo(self, inst, compases, v, oct=2, n=5, paso=0.09, g='velo'):   # notas del acorde que suben y se pierden
        for c in compases:
            r = self.raiz(c * self.C); m = [q for q in self.p['acordes'] if q[0] <= c + 0.01][-1][2]; esc = [48 + (r - 48) % 12 + x + 12 * k for k in range(4) for x in (0, 3 if m else 4, 7)]
            for i in range(n): self.pon(g, inst, c * self.C + i * paso / self.neg, 2, esc[i] + 12 * (oct - 1), v - i * 0.03)
    def eco(self, inst, notas, v, atras, oct=1): self.canta(inst, [(t + atras, d, ns) for t, d, ns in notas], v, oct, 'velo')

def desarma(ac):   # quita la nota grave si el acorde tiene más de tres
    return [(t, d, sorted(ns)[-3:]) for t, d, ns in ac]

def biblioteca(A):
    p, s = A.p, A.solo; m, ac, ba = p['mel'], p['ac'], p['ba']
    A.canta('flautavib', s(m, 4, 12), 0.5); A.canta('oboe', s(m, 12, 21), 0.42); A.canta('violines', s(m, 21, 31), 0.4); A.canta('flauta', s(m, 21, 31), 0.4); A.canta('flautavib', s(m, 31), 0.5); A.canta('violines', s(m, 31), 0.32); A.canta('celesta', s(m, 12, 21), 0.3, 1, 'velo')
    A.rasgueo('arpa', ac, 0.5); A.cuerdas([(t - 1, 3, n) for t, d, n in ac if (t - 1) % 3 == 0], 0.26); A.bajo('arpa', ba, 0.55); A.bajo('bajos', ba, 0.3)
    A.cuerdas([(t - 1, 3, sorted(n)[-2:]) for t, d, n in s(ac, 0, 4) + s(ac, 21, 39) if (t - 1) % 3 == 0], 0.35, ('coro',), 'velo', 1); A.brillo('celesta', (0, 8, 21, 31), 0.3); A.golpes('lluvia', (0,), 0.3, a=0, b=1); A.golpes('triangulo', (0,), 0.3, 13, 4)

def caperucita(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba = p['mel'], p['ac'], p['ba']; X = 0.32
    niebla = [(k * 16, 16, [66, 71] if x == 'A' else [66, 73]) for k, x in enumerate(p['forma'])]
    if n == 0:
        A.canta('cpizz', s(m, 0, 16), 0.55, 0, corta=X); A.canta('fagotst', s(m, 0, 8), 0.4, 0, corta=X); A.canta('fagotst', s(m, 8, 16), 0.45, 0, corta=X); A.canta('vpizz', s(m, 16, 24), 0.55, 2, corta=X); A.canta('cpizz', s(m, 16, 32), 0.45, 0, corta=X); A.canta('oboe', s(m, 24, 32), 0.32, 2, corta=0.26); A.canta('vpizz', s(m, 24, 32), 0.5, 2, corta=X)
        A.bajo('bpizz', [x for x in ba if x[0] % 2 == 0], 0.5, corta=0.6); A.rasgueo('apizz', s(ac, 16), 0.32, 'arm', d=0.3, gap=0.004); A.rasgueo('arpa', [x for x in s(ac, 0, 16) if x[0] % 4 == 3], 0.3, 'ador', 1); A.cuerdas(niebla, 0.25, ('vtrem',), 'velo', 1); A.cuerdas(niebla, 0.3, ('coro',), 'velo'); A.brillo('celesta', (3, 7, 11, 15, 19, 23, 27, 31), 0.34, 2, 4, 0.12, 'ador'); A.golpes('triangulo', (3,), 0.3, 4, 3); A.golpes('roce', (0,), 0.3, 16)
    elif n == 1:
        A.canta('cspic', s(m, 0, 16), 0.6, 0, corta=X); A.canta('fagotst', s(m, 0, 16), 0.5, 0, corta=X); A.canta('vspic', s(m, 8, 32), 0.55, 2, corta=X); A.canta('oboe', s(m, 16, 32), 0.4, 2, corta=0.26); A.canta('clarinete', s(m, 24, 32), 0.36, 1, corta=0.26); A.bajo('bpizz', ba, 0.6, corta=0.6); A.rasgueo('apizz', ac, 0.42, 'arm', d=0.3, gap=0.004); A.cuerdas(niebla, 0.36, ('vtrem',), 'velo', 1)
        A.canta('trompa', [(k * 16 + 12, 4, [54, 59] if x == 'A' else [54, 58]) for k, x in enumerate(p['forma'])], 0.35, 0, 'velo'); A.timbales((0,), 0.35, 2); A.golpes('triangulo', (1, 3), 0.25, 1, 16); A.brillo('arpa', (7, 15, 23, 31), 0.4, 1, 8, 0.05, 'ador')
    else:
        A.canta('cspic', m, 0.8, 1, corta=X); A.canta('vspic', m, 0.8, 2, corta=X); A.canta('oboe', m, 0.5, 2, corta=0.26); A.canta('piccolo', s(m, 16, 32), 0.4, 3, corta=0.26); A.canta('trompa', s(m, 16, 32), 0.6, 1, corta=0.3); A.bajo('tuba', ba, 0.6, corta=0.6); A.bajo('cspic', ba, 0.8, corta=0.4, oct=1); A.rasgueo('trombon', ac, 0.55, 'arm', d=0.4, gap=0); A.rasgueo('aspic', ac, 0.7, 'arm', d=0.3, gap=0); A.cuerdas(niebla, 0.6, ('vtrem', 'atrem'), 'velo', 1); A.cuerdas(s(niebla, 16), 0.5, ('coroa',), 'velo')
        A.timbales((0, 2), 0.6); A.timbales((3,), 0.4, 2, 1); A.golpes('plato', (0,), 0.5, 8, 7); A.golpes('caja', (1, 3), 0.4, 1, 16); A.golpes('bombo', (0,), 0.5, 4)

def isla(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba = p['mel'], p['ac'], p['ba']
    def olas(inst, v, oct=0):
        for (t, d, [b]), (_, _, ns) in zip(ba, ac):
            for i, x in enumerate((b, sorted(ns)[0], sorted(ns)[1])): A.pon('ador', inst, t + i, 2.4, x + 12 * oct, v + (0.12 if i == 0 else 0) + A.arco(t))
            if t % 6 == 3: A.pon('ador', inst, t + 1, 1.6, sorted(ns)[2] + 12 * oct, v - 0.05)
    if n == 0:
        A.canta('oboe', s(m, 0, 8), 0.42); A.canta('flauta', s(m, 8, 16), 0.5); A.canta('violin', s(m, 16, 24), 0.42); A.canta('flauta', s(m, 24, 32), 0.45); A.canta('oboe', s(m, 24, 32), 0.32); olas('arpa', 0.45); A.cuerdas(ac, 0.24); A.bajo('bajos', ba, 0.28); A.cuerdas(s(ac, 16), 0.34, ('coro',), 'velo'); A.golpes('roce', (0,), 0.4, 8); A.brillo('celesta', (7, 15, 23, 31), 0.3, 2, 5, 0.1); A.eco('celesta', s(m, 8, 16), 0.2, 0, 1)
    elif n == 1:
        A.canta('violines', s(m, 0, 16), 0.5); A.canta('oboe', s(m, 0, 16), 0.42); A.canta('trompa', s(m, 16, 32), 0.5, -1); A.canta('violines', s(m, 16, 32), 0.55); olas('arpa', 0.5); A.corre('vpizz', ac, 1, 0.42, 0, 'ador', (0, 1, 2)); A.cuerdas(ac, 0.36); A.bajo('bpizz', ba, 0.6, corta=2); A.bajo('chelos', ba, 0.35); A.cuerdas(ac, 0.36, ('coro',), 'velo'); A.timbales((0,), 0.32, 2); A.golpes('pandereta', (3,), 0.25)
    else:
        A.canta('violines', m, 0.75); A.canta('trompa', m, 0.7, -1); A.canta('flauta', m, 0.5, 1); A.canta('trombon', s(m, 16, 32), 0.5, -1); A.corre('aspic', ac, 1, 0.7, 0, 'ador', (0, 1, 2, 1, 2, 1)); A.corre('cspic', ac, 1, 0.7, -1, 'ador', (0, 2, 1)); A.cuerdas(ac, 0.6, ('ctrem', 'atrem', 'vtrem')); A.bajo('tuba', ba, 0.55, 0.8); A.bajo('cspic', ba, 0.8, corta=0.6); A.cuerdas(ac, 0.55, ('coroa',), 'velo'); A.timbales((0, 3), 0.55); A.timbales((5,), 0.4, 2, 1); A.golpes('plato', (0,), 0.5, 8, 7); A.golpes('bombo', (0,), 0.5, 2)

def alicia(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba, ar = p['mel'], p['ac'], p['ba'], p['ar']
    if n == 0:
        A.canta('arpa', ar, 0.45, 0, 'ador', 1.6); A.canta('celesta', s(ar, 0, 2) + s(ar, 16, 18), 0.32, 1, 'ador'); A.canta('flauta', s(m, 2, 10), 0.48); A.canta('clarinete', s(m, 10, 16), 0.45); A.canta('violines', s(m, 14, 26), 0.42); A.canta('flautavib', s(m, 16, 26), 0.45); A.cuerdas(ac, 0.24); A.bajo('bajos', ba, 0.26); A.cuerdas(desarma(s(ac, 0, 2) + s(ac, 16)), 0.34, ('coro',), 'velo'); A.eco('celesta', s(m, 5, 10), 0.26, 0, 1); A.golpes('lluvia', (0,), 0.3, 16); A.golpes('triangulo', (0,), 0.3, 8, 5)
    elif n == 1:
        A.canta('arpa', ar, 0.5, 0, 'ador', 1.4); A.canta('vpizz', [x for x in ar if x[2][0] > 55], 0.42, 0, 'ador', corta=0.4); A.canta('clarinete', m, 0.5); A.canta('violines', m, 0.5); A.canta('oboe', s(m, 12, 26), 0.42); A.cuerdas(ac, 0.36); A.bajo('bpizz', ba, 0.6, corta=1); A.bajo('chelos', ba, 0.34); A.cuerdas(desarma(ac), 0.36, ('coro',), 'velo'); A.eco('glock', s(m, 5, 10), 0.24, 0, 1); A.golpes('triangulo', (0, 2), 0.3); A.timbales((0,), 0.3, 2)
    else:
        A.canta('marimba', ar, 0.6, 0, 'ador', corta=0.4); A.canta('aspic', ar, 0.6, 0, 'ador', corta=0.3); A.canta('violines', m, 0.75, 0); A.canta('flauta', m, 0.55, 1); A.canta('trompa', m, 0.55, -1); A.canta('xilofono', s(m, 5, 16), 0.35, 1, 'velo'); A.cuerdas(ac, 0.6, ('ctrem', 'atrem', 'vtrem')); A.bajo('tuba', ba, 0.5, 0.8); A.bajo('cspic', [(t + x, 0.5, ns) for t, d, ns in ba for x in np.arange(0, d, 0.5)], 0.7, corta=0.4, oct=1); A.cuerdas(desarma(ac), 0.5, ('coroa',), 'velo'); A.timbales((0, 2), 0.5); A.golpes('plato', (0,), 0.5, 8, 7); A.golpes('caja', (1, 3), 0.35)

def leguas(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba, ar = p['mel'], p['ac'], p['ba'], p['ar']; coro = [(t, d, sorted(x)[-2:]) for t, d, x in ac]
    if n == 0:
        A.canta('arpa', ar, 0.42, 0, 'ador', 2.2); A.canta('trompa', s(m, 4, 15), 0.42); A.canta('clarinete', s(m, 4, 9), 0.3); A.canta('clarinete', s(m, 14, 22), 0.46); A.canta('chelos', s(m, 21, 23), 0.45); A.canta('violines', s(m, 23, 28), 0.36); A.canta('trompa', s(m, 23, 28), 0.36); A.cuerdas(ac, 0.2, ('violas', 'violas', 'violines')); A.bajo('bajos', ba, 0.4); A.bajo('chelos', ba, 0.36, oct=1); A.cuerdas(coro, 0.4, ('coro',), 'velo'); A.golpes('gong', (0,), 0.15, 14); A.brillo('vibra', (0, 8, 14, 22), 0.3, 2, 4, 0.22); A.golpes('roce', (0,), 0.3, 9, 4)
    elif n == 1:
        A.canta('arpa', ar, 0.45, 0, 'ador', 1.8); A.canta('apizz', ar, 0.45, 0, 'ador', corta=0.4); A.canta('violines', m, 0.5); A.canta('trompa', m, 0.45); A.canta('oboe', s(m, 14, 28), 0.35); A.cuerdas(ac, 0.34, ('ctrem', 'atrem', 'vtrem')); A.bajo('bajos', ba, 0.5); A.bajo('chelos', ba, 0.45, oct=1); A.cuerdas(coro, 0.42, ('coro',), 'velo'); A.timbales((0,), 0.34, 2); A.golpes('gong', (0,), 0.2, 14)
    else:
        A.canta('aspic', ar, 0.7, 0, 'ador', corta=0.3); A.canta('vspic', ar, 0.6, 1, 'ador', corta=0.3); A.canta('violines', m, 0.8, 0); A.canta('trompa', m, 0.7); A.canta('trombon', m, 0.55, -1); A.canta('flauta', m, 0.45, 1); A.cuerdas(ac, 0.6, ('ctrem', 'atrem', 'vtrem')); A.bajo('tuba', ba, 0.6); A.bajo('ctrem', ba, 0.6, oct=1); A.cuerdas(coro, 0.6, ('coroa',), 'velo'); A.cuerdas(ac, 0.4, ('organo',), 'velo'); A.timbales((0, 2, 3), 0.55); A.redobles(range(7, 28, 8), 0.4); A.golpes('plato', (0,), 0.5, 8, 7); A.golpes('gong', (0,), 0.5, 14)

def nieves(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba, v2 = p['mel'], p['ac'], p['ba'], p['v2']
    if n == 0:
        A.canta('celesta', m, 0.45, 1, liga=1.6); A.canta('arpa', m, 0.4, 0, liga=1.6); A.canta('musica', s(m, 40, 48), 0.3, 1); A.canta('violin', s(v2, 4, 12), 0.34); A.canta('clarinete', s(v2, 12, 28), 0.42); A.canta('flautavib', s(v2, 28, 44), 0.42); A.cuerdas(s(ac, 4), 0.24); A.bajo('bajos', s(ba, 8), 0.3); A.rasgueo('arpa', [(t, d, x) for t, d, x in s(ac, 8) if t % 6 == 0], 0.32); A.cuerdas(s(ac, 0, 4) + s(ac, 12), 0.4, ('coro',), 'velo'); A.golpes('cascabel', (0,), 0.25, 4, 4); A.golpes('triangulo', (0,), 0.3, 8); A.golpes('lluvia', (0,), 0.3, 24)
    elif n == 1:
        A.canta('vpizz', m, 0.55, 0, corta=0.4); A.canta('celesta', m, 0.4, 1); A.canta('clarinete', m, 0.36); A.canta('violines', s(v2, 4), 0.5); A.canta('trompa', s(v2, 12, 44), 0.42, -1); A.cuerdas(ac, 0.36); A.bajo('bpizz', [(t + x, 1, ns) for t, d, ns in ba for x in (0, 2)], 0.55, corta=0.8); A.bajo('chelos', ba, 0.36, oct=0); A.cuerdas(s(ac, 4), 0.4, ('coro',), 'velo'); A.golpes('cascabel', (0, 1, 2), 0.22); A.timbales((0,), 0.34, 2)
    else:
        A.canta('vspic', m, 0.8, 1, corta=0.4); A.canta('aspic', m, 0.75, 0, corta=0.4); A.canta('glock', m, 0.4, 1); A.canta('oboe', m, 0.45, 0, corta=0.35); A.canta('trompa', s(v2, 4), 0.7, 0); A.canta('violines', s(v2, 4), 0.7, 1); A.cuerdas(ac, 0.6, ('ctrem', 'atrem', 'vtrem')); A.bajo('tuba', ba, 0.6, 0.8); A.bajo('cspic', [(t + x, 0.5, ns) for t, d, ns in ba for x in (0, 1, 1.5, 2)], 0.75, corta=0.4, oct=1); A.cuerdas(s(ac, 4), 0.6, ('coroa',), 'velo'); A.timbales((0, 1, 2), 0.5); A.golpes('plato', (0,), 0.5, 8, 7); A.golpes('bombo', (0,), 0.5, 2); A.golpes('cascabel', (0, 1, 2), 0.35)

def noches(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba = p['mel'], p['ac'], p['ba']; pedal = [(t, d, [x[0] + 12]) for t, d, x in ba]; largo = [(t, 4, x) for t, d, x in ac if t % 4 == 1]; largo = [(t - 1, 4, x) for t, _, x in largo]
    if n == 0:
        A.canta('oboe', s(m, 0, 9), 0.46); A.canta('clarinete', s(m, 9, 13), 0.44, 0); A.canta('violin', s(m, 13, 19), 0.42); A.canta('flautavib', s(m, 19, 23), 0.46); A.canta('oboe', s(m, 23, 27), 0.42); A.canta('flauta', s(m, 23, 27), 0.3, 0); A.rasgueo('arpa', ac, 0.45, 'ador', 0, 1.6, 0.045); A.bajo('arpa', ba, 0.55); A.bajo('bajos', ba, 0.34); A.cuerdas(largo, 0.22, ('violas',)); A.cuerdas(largo, 0.4, ('coro',), 'velo'); A.cuerdas([(t, d, [x[0] + 24]) for t, d, x in pedal], 0.2, ('vtrem',), 'velo'); A.golpes('pandereta', (0,), 0.2, 9); A.golpes('gong', (0,), 0.12, 27); A.brillo('celesta', (8, 12, 18, 22), 0.3, 2, 6, 0.08, 'ador'); A.golpes('lluvia', (2,), 0.3, 13)
    elif n == 1:
        A.canta('oboe', m, 0.5); A.canta('violines', m, 0.5); A.canta('clarinete', m, 0.4, -1); A.rasgueo('arpa', ac, 0.5, 'ador', 0, 1.4, 0.03); A.bajo('bpizz', [(t + x, 1, ns) for t, d, ns in ba for x in (0, 1.5, 3)], 0.6, corta=0.9); A.bajo('chelos', ba, 0.4, oct=1); A.cuerdas(largo, 0.34, ('atrem',)); A.cuerdas(largo, 0.4, ('coro',), 'velo'); A.golpes('bombo', (0, 2.5), 0.25); A.golpes('pandereta', (1, 2, 3.5), 0.25); A.golpes('madera', (1.5, 3), 0.3)
    else:
        A.canta('violines', m, 0.8, 0); A.canta('oboe', m, 0.6); A.canta('trompa', m, 0.65, -1); A.canta('piccolo', m, 0.35, 1); A.corre('aspic', largo, 0.5, 0.65, 0, 'ador', (0, 2, 1, 2)); A.corre('arpa', largo, 0.25, 0.4, 0, 'ador', (0, 1, 2, 1)); A.bajo('tuba', ba, 0.6, 0.8); A.bajo('cspic', [(t + x, 0.5, ns) for t, d, ns in ba for x in (0, 1, 1.5, 2.5, 3)], 0.8, corta=0.4, oct=1); A.cuerdas(largo, 0.6, ('ctrem', 'atrem', 'vtrem')); A.cuerdas(largo, 0.55, ('coroa',), 'velo'); A.golpes('bombo', (0, 2.5), 0.55); A.timbales((0, 2.5), 0.5); A.golpes('pandereta', (1, 1.5, 2, 3, 3.5), 0.4); A.golpes('caja', (1, 3), 0.35); A.golpes('plato', (0,), 0.5, 9, 8)

def oz(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba, e, i, me = p['mel'], p['ac'], p['ba'], p['eco'], p['intro'], p['metal']; metal = ('tuba', 'trombon', 'trombon', 'trompa', 'trompa')
    A.cuerdas(me, (0.28, 0.4, 0.55)[n], metal, 'mel'); A.canta('violines' if n else 'violin', i, 0.3 + 0.12 * n)
    if n == 0:
        A.canta('oboe', s(m, 6, 10), 0.46); A.canta('clarinete', s(m, 10, 14), 0.44); A.canta('violines', s(m, 10, 14), 0.3); A.canta('oboe', s(m, 14, 18), 0.46); A.canta('trompa', e, 0.36, -1); A.canta('flautavib', e, 0.4); A.cuerdas(ac, 0.24); A.bajo('bajos', ba, 0.3); A.rasgueo('arpa', ac, 0.42, 'ador', 0, 3, 0.06); A.bajo('arpa', ba, 0.5); A.cuerdas(s(ac, 10), 0.38, ('coro',), 'velo'); A.brillo('celesta', (6, 10, 14, 18), 0.32, 2, 5, 0.11, 'velo'); A.golpes('roce', (0,), 0.3, 10); A.golpes('gong', (0,), 0.1, 20); A.golpes('lluvia', (0,), 0.3, 8, 6)
    elif n == 1:
        A.canta('violines', s(m, 6), 0.5); A.canta('oboe', s(m, 6), 0.42); A.canta('trompa', s(m, 10, 14), 0.45, -1); A.canta('clarinete', e, 0.45); A.canta('flauta', e, 0.45); A.cuerdas(ac, 0.36); A.corre('apizz', ac, 0.5, 0.42, 0, 'ador', (0, 1, 2, 1)); A.corre('arpa', ac, 0.5, 0.4, 1, 'ador', (0, 1, 2, 1)); A.bajo('bpizz', ba, 0.6, corta=1); A.bajo('chelos', ba, 0.36); A.cuerdas(ac, 0.4, ('coro',), 'velo'); A.redobles((0, 1, 2, 3), 0.25); A.timbales((0,), 0.32, 1, 4)
    else:
        A.canta('trompa', s(m, 6), 0.75); A.canta('violines', s(m, 6), 0.75, 1); A.canta('trombon', s(m, 14), 0.55, -1); A.canta('violines', e, 0.75, 1); A.canta('trompa', e, 0.7); A.corre('vspic', ac, 0.25, 0.65, 1, 'ador', (0, 1, 2, 1)); A.corre('aspic', ac, 0.25, 0.65, 0, 'ador', (2, 1, 0, 1)); A.corre('cspic', ac, 0.5, 0.7, -1, 'ador', (0, 2)); A.cuerdas(ac, 0.6, ('ctrem', 'atrem', 'vtrem')); A.bajo('tuba', ba, 0.6); A.bajo('ctrem', ba, 0.6, oct=1); A.cuerdas(ac, 0.55, ('coroa',), 'velo'); A.cuerdas(me, 0.6, ('ctrem', 'atrem', 'vtrem')); A.redobles((0, 1, 2, 3, 9, 13, 17), 0.4); A.timbales((0, 2, 3), 0.5, 1, 4); A.golpes('plato', (0,), 0.5, 4, 3); A.golpes('bombo', (0,), 0.5, 2, 4)

def polilla(A):
    p, s, n = A.p, A.solo, A.n; m, ac, ba, ar = p['mel'], p['ac'], p['ba'], p['ar']
    if n == 0:
        A.canta('flauta', s(m, 1, 5), 0.5); A.canta('flautavib', s(m, 5, 9), 0.48); A.canta('clarinete', s(m, 9, 13), 0.42, 0); A.canta('flauta', s(m, 9, 13), 0.42); A.canta('violines', s(m, 13, 17), 0.42); A.canta('oboe', s(m, 17, 21), 0.42); A.canta('flautavib', s(m, 21, 25), 0.48); A.canta('cpizz', ar, 0.42, 0, 'ador', corta=0.5); A.canta('arpa', ar, 0.42, 0, 'ador', 1.5); A.cuerdas(ac, 0.2); A.bajo('bajos', ba, 0.28); A.cuerdas(s(ac, 0, 5) + s(ac, 13), 0.4, ('coro',), 'velo'); A.eco('musica', s(m, 5, 9) + s(m, 17, 21), 0.28, 0, 1); A.golpes('triangulo', (0,), 0.3, 4, 1); A.golpes('lluvia', (0,), 0.3, 25)
    elif n == 1:
        A.canta('flauta', s(m, 0, 13), 0.5); A.canta('violines', m, 0.48); A.canta('oboe', s(m, 9, 25), 0.42); A.canta('cpizz', ar, 0.5, 0, 'ador', corta=0.5); A.canta('apizz', ar, 0.42, 1, 'ador', corta=0.4); A.canta('arpa', ar, 0.4, 1, 'ador', 1.2); A.cuerdas(ac, 0.36); A.bajo('bpizz', ba, 0.55, corta=0.9); A.bajo('chelos', ba, 0.34); A.cuerdas(ac, 0.4, ('coro',), 'velo'); A.eco('celesta', s(m, 5, 13), 0.25, 0, 1); A.timbales((0,), 0.32, 2); A.golpes('madera', (1, 3), 0.22)
    else:
        A.canta('violines', m, 0.8, 0); A.canta('trompa', m, 0.7, 0); A.canta('flauta', m, 0.5, 1); A.canta('oboe', m, 0.5); A.canta('cspic', ar, 0.7, 0, 'ador', corta=0.4); A.canta('aspic', ar, 0.6, 1, 'ador', corta=0.35); A.cuerdas(ac, 0.6, ('ctrem', 'atrem', 'vtrem')); A.bajo('tuba', ba, 0.55, 0.8); A.bajo('bpizz', ba, 0.8, corta=0.8); A.cuerdas(ac, 0.55, ('coroa',), 'velo'); A.cuerdas(ac, 0.35, ('organo',), 'velo'); A.timbales((0, 2, 3.5), 0.5); A.golpes('plato', (0,), 0.5, 8, 7); A.golpes('caja', (1, 3), 0.35); A.golpes('bombo', (0,), 0.5, 2)

# ------------------------------------------------------------ remates cortos de final de nivel
def remate(gana):
    az = random.Random(3); ev = []; pon = lambda i, t, d, n, v, c=0.0: ev.append((i, t + az.gauss(0, 0.006), d, n, v, c))
    if gana:   # amanece: el arpa sube, las cuerdas abren un acorde de re y la celesta se queda arriba
        for k, n in enumerate((50, 57, 62, 66, 69, 74, 78, 81, 86, 90)): pon('arpa', 0.05 + k * 0.07, 3, n, 0.6 - k * 0.012)
        for t, d, ch, b in ((0.0, 1.5, (59, 62, 67, 74), 43), (1.5, 1.0, (61, 64, 69, 73), 45), (2.5, 3.0, (57, 62, 66, 78), 38)):
            for n, i in zip(ch, ('violas', 'violas', 'violines', 'violines')): pon(i, t, d + 0.1, n, 0.5)
            pon('bajos', t, d, b, 0.5); pon('chelos', t, d, b + 12, 0.5); [pon('coro', t, d, n, 0.4) for n in ch[1:]]
        for t, d, n in ((0.0, 0.75, 74), (0.75, 0.75, 79), (1.5, 0.5, 78), (2.0, 0.5, 76), (2.5, 2.6, 81)): pon('flautavib', t, d + 0.05, n, 0.6); pon('trompa', t, d + 0.05, n - 12, 0.45); pon('celesta', t, d, n + 12, 0.4)
        pon('timbal', 2.5, 2, 50, 0.4); pon('triangulo', 2.5, 2, 60, 0.4); pon('lluvia', 2.3, 3, 60, 0.4); [pon('celesta', 3.2 + k * 0.16, 1.6, n, 0.34 - k * 0.03) for k, n in enumerate((86, 90, 93, 98 - 2))]
        return tocar(ev, 8.4, az, False)
    # se cierra el libro: baja el clarinete y las cuerdas se apagan en menor, con una luz al final
    for t, d, n in ((0, 0.8, 69), (0.8, 0.8, 65), (1.6, 1.0, 64), (2.6, 2.8, 62)): pon('clarinete', t, d + 0.05, n, 0.45); pon('chelos', t, d + 0.05, n - 12, 0.4)
    for t, d, ch, b in ((0, 1.6, (53, 57, 62), 38), (1.6, 1.0, (52, 55, 61), 45), (2.6, 3.0, (53, 57, 62), 38)): [pon('violas', t, d + 0.1, n, 0.3) for n in ch]; pon('bajos', t, d, b, 0.4); [pon('coro', t, d, n + 12, 0.34) for n in ch]
    for k, n in enumerate((62, 65, 69, 74)): pon('arpa', 2.7 + k * 0.17, 3, n, 0.4 - k * 0.04)
    pon('timbal', 2.6, 2, 50, 0.25); pon('celesta', 4.1, 2, 81, 0.3); pon('celesta', 4.45, 2, 86, 0.26); return tocar(ev, 8.4, az, False)

def limpia(y): y = sosfilt(butter(2, 32, 'high', fs=SR, output='sos'), y, axis=0); return y + 0.16 * sosfilt(butter(1, 3500, 'high', fs=SR, output='sos'), y, axis=0)
def suena(y): return pyloudnorm.Meter(SR).integrated_loudness(y)
def guardar(nombre, y, lufs=None, kbps=88, canales=2):
    if lufs is not None: y = y * 10 ** ((lufs - suena(y)) / 20)
    pico = np.abs(y).max()
    if pico > 0.6: y = np.where(np.abs(y) > 0.45, np.sign(y) * (0.45 + 0.2 * np.tanh((np.abs(y) - 0.45) / 0.2)), y)
    os.makedirs(SALIDA, exist_ok=True)
    with tempfile.TemporaryDirectory() as d: sf.write(d + '/a.wav', y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', d + '/a.wav', '-ar', '32000', '-ac', str(canales), '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', os.path.join(SALIDA, nombre + '.mp3')], check=True)

def grabar(tema, n):
    A = Arreglo(tema, n); globals()[tema](A); L = A.L * A.neg; pistas = {g: tocar(ev, L, A.az) for g, ev in A.ev.items()}; base = suena(pistas['mel']); y = 0
    for g, x in pistas.items(): s = suena(x); y = y + x * (10 ** ((base + MEZCLA[g][n] - s) / 20) if np.isfinite(s) else 0)
    N = len(y); y = np.concatenate([y, y, y[:SR]]); y = limpia(y)[N - round(PRE * SR):]; guardar(f'{tema}{n}', y[:round((L + 2 * PRE) * SR)], LUFS[n]); return dict(tema=tema, nivel=n, compas=round(A.C * A.neg, 5), compases=A.p['compases'], acordes=[[round(t, 3), r, m] for t, r, m in A.p['acordes']])

TOQUES = [(i, n) for i, l in dict(arpa=range(48, 97, 4), celesta=range(60, 97, 4), glock=range(80, 101, 4), fagot=range(43, 60, 4), trompa=range(48, 69, 4), timbal=(41, 46, 50)).items() for n in l] + [('percusion', n) for n in (76, 77, 82, 81, 70)]; PASO = 1.6
def toques():
    az = random.Random(5); s = round(PASO * SR); y = np.zeros((len(TOQUES) * s, 2)); de = {76: 'clave', 77: 'madera', 82: 'cascabel', 81: 'triangulo', 70: 'pandereta'}
    for k, (i, n) in enumerate(TOQUES): z = tocar([(de[n] if i == 'percusion' else i, 0.05, 0.9, n, 0.6, 0)], 1.55, az, False, 0.35)[:s]; z = z * 0.5 / max(1e-4, np.abs(z).max()); z[-4000:] *= np.linspace(1, 0, 4000)[:, None]; y[k * s:k * s + len(z)] = z
    guardar('toques', y, None, 64, 1)

def tarea(q):
    if q == 'toques': return toques()
    if q in ('gana', 'pierde'): return guardar(q, limpia(remate(q == 'gana')), -22)
    return grabar(q[:-1], int(q[-1]))
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    todo = [f'{k}{n}' for k, (_, b) in TEMAS.items() for n in range(len(b))] + ['gana', 'pierde', 'toques']; quien = [q for q in todo if not sys.argv[1:] or q in sys.argv[1:] or q[:-1] in sys.argv[1:]]; orquesta.banco(); orquesta.sala()
    with ProcessPoolExecutor(4, max_tasks_per_child=3) as ex: r = [x for x in ex.map(tarea, quien) if x]
    ruta = os.path.join(AQUI, '..', 'js', 'partitura.js'); vieja = json.loads(re.search(r'FICHA = (.*);', open(ruta).read())[1]) if os.path.exists(ruta) else {}; ficha = {k: vieja.get(k, {}) for k in TEMAS}
    for x in r: f = ficha[x['tema']]; f['compases'] = x['compases']; f.setdefault('compas', [0, 0, 0])[x['nivel']] = x['compas']; f['acordes'] = x['acordes']
    with open(ruta, 'w') as s: s.write('// Lo escribe musica/componer.py: compases, segundos por compás en cada versión y acordes [compás, raíz, menor] de cada tema.\n' + f'export const PRE = {PRE};\nexport const FICHA = {json.dumps(ficha, separators=(",", ":"))};\n' + f'export const PASO = {PASO};\nexport const TOQUES = {json.dumps(TOQUES, separators=(",", ":"))};\n')
    print('grabado:', ' '.join(quien))
