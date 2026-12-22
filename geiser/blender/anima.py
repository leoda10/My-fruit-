"""Animación: cada gesto es un juego de curvas sobre controles (caderas, columna, manos, pies, cara) y se resuelve a rotaciones de huesos.

Todo se escribe en el espacio del personaje: x a su izquierda, y hacia atrás, z arriba; tiempos en segundos; giros en grados.
"""
import math, numpy as np
from scipy.interpolate import PchipInterpolator, CubicSpline
FPS = 30
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def E(v):
    """(cabeceo adelante +, ladeo hacia su izquierda +, giro hacia su izquierda +) en grados."""
    p, l, g = np.radians(v); return Rz(g) @ Ry(l) @ Rx(p)
def eje(u, a): u = u / np.linalg.norm(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def un(v): return v / max(1e-9, np.linalg.norm(v))
def marco(d, p): d = un(d); n = un(np.cross(d, p)); return np.stack([d, n, np.cross(d, n)], 1)

class Gesto:
    """Curvas de un gesto. dur: segundos. bucle: si se repite."""
    def __init__(s, dur, bucle=False, base=None): s.dur, s.bucle, s.C = dur, bucle, {}; s.base = base or {}
    def k(s, c, *l, suave=False):
        """Claves de un canal: (tiempo, valor)… suave: curva redonda en vez de con paradas."""
        s.C[c] = (sorted(l, key=lambda q: q[0]), suave); return s
    def onda(s, c, centro, amp, ciclos=1, fase=0.0, arm=0.0):
        """Vaivén que encaja en el bucle."""
        n = 24; f = lambda t: np.asarray(centro, float) + np.asarray(amp, float) * (math.sin(2 * math.pi * (ciclos * t / s.dur + fase)) + arm * math.sin(4 * math.pi * (ciclos * t / s.dur + fase))); s.C[c] = ([(i * s.dur / n, f(i * s.dur / n)) for i in range(n + 1)], True); return s
    def listo(s, retraso):
        s.F = {}
        for c, (l, suave) in s.C.items():
            T = np.array([q[0] for q in l], float); Y = np.array([np.atleast_1d(np.asarray(q[1], float)) for q in l]); d = retraso.get(c, 0)
            if len(T) == 1: s.F[c] = (lambda t, y=Y[0]: y); continue
            if s.bucle:
                if T[-1] - T[0] < s.dur - 1e-6: T = np.r_[T, T[0] + s.dur]; Y = np.r_[Y, Y[:1]]
                if suave: f = CubicSpline(T, np.r_[Y[:-1], Y[:1]], bc_type='periodic'); s.F[c] = lambda t, f=f, T=T, d=d: f((t - d - T[0]) % s.dur + T[0])
                else: f = PchipInterpolator(np.r_[T[:-1] - s.dur, T[:-1], T[:-1] + s.dur, T[0] + 2 * s.dur], np.r_[Y[:-1], Y[:-1], Y[:-1], Y[:1]]); s.F[c] = lambda t, f=f, T=T, d=d: f((t - d - T[0]) % s.dur + T[0])
            else: f = (CubicSpline(T, Y, bc_type='clamped') if suave else PchipInterpolator(T, Y)); s.F[c] = lambda t, f=f, a=T[0], b=T[-1], d=d: f(min(b, max(a, t - d)))
        return s
    def v(s, c, t, omision): f = s.F.get(c); return np.atleast_1d(np.asarray(s.base.get(c, omision), float)) if f is None else f(t)

RETRASO = {'tripa': 0.02, 'pecho': 0.045, 'cuello': 0.075, 'cabeza': 0.10, 'dirL': 0.05, 'dirR': 0.05, 'palL': 0.05, 'palR': 0.05}
class Actor:
    """Resuelve los controles de un gesto sobre el esqueleto de un personaje (P)."""
    def __init__(s, P, base, estilo=None): s.P, s.H, s.base, s.estilo = P, P.huesos, base, estilo or {}; s.n = {h: i for i, h in enumerate(P.orden)}; s.a = {h: P.huesos[h]['a'].astype(float) for h in P.orden}
    def pose(s, g, t):
        """Matrices de mundo (3×3 y posición) de cada hueso en el instante t."""
        H, a = s.H, s.a; v = lambda c, o=0.0: g.v(c, t, s.base.get(c, o)); f = lambda c, o=0.0: float(v(c, o)[0]); L = {}   # L: giro local, desplazamiento, escala
        e = lambda c: E(v(c, (0, 0, 0))); est = f('estira', 1.0); L['raiz'] = (Rz(math.radians(f('gira'))) , v('sitio', (0, 0, 0)), np.array([est ** -0.5, est ** -0.5, est])); L['cadera'] = (e('caderag'), v('cadera', (0, 0, 0)), None)
        for c in ('tripa', 'pecho', 'cuello', 'cabeza'): L[c] = (e(c), None, None)
        W = {}
        def mundo(h):
            if h in W: return W[h]
            q = H[h]; R, d, S = L.get(h, (None, None, None)); R = np.eye(3) if R is None else R; d = np.zeros(3) if d is None else d
            if q['padre'] is None: M, p = np.eye(3), np.zeros(3); b = a[h]
            else: M, p = mundo(q['padre']); b = a[h] - a[q['padre']]
            W[h] = (M @ R @ (np.diag(S) if S is not None else np.eye(3)), p + M @ (b + d)); return W[h]
        extra = getattr(s, 'extra', None)
        if extra: extra(L, v, f)
        RM, RP = mundo('raiz')
        for l, k in (('.L', 1), ('.R', -1)):
            if 'brazo' + l in H:
                m = l[1]; L['hombro' + l] = (E(v('hombro' + m, (0, 0, 0)) * np.array([1, k, k])), None, None); M, p = mundo('hombro' + l); h, c, w = a['brazo' + l], a['antebrazo' + l], a['mano' + l]; A, B = np.linalg.norm(c - h), np.linalg.norm(w - c); Pm, Pp = mundo('pecho'); esp = f('esp' + m, 0.0)   # esp 1: el blanco se mueve con el pecho
                T = v('mano' + m, w * np.array([k, 1, 1])) * np.array([k, 1, 1]); T0 = RP + RM @ T; T1 = Pp + Pm @ (T - a['pecho']); T = T0 + (T1 - T0) * esp; ca = f('cara' + m, 0.0); Cm, Cp = mundo('cabeza') if ca else (Pm, Pp); T = T + (Cp + Cm @ (v('mano' + m, w * np.array([k, 1, 1])) * np.array([k, 1, 1]) - a['cabeza']) - T) * ca; po = RM @ (v('codo' + m, (0.5, 1, -0.45)) * np.array([k, 1, 1])); S = p + M @ (h - a['hombro' + l]); d = T - S; D = np.linalg.norm(d); D = min(max(D, abs(A - B) * 1.05 + 1e-4), (A + B) * 0.995); d = un(d); x = (A * A - B * B + D * D) / (2 * D); y = math.sqrt(max(0, A * A - x * x)); q = un(po - d * (po @ d)); C = S + d * x + q * y; Wn = S + d * D
                p0 = np.array([0.5 * k, 1, -0.45]); G1 = marco(C - S, po) @ marco(c - h, p0).T; G2 = marco(Wn - C, po) @ marco(w - c, p0).T
                d0, q0 = P_ejes(s.P, k); dm = v('dir' + m, (0, 0, 0)); 
                if np.abs(dm).sum() > 0: RH = Cm if ca > 0.5 else RM if esp < 0.5 else Pm; di = RH @ (dm * np.array([k, 1, 1])); pa = RH @ (v('pal' + m, (0, 0, 0)) * np.array([k, 1, 1])); G3 = marco(di, pa) @ marco(d0, q0).T
                else: G3 = G2 @ E(v('muneca' + m, (0, 0, 0)) * np.array([1, k, k]))
                u = un(w - c); r = G2.T @ G3; w4 = np.array([r[2, 1] - r[1, 2], r[0, 2] - r[2, 0], r[1, 0] - r[0, 1]]); tw = 2 * math.atan2(w4 @ u, 1 + np.trace(r)); G2 = G2 @ eje(u, max(-1.5, min(1.5, tw)) * 0.5); iM = np.linalg.inv(M); L['brazo' + l] = (iM @ G1, None, None); L['antebrazo' + l] = (G1.T @ G2, None, None); L['mano' + l] = (G2.T @ G3, None, None)
                if 'codo' + l in H: x_ = G1.T @ G2; an = math.acos(max(-1, min(1, (np.trace(x_) - 1) / 2))); L['codo' + l] = (eje(np.array([x_[2, 1] - x_[1, 2], x_[0, 2] - x_[2, 0], x_[1, 0] - x_[0, 1]]), an / 2) if an > 1e-3 else np.eye(3), None, None)
                ax = un(np.cross(d0, q0)); pu, se, pg = f('puno' + m, 0.35), f('senala' + m, 0.0), f('pulgar' + m, 0.3)
                for n, q in (('dedos', pu), ('dedos2', pu * 1.15), ('indice', pu * (1 - se) - 0.1 * se), ('indice2', pu * 1.15 * (1 - se))): L[n + l] = (eje(ax, q * 1.45), None, None)
                L['pulgar' + l] = (eje(un(d0 + q0 * 0.4), k * (1 if s.P.ejes[2][1] < 0 else -1) * -pg * 0.9), None, None)
            for ta in (('', 'D') if s.estilo.get('piernas', True) else ()):   # '': piernas o patas de atrás; 'D': patas delanteras
                if 'muslo' + ta + l not in H: continue
                m = ta + l[1]; pa = H['muslo' + ta + l]['padre']; M, p = mundo(pa); h, c, w = a['muslo' + ta + l], a['pierna' + ta + l], a['pie' + ta + l]; A, B = np.linalg.norm(c - h), np.linalg.norm(w - c); G3 = RM @ E(v('pieg' + m, (0, 0, 0)) * np.array([1, k, k])); T = RP + RM @ (w + v('pie' + m, (0, 0, 0)) * np.array([k, 1, 1]))
                if s.estilo.get('punta'): u = H['pie' + ta + l]['b'] - w; T = T + RM @ u - G3 @ u   # lo que se planta es la pezuña
                p0 = np.array([0.12 * k, -1, 0]) if not s.estilo.get('punta') else np.array([0, -1.0, 0]); po = RM @ (v('rodilla' + m, p0 * np.array([k, 1, 1])) * np.array([k, 1, 1])); S = p + M @ (h - a[pa]); d = T - S; D = min(max(np.linalg.norm(d), 1e-3), (A + B) * 0.998); d = un(d); x = (A * A - B * B + D * D) / (2 * D); y = math.sqrt(max(0, A * A - x * x)); q = un(po - d * (po @ d)); C = S + d * x + q * y; Wn = S + d * D; G1 = marco(C - S, po) @ marco(c - h, p0).T; G2 = marco(Wn - C, po) @ marco(w - c, p0).T; L['muslo' + ta + l] = (np.linalg.inv(M) @ G1, None, None); L['pierna' + ta + l] = (G1.T @ G2, None, None); L['pie' + ta + l] = (G2.T @ G3, None, None)
        W.clear(); return {h: mundo(h) for h in s.P.orden}, L
def P_ejes(P, k): d, q, _ = P.ejes; return d * np.array([k, 1, 1]), q * np.array([k, 1, 1])
def cuat(R):
    """Matriz de giro → cuaternión (x, y, z, w)."""
    t = np.trace(R)
    if t > 0: s = math.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(max(1e-12, 1 + R[i, i] - R[j, j] - R[k, k])) * 2; q = [0, 0, 0, (R[k, j] - R[j, k]) / s]; q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s
    return np.array(q) / np.linalg.norm(q)
def graba(A, g):
    """Un gesto entero → giros, desplazamientos y escalas por cuadro y hueso."""
    g.listo({**RETRASO, **A.estilo.get('retraso', {})}); n = round(g.dur * FPS) + (0 if g.bucle else 1); Q, D, S = [], [], []
    for i in range(n):
        _, L = A.pose(g, i / FPS); q, d, e = [], [], []
        for h in A.P.orden: R, x, z = L.get(h, (None, None, None)); q.append(cuat(R) if R is not None else np.array([0, 0, 0, 1.0])); d.append(np.zeros(3) if x is None else x); e.append(np.ones(3) if z is None else z)
        Q.append(q); D.append(d); S.append(e)
    Q = np.array(Q)
    for i in range(1, n): Q[i][(Q[i] * Q[i - 1]).sum(1) < 0] *= -1
    return Q, np.array(D), np.array(S)
