"""Caperucita, adolescente y de anime: la que mira cómo juegas. Diseño propio.

La cara es casi lisa: ojos enormes, nariz y boca mínimas. Todo lo que actúa son formas que se mezclan (párpados que ruedan sobre el ojo, boca que se abre,
se ondula o se hace de gato, cejas de tinta, gota de sudor, lágrimas). El iris, el rubor y las sombras planas los pinta el motor. Origen: entre los ojos.
"""
from taller import *
O = V(0, 0, 1.434)                                   # la cara en el mundo
OJO, RO, AZ0 = V(0.0375, -0.0360, 0.000), 0.0620, 14.0   # globo hundido y girado hacia fuera: el ojo envuelve la cara en vez de sobresalir
ZB, AB = -0.0600, 0.0135                              # boca: altura y media anchura
PIEL, ROJA = lin('#ffe9db'), lin('#f7a08e')
AI, AO_, SUBE, BAJA = -17.0, 45.0, 26.5, 18.0         # comisuras del ojo (grados) y apertura de los párpados

def gauss(p, c, s): return np.exp(-(((p - V(*c)) / V(*s)) ** 2).sum(1) / 2)
def lado(k): return V(k, 1, 1)
# ---------------------------------------------------------------- los ojos, en ángulos alrededor del globo
def polar(p, k):
    """Acimut (hacia fuera +), elevación y radio alrededor del ojo del lado k."""
    q = p * lado(k) - OJO; r = np.maximum(np.linalg.norm(q, axis=1), 1e-6); return np.degrees(np.arctan2(q[:, 0], -q[:, 1])), np.degrees(np.arcsin(np.clip(q[:, 2] / r, -1, 1))), r
def cartes(az, el, r, k): a, e = np.radians(az), np.radians(el); return (np.stack([np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e)], 1) * np.broadcast_to(r, a.shape)[:, None] + OJO).astype(np.float32) * lado(k)
def borde(az):
    """Línea del párpado de arriba y del de abajo para cada acimut: arriba casi un arco de puerta, abajo más plano."""
    s = np.clip((az - AI) / (AO_ - AI), 0, 1); b = -3.0 + 4.0 * s; q = 4 * s * (1 - s); return b + SUBE * np.maximum(q, 0) ** 0.48 * (1.03 - 0.10 * s), b - BAJA * np.maximum(q, 0) ** 0.58 * (0.94 + 0.12 * s), s
def hueco_ojo(k):
    def f(p): az, el, r = polar(p, k); u, l, s = borde(az); d = np.maximum(el - u, l - el); d = np.maximum(d, np.maximum(AI - az, az - AO_)); return np.radians(d) * np.clip(r, 0.03, 0.08) + 0.05 * (p[:, 1] > OJO[1] - 0.02)
    return f

# ---------------------------------------------------------------- la cabeza
def linea(x): u = np.clip(np.abs(x) / AB, 0, 1.4); return ZB + 0.0022 * u ** 2
def grieta(x): u = np.clip(np.abs(x) / AB, 0, 1); return 0.0050 * (1 - u ** 2) ** 0.7
def base():
    """Cráneo redondo, mofletes altos y barbilla corta en punta."""
    c = une(huevo((0, 0.022, 0.052), (0.117, 0.131, 0.114)), (huevo((0, -0.022, -0.016), (0.0925, 0.0900, 0.0610)), 0.050), (huevo((0, -0.044, -0.050), (0.0450, 0.0520, 0.0350)), 0.050), (bola((0, -0.0800, -0.0860), 0.0062), 0.044))
    return quita(c, (par(huevo((0.041, -0.150, 0.001), (0.036, 0.0490, 0.033))), 0.030))
def cabeza_sdf(lisa):
    c = une(lisa, (cuerda([(0, -0.1080, -0.008, 0.0018), (0, -0.1140, -0.022, 0.0022), (0, -0.1205, -0.0335, 0.0024)], 8), 0.018), (tubo((0, 0.010, -0.28), (0, 0.006, -0.08), 0.0255, 0.0270), 0.022), (par(huevo((0.113, 0.014, -0.014), (0.010, 0.022, 0.030), giro('z', -18))), 0.008))
    c = une(c, (par(bola(OJO, RO * 1.055)), 0.014)); raja = lambda p: np.maximum(np.maximum(np.abs(p[:, 2] - linea(p[:, 0])) - grieta(p[:, 0]), np.abs(p[:, 0]) - AB), p[:, 1] + 0.066); c = quita(c, (raja, 0.0012), (huevo((0, -0.072, ZB - 0.003), (0.024, 0.025, 0.020)), 0.003))
    return quita(c, *[(bola(OJO * lado(k), RO * 1.008), 0.0006) for k in (1, -1)], *[(hueco_ojo(k), 0.0010) for k in (1, -1)])
def etiqueta(p): return np.where(p[:, 2] > linea(p[:, 0]), 1.0, -1.0)   # +1 labio de arriba, −1 el de abajo
def cierra_boca(p, e):
    g = grieta(p[:, 0]); d = np.abs(p[:, 2] - linea(p[:, 0])) - g; f = np.exp(-np.maximum(d, 0) / 0.010) * (p[:, 1] < -0.03); q = p.copy(); q[:, 2] -= e * (g - 0.00012) * f; return q

class Cara:
    """Las formas de la cara. mueve(p, e, forma) dice adónde va cada punto; e: etiqueta de labio de arriba o de abajo."""
    def __init__(s, lisa): s.lisa = lisa
    def pega(s, p, q):
        """La piel resbala sobre la cara, no se despega: mantiene la distancia que tenía."""
        m = np.linalg.norm(q - p, axis=1) > 1e-6
        if not m.any(): return q
        h = trozos(s.lisa, p[m]); z = q[m]
        for _ in range(4): d = trozos(s.lisa, z) - h; N = gradiente(s.lisa, z); z = z - d[:, None] * N / np.maximum((N * N).sum(1), 0.2)[:, None]
        q = q.copy(); q[m] = z; return q
    def lid(s, p, k, sup, inf, junta=0.16, todo=0):
        """Rueda los párpados sobre el ojo. sup, inf: cuánto del camino hasta la línea donde se juntan (0 abajo, 1 arriba)."""
        az, el, r = polar(p, k); u, l, x = borde(np.clip(az, AI + 0.3, AO_ - 0.3)); m = (p[:, 0] * k > -0.004) & (r < RO * 1.5) & (p[:, 1] < OJO[1] - 0.01); la = esc(AI - 9, AI + 2, az) * esc(AO_ + 13, AO_ - 1, az) * (1 - esc(1.16, 1.42, r / RO)); arr = el > (u + l) / 2
        if callable(sup): sup = sup(np.clip((az - AI) / (AO_ - AI), 0, 1))
        if todo: ws, wi = 1.0 * (todo > 0), 1.0 * (todo < 0); m = np.ones(len(p), bool)
        else: ws = arr * esc(17, 0.8, el - u) * la; wi = (~arr) * esc(13, 0.6, l - el) * la
        ap = np.maximum(u - l, 0); e2 = el - ws * sup * ap * (1 - junta) + wi * inf * ap * junta; r2 = r if todo else np.maximum(r, RO * (1.010 + 0.022 * (np.abs(e2 - el) > 0.4))); return np.where(m[:, None], cartes(az, e2, r2, k), p).astype(np.float32)
    def mueve(s, p, e, f, a=1.0, todo=0):
        k = {'L': 1, 'R': -1}.get(f[-1], 0); n = f[:-1] if k else f; X, Y, Z = p.T; u = np.abs(X) / AB; de = (Y < -0.035) * 1.0; col = lambda x, y, z: np.stack(np.broadcast_arrays(x, y, z), 1).astype(np.float32)
        if n == 'cierra': return s.lid(p, k, a, a, 0.14, todo)       # ojo cerrado tranquilo: curva hacia abajo
        if n == 'feliz': return s.lid(p, k, a, a, 0.80, todo)        # ojo cerrado de risa: curva hacia arriba
        if n == 'abreojo': return s.lid(p, k, -0.10 * a, -0.45 * a, 0.14, todo)
        if n == 'apena': return s.lid(p, k, lambda q: a * (0.50 * esc(0.15, 0.95, q) - 0.07 * (1 - q)), 0.3 * a, 0.14, todo)   # ojos tristes: el párpado cae hacia fuera
        if n == 'achina': return s.lid(p, k, 0.12 * a, 1.6 * a, 0.14, todo)
        pr = np.clip(1 - u ** 2, 0, 1); dz = np.abs(Z - linea(X)) - 0.003; lab = np.exp(-np.maximum(dz, 0) / 0.0085) * de; ci = V(k * AB, -0.10, linea(np.array([AB]))[0]); bo = gauss(p, (0, -0.105, ZB), (0.020, 0.05, 0.013)) * de; en = lambda sx, sz, dx=0.0: gauss(p, ci + V(k * dx, 0, 0), (sx, 0.05, sz)) * de
        if n == 'abre': d = col(0 * X, np.where(e < 0, 0.0035, 0) * pr ** 0.5 * lab, np.where(e > 0, 0.0035 * lab, -0.0215 * np.where(Z < ZB, np.maximum(np.exp(-np.maximum(dz, 0) / 0.022), 0.0), 1)) * pr ** 0.55 * de)
        elif n == 'sonrie': g = en(0.0105, 0.0120, 0.002); d = col(k * 0.0068 * g, 0 * g, 0.0082 * g - 0.0016 * pr * lab)
        elif n == 'triste': g = en(0.0095, 0.0115); d = col(-k * 0.0008 * g, 0 * g, -0.0074 * g) + col(0 * X, 0 * X, 0.0014 * pr * lab)
        elif n == 'ancha': g = sum(gauss(p, ci * 0 + V(q * AB, -0.10, ZB), (0.0105, 0.05, 0.014)) * q for q in (1, -1)) * de; d = col(0.0085 * g, 0 * g, 0 * g) + col(0 * X, 0 * X, np.where(e > 0, 0.0030, -0.0046) * pr ** 0.4 * lab)
        elif n == 'redonda': d = col(-0.46 * X * bo, -0.0022 * bo, np.where(e > 0, 0.0040, -0.0060) * pr ** 0.5 * lab)
        elif n == 'gato': d = col(0 * X, 0 * X, (0.0030 * np.cos(np.clip(u, 0, 1) * 2 * np.pi) - 0.0010) * lab * esc(1.35, 0.95, u))
        elif n == 'ondula': d = col(0.10 * X * bo, 0 * X, 0.0030 * np.sin(np.clip(X / AB, -1, 1) * np.pi * 2.5) * lab * esc(1.3, 0.95, u))
        elif n == 'infla': g = gauss(p, (k * 0.050, -0.080, -0.054), (0.021, 0.05, 0.018)) * de; d = col(k * 0.0090 * g, -0.0075 * g, 0 * g)
        elif n == 'cejadentro': t = esc(0.075, 0.018, np.abs(X)) * (X * k > 0); d = col(-k * 0.0012 * t, 0 * t, 0.0125 * t - 0.0055 * (1 - t) * (X * k > 0))
        elif n == 'cejaalta': d = col(0 * X, 0 * X, 0.0140 * (X * k > 0))
        elif n == 'cejabaja': t = esc(0.082, 0.018, np.abs(X)) * (X * k > 0); d = col(-k * 0.0030 * t, 0 * t, -0.0140 * t + 0.0030 * (1 - t) * (X * k > 0))
        else: raise KeyError(f)
        return s.pega(p, (p + d * a).astype(np.float32))
FORMAS = [f + l for f in ('cierra', 'feliz', 'abreojo', 'achina', 'apena', 'cejadentro', 'cejaalta', 'cejabaja', 'sonrie', 'triste', 'infla') for l in 'LR'] + ['abre', 'ancha', 'redonda', 'gato', 'ondula', 'prieta', 'gota', 'gotabaja', 'lagrimaL', 'lagrimaR', 'lloraL', 'lloraR']
MEDIAS = ('cierra', 'feliz')   # pasan por una forma intermedia
FORMAS_ = [x for f in FORMAS for x in ((f + '.5', f) if f.startswith(MEDIAS) else (f,))]

def ralea(v, t, k, w):
    """Quita caras donde menos falta hacen. w (0–1): cuánto hay que respetar cada vértice."""
    me = bpy.data.meshes.new('x'); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('x', me); bpy.context.scene.collection.objects.link(o); g = o.vertex_groups.new(name='g'); q = np.round((1 - w) * 20).astype(int)
    for i in range(21): g.add(np.nonzero(q == i)[0].tolist(), i / 20, 'REPLACE')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; m.vertex_group = 'g'; m.vertex_group_factor = 6; m.use_collapse_triangulate = True; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V2 = np.zeros(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', V2); e.calc_loop_triangles(); T = np.zeros(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', T); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return V2.reshape(-1, 3), T.reshape(-1, 3)
def normales(v, t): q = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros_like(v); [np.add.at(N, t[:, k], q) for k in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
def malla_fina(f, lo, hi, paso, caras, peso):
    """Como malla(), pero guarda el detalle donde peso(p) vale 1 y ahorra donde vale 0."""
    import taller; d = taller.DETALLE; taller.DETALLE = 1; v, t, _ = malla(f, lo, hi, paso); taller.DETALLE = d; v, t = ralea(v, t, caras / len(t), peso(v))
    for _ in range(3): D = trozos(f, v); N = gradiente(f, v, 0.0006); v = v - np.clip(D, -paso, paso)[:, None] * N / np.maximum((N * N).sum(1), 0.05)[:, None]
    N = gradiente(f, v, 0.0006); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]
    if (normales(v, t) * N).sum() < 0: t = t[:, ::-1]
    return v.astype(np.float32), t.astype(np.int32), N.astype(np.float32)

def cara(P):
    """Cabeza, ojos, tinta (pestañas, pliegue y cejas), boca, gota y lágrimas. Cada pieza guarda cómo la mueve cada forma (['F'])."""
    import time; t0 = time.time(); lisa = base(); S = P.cara = Cara(lisa); f = cabeza_sdf(lisa); np.random.seed(3)
    peso = lambda p: np.clip(np.maximum.reduce([gauss(p, (0.051, -0.09, 0), (0.028, 0.05, 0.025)), gauss(p, (-0.051, -0.09, 0), (0.028, 0.05, 0.025)), gauss(p, (0, -0.10, ZB), (0.018, 0.04, 0.012)) * 1.2, 0.18 * (p[:, 1] < -0.03)]) * 1.3, 0, 1)
    v, t, n = malla_fina(f, (-0.132, -0.150, -0.250), (0.132, 0.165, 0.176), 0.0020, 21000, peso); e = etiqueta(v); hon = trozos(lisa, v); x, y, z = v.T; g = grieta(x); fuera = np.hypot(np.maximum(np.abs(x) - AB, 0), np.maximum(np.abs(z - linea(x)) - g, 0)); en = (hon < -0.0035) & (gauss(v, (0, -0.09, ZB), (0.026, 0.05, 0.022)) > 0.25)
    # normales de la piel: las de una cara lisa, para que la sombra plana salga limpia
    pro = une(huevo((0, 0.020, 0.030), (0.118, 0.134, 0.140)), (huevo((0, -0.030, -0.030), (0.088, 0.088, 0.066)), 0.09)); N2 = gradiente(pro, v); N2 /= np.linalg.norm(N2, axis=1)[:, None]; k = 0.94 * esc(-0.102, -0.086, z) * esc(0.02, -0.03, y) * (1 - 0.55 * gauss(v, (0, -0.12, -0.034), (0.006, 0.02, 0.006))); n = np.where(en[:, None], n, un_filas(n * (1 - k)[:, None] + N2 * k[:, None]))
    c = np.broadcast_to(PIEL, v.shape); c = mez(c, ROJA, 0.45 * esc(0.106, 0.118, np.abs(x)) * (np.abs(z + 0.014) < 0.045)); c = np.where(en[:, None], lin('#a5303c'), c); v0 = v; v = cierra_boca(v, e); F = {}
    def formas(p, t, e, todo=0, solo=None, sin=()):
        R = {}; n0 = normales(p, t)
        for nom in FORMAS:
            if nom in EFECTOS or nom.startswith(sin) or (solo and not nom.startswith(solo)): continue
            for a in ((0.5, 1.0) if nom.startswith(MEDIAS) else (1.0,)):
                q = S.mueve(p, e, nom, a, todo); d = q - p
                if np.abs(d).max() < 2e-5: continue
                R[nom + ('.5' if a == 0.5 else '')] = (d.astype(np.float32), ((normales(q, t) - n0) * 0.15).astype(np.float32))
        return R
    W = P.pesos(v + O, ['cabeza', 'cuello', 'pecho'], 0.012); P.pon('cara', (v + O, t, n), c, 'rostro', ['cabeza', 'cuello', 'pecho'], W=W, largo=lambda *_: np.where(en, 0.0, np.clip(fuera / 0.006, 0, 1))); P.piezas[-1]['F'] = formas(v, t, e, sin=('ceja',)); print('cara', len(v), 'vértices', len(t), 'caras', round(time.time() - t0, 1), 's')
    def roce(az, el, k):   # distancia a la que está la piel en esa dirección desde el centro del ojo
        r = np.linspace(RO * 1.0, RO * 1.5, 60); q = np.stack([trozos(f, cartes(az, el, np.full(len(az), a), k)) for a in r]); return r[np.where(q < 0, np.arange(60)[:, None], 0).max(0)]
    for l, k in (('.L', 1), ('.R', -1)):
        A = np.radians(np.r_[0:44:12j, 52, 62, 75, 90]); B = np.linspace(0, 2 * np.pi, 48, endpoint=False); d = np.stack([np.sin(A)[:, None] * np.cos(B), -np.cos(A)[:, None] * np.ones(48), np.sin(A)[:, None] * np.sin(B)], -1).astype(np.float32); P.pon('ojo' + l, rejilla(OJO * lado(k) + O + d * RO, d, True), '#ffffff', 'iris', ['ojo' + l], ao=False)
        # tinta: línea de arriba gruesa y con rabillo, línea de abajo fina, y el pliegue del párpado
        def cinta(s, lo, hi, r0, arr, nom, col, solo):
            az = AI + (AO_ - AI) * s; u_, l_, _ = borde(np.clip(az, AI + 0.3, AO_ - 0.3)); e0 = u_ if arr else l_; G = np.stack([cartes(az, e0 + lo + (hi - lo) * q, r, k) for q in (0, 0.5, 1) for r in [np.maximum(RO * r0, roce(az, e0 + lo + (hi - lo) * q, k) + 0.0006)]]); return rejilla(G)
        def pestana():
            """Línea de arriba: nace fina en el lagrimal, engorda hacia fuera y se alarga en un rabillo. Una sola pieza, de borde de abajo a borde de arriba."""
            lid = lambda s: (AI + (AO_ - AI) * s, borde(np.clip(AI + (AO_ - AI) * s, AI + 0.3, AO_ - 0.3))[0]); s0 = np.linspace(0.015, 0.78, 32); a0, e0 = lid(s0); gor = 0.4 + 4.6 * esc(0.0, 0.66, s0); pu = np.array([AO_ + 9.0, float(lid(np.array([0.99]))[1][0]) - 2.5])
            sb = np.r_[np.linspace(0.80, 0.985, 10)]; a1, e1 = lid(sb); q = np.linspace(0, 1, 7)[1:]; ab = np.r_[a0, a1, a1[-1] + (pu[0] - a1[-1]) * q]; eb = np.r_[e0 - 0.8 * esc(0.0, 0.2, s0), e1 - 0.8, e1[-1] - 0.8 + (pu[1] - e1[-1] + 0.8) * q ** 1.25]
            n2_ = len(a1) + len(q); tt = np.linspace(0, 1, n2_ + 1)[1:]; p0, p2 = np.array([a0[-1], e0[-1] + gor[-1]]), pu; p1 = np.array([AO_ + 0.5, p0[1] - 3.0]); Bz = ((1 - tt) ** 2)[:, None] * p0 + (2 * tt * (1 - tt))[:, None] * p1 + (tt ** 2)[:, None] * p2; at, et = np.r_[a0, Bz[:, 0]], np.r_[e0 + gor, Bz[:, 1]]
            return rejilla(np.stack([cartes(ab + (at - ab) * h, eb + (et - eb) * h, np.maximum(RO * 1.070, roce(ab + (at - ab) * h, eb + (et - eb) * h, k) + 0.0008), k) for h in (0, 0.33, 0.67, 1)]))
        aa, ee = AO_ + np.linspace(-9.0, 5.5, 8), float(borde(np.array([AO_ - 9.0]))[0][0]) + 2.6 + 3.2 * np.linspace(0, 1, 8) ** 1.6; w = 2.0 * (1 - np.linspace(0, 1, 8)) ** 0.8; r = np.maximum(RO * 1.070, roce(aa, ee, k) + 0.001); M = [pestana(), rejilla(np.stack([cartes(aa, ee + w * h, r, k) for h in (-1, 0, 1)]))]
        v2, t2, n2 = une_mallas(M); P.pon('pest' + l, (v2 + O, t2, n2), lin('#4a1f24'), 'tinta', ['cabeza'], ao=False); lados = lambda R: {a: b for a, b in R.items() if a[-1] == l[1] or a.endswith(l[1] + '.5')}; P.piezas[-1]['F'] = lados(formas(v2, t2, np.ones(len(v2)), 1, OJOS_))
        s2 = np.linspace(0.58, 0.95, 24); v2, t2, n2 = cinta(s2, -(0.15 + 0.65 * np.sin(np.pi * np.clip((s2 - 0.58) / 0.37, 0, 1)) ** 0.8), 0.35 * np.ones(24), 1.072, 0, '', '', ''); P.pon('pesti' + l, (v2 + O, t2, n2), lin('#8a4440'), 'tinta', ['cabeza'], ao=False); P.piezas[-1]['F'] = lados(formas(v2, t2, np.ones(len(v2)), -1, OJOS_))
        s3 = np.linspace(0.16, 0.90, 24); w3 = 0.75 * np.maximum(np.sin(np.pi * (s3 - 0.16) / 0.74), 0) ** 0.6; v2, t2, n2 = cinta(s3, 9.4 - w3, 9.4 + w3, 1.05, 1, '', '', ''); P.pon('pliegue' + l, (v2 + O, t2, n2), lin('#d08a76'), 'tinta', ['cabeza'], ao=False); q = S.lid; S.lid = lambda p, k, a, b, j, todo=0: q(p, k, (lambda z: a(z) * 0.5) if callable(a) else a * 0.16, b, j, todo); P.piezas[-1]['F'] = lados(formas(v2, t2, np.ones(len(v2)), 1, OJOS_)); S.lid = q
        q = np.linspace(0, 1, 22); xx = 0.0215 + 0.0500 * q; zz = 0.0465 + 0.0072 * np.sin(np.pi * q * 0.80) - 0.0040 * q ** 3; w = 0.0021 * np.minimum(1, 0.5 + q * 4) * (1 - q ** 2.6) + 0.0002; G = np.stack([np.stack([xx, np.full(22, -0.3), zz + w * j], 1) for j in (-1, 0, 1)]).reshape(-1, 3).astype(np.float32); G = apoya(lisa, G); G[:, 1] -= 0.0014; G[22:44, 1] -= 0.0008; G = G * lado(k); v2, t2, n2 = rejilla(G.reshape(3, 22, 3)); P.pon('ceja' + l, (v2 + O, t2, n2), lin('#8c4a2a'), 'tinta', ['cabeza'], ao=False); P.piezas[-1]['F'] = lados(formas(v2, t2, np.ones(len(v2)), solo=('ceja',)))
        # lágrima: asoma en el rabillo de abajo, crece y resbala por la mejilla
        g0 = lagrima(0.0100); az, el = 18.0, float(borde(np.array([18.0]))[1][0]) - 1.0; p0 = cartes(np.array([az]), np.array([el]), np.array([RO * 1.085]), k)[0]; mueve_gota(P, S, 'lagrima' + l, g0, p0, V(0, -0.0015, -0.044), 'lagrima' + l[1], 'llora' + l[1])
    g0 = lagrima(0.0105); mueve_gota(P, S, 'gota', g0, apoya(lisa, np.array([[-0.0860, -0.3, 0.036]], np.float32))[0] + V(-0.006, -0.010, 0), V(-0.002, 0, -0.030), 'gota', 'gotabaja')
    # dientes de arriba y lengua: planos, de color liso
    a = np.linspace(-1.25, 1.25, 21); h = np.array([0.0060, 0.0, -0.0035]); G = np.stack([np.stack([0.0215 * np.sin(a), -0.0745 - 0.0235 * np.cos(a), np.full(21, ZB + b)], 1) for b in h]).astype(np.float32); v2, t2, n2 = rejilla(G); P.pon('dientes', (v2 + O, t2, n2), '#fffaf4', 'plano', ['cabeza'], ao=False); d = np.zeros_like(v2); d[42:, 2] = -0.0130; d2 = np.zeros_like(v2); d2[:, 2] = 0.0030; P.piezas[-1]['F'] = {'prieta': (d, d * 0), 'abre': (d2, d2 * 0)}
    l = malla(huevo((0, -0.076, ZB - 0.0095), (0.0140, 0.0230, 0.0060)), (-0.02, -0.105, ZB - 0.02), (0.02, -0.045, ZB + 0.002), 0.0018, 700); P.pon('lengua', (l[0] + O, l[1], l[2]), '#f2808a', 'plano', ['cabeza'], ao=False); d = np.zeros_like(l[0]); d[:, 2] = -0.0150; P.piezas[-1]['F'] = {'abre': (d, d * 0)}
OJOS_ = ('cierra', 'feliz', 'abreojo', 'achina', 'apena'); EFECTOS = ('prieta', 'gota', 'gotabaja', 'lagrimaL', 'lagrimaR', 'lloraL', 'lloraR')
def un_filas(a): return (a / np.maximum(np.linalg.norm(a, axis=1), 1e-9)[:, None]).astype(np.float32)
def lagrima(r): return malla(une(bola((0, 0, -r * 0.35), r * 0.72), (cuerda([(0, 0, 0, r * 0.45), (0, 0, r * 0.7, r * 0.16), (0, 0, r * 1.25, r * 0.03)], 6), r * 0.5)), (-r, -r, -r * 1.2), (r, r, r * 1.5), r / 9, 420)
def mueve_gota(P, S, nombre, g, p, baja, crece, cae):
    """Una gota que en reposo no se ve (está encogida dentro de la cabeza); una forma la hace crecer y otra la baja."""
    c = p + V(0, 0.030, 0); v = np.broadcast_to(c, g[0].shape) + g[0] * 0.02; P.pon(nombre, ((v + O).astype(np.float32), g[1], g[2]), '#bfe6ff', 'agua', ['cabeza'], ao=False); d = (g[0] + p - v).astype(np.float32); b = np.broadcast_to(baja, g[0].shape).astype(np.float32).copy(); P.piezas[-1]['F'] = {crece: (d, d * 0), cae: (b, b * 0)}
def une_mallas(M): o = 0; v, t, n = [], [], []; [(v.append(a), t.append(b + o), n.append(c), o := o + len(a)) for a, b, c in M]; return np.concatenate(v).astype(np.float32), np.concatenate(t).astype(np.int32), np.concatenate(n).astype(np.float32)
def con(P, **w):
    """Aplica formas a las mallas (para verlas en Blender)."""
    for q in P.piezas:
        if 'F' not in q: continue
        q.setdefault('v0', q['v'].copy()); q.setdefault('n0', q['n'].copy()); v, n = q['v0'].copy(), q['n0'].copy()
        for f, a in w.items():
            for g, b in (((f + '.5', 2 * a), (f, 0)) if a < 0.5 else ((f + '.5', 2 - 2 * a), (f, 2 * a - 1))) if f.startswith(MEDIAS) else ((f, a),):
                if g in q['F'] and b: v += q['F'][g][0] * b; n += q['F'][g][1] * b
        q['v'], q['n'] = v, n / np.maximum(np.linalg.norm(n, axis=1), 1e-6)[:, None]
    return P
# tramas que entiende el motor: 0 piel, 1 tela, 2 lana, 6 metal, 10 ojo, 11 pelo, 13 tinta, 14 color liso, 15 agua, 16 rostro
MAT.update(rostro=(0.5, 0, 0.9, 0, 0, 16), iris=(0.05, 0, 0, 0, 0, 10), tinta=(0.6, 0, 0, 0, 0, 13), plano=(0.6, 0, 0, 0, 0, 14), agua=(0.2, 0, 0, 0, 0, 15))

# ---------------------------------------------------------------- manos de cinco dedos
DEDOS = ('ind', 'med', 'anu', 'men')
def manos(P, mun, d, palma, piel=PIEL):
    """Manos con tres falanges por dedo y dos para el pulgar. mun: muñeca izquierda; d: hacia dónde apunta; palma: hacia dónde mira."""
    d = V(*d) / np.linalg.norm(d); q = V(*palma); q = q - d * (q @ d); q /= np.linalg.norm(q); s = np.cross(d, q); s = s if s[1] < 0 else -s; o = V(*mun); P.ejes = (d, q, s); at = lambda a, b, c: o + d * a + s * b + q * c   # s: hacia el índice
    cad = {}
    for n, k, l, ab, r in (('ind', (0.064, 0.0215, 0.000), 0.056, 6, 0.0066), ('med', (0.067, 0.0073, -0.002), 0.063, 1.5, 0.0068), ('anu', (0.064, -0.0072, -0.001), 0.058, -4, 0.0065), ('men', (0.057, -0.0210, 0.001), 0.046, -10, 0.0058)):
        p = [at(*k)]; a = np.radians(ab)
        for i, f in enumerate((0.45, 0.30, 0.25)): c = np.radians(10 + 9 * i); u = (d * np.cos(a) + s * np.sin(a)) * np.cos(c) + q * np.sin(c); p.append(p[-1] + u * l * f)
        cad[n] = (p, r)
    u = d * 0.66 + s * 0.62 + q * 0.42; u /= np.linalg.norm(u); u2 = d * 0.80 + s * 0.46 + q * 0.40; u2 /= np.linalg.norm(u2); b0 = at(0.012, 0.017, 0.007); cad['pul'] = ([b0, b0 + u * 0.040, b0 + u * 0.040 + u2 * 0.030, b0 + u * 0.040 + u2 * 0.055], 0.0080)
    F = []; unas = []
    for n, (p, r) in cad.items():
        rr = [r * 1.02, r * 0.96, r * 0.90, r * 0.74] if n != 'pul' else [r * 1.35, r * 1.02, r * 0.98, r * 0.78]; F.append((lambda w, p=p, rr=rr: np.min([tubo(p[i], p[i + 1], rr[i], rr[i + 1])(w) for i in range(3)], 0), 0.006 if n != 'pul' else 0.013))
        e = p[3] - p[2]; e /= np.linalg.norm(e); do = -q if n != 'pul' else -(q * 0.55 - s * 0.75); do = do - e * (do @ e); do /= np.linalg.norm(do); unas.append((p[3] - e * 0.0035 + do * r * 0.70, np.stack([e, np.cross(e, do), do], 1), r))
    pal = une(*[(tubo(at(-0.004, 0.42 * k, -0.001), cad[n][0][0], 0.0105, 0.0085), 0.012) for n, k in (('ind', 0.018), ('med', 0.007), ('anu', -0.007), ('men', -0.018))], (huevo(at(0.030, 0.014, 0.008), (0.024, 0.013, 0.010), np.stack([d, s, q], 1)), 0.012), (huevo(at(0.034, -0.020, 0.005), (0.026, 0.009, 0.009), np.stack([d, s, q], 1)), 0.012)); mu = tubo(at(-0.055, 0, 0), at(0.006, 0, 0), 0.0158, 0.0150)
    una = [huevo(c, (r * 0.80, r * 0.62, 0.0013), R) for c, R, r in unas]; f = une(mu, (pal, 0.022), *F, *[(x, 0.0006) for x in una]); c = at(0.045, 0.004, 0.010); M = malla(f, c - 0.115, c + 0.115, 0.0019, 7600)
    v = M[0]; D = {n: np.min([tubo(p[i], p[i + 1], r)(v) for i in range(3)], 0) for n, (p, r) in cad.items()}; N = list(cad); cual = np.argmin(np.stack([D[n] for n in N], 1), 1); hs = ['antebrazo', 'mano']; W = np.zeros((len(v), 2 + 14)); fal = {}
    for n in N:
        k = 3 if n != 'pul' else 3; fal[n] = [n + str(i + 1) for i in range(k)]
    todos = [x for n in N for x in fal[n]]; W = np.zeros((len(v), 2 + len(todos))); T = (v - o) @ d; W[:, 0] = esc(0.004, -0.022, T); W[:, 1] = 1 - W[:, 0]
    for j, n in enumerate(N):
        p, r = cad[n]; m = cual == j; w = np.zeros((m.sum(), 4)); w[:, 0] = 1; a = 0.0075 if n != 'pul' else 0.010
        for i in range(3): u_ = p[i + 1] - p[i]; u_ = u_ / np.linalg.norm(u_); u0 = u_ if i == 0 else (p[i] - p[i - 1]) / np.linalg.norm(p[i] - p[i - 1]); e = (u_ + u0) / 2; x = (v[m] - p[i]) @ (e / np.linalg.norm(e)); g = esc(-a, a, x) if i or n == 'pul' else esc(-0.012, 0.008, x); w[:, i + 1] = w[:, i] * g if i else g; w[:, i] = w[:, i] - w[:, i + 1]
        near = esc(0.016, 0.004, D[n][m]); w[:, 1:] *= near[:, None]; w[:, 0] = 1 - w[:, 1:].sum(1); base_ = W[m][:, 1].copy(); W[np.ix_(m, [1])] = (w[:, 0] * base_)[:, None]; ix = [2 + todos.index(x) for x in fal[n]]; Z = W[m]; Z[:, ix] = w[:, 1:] * base_[:, None]; W[m] = Z
    for n in N:
        p, r = cad[n]
        for i in range(3): P.hueso2(fal[n][i], 'mano' if i == 0 else fal[n][i - 1], tuple(p[i]), tuple(p[i + 1]), 0.006)
    cu = np.min(np.stack([x(v) for x in una], 1), 1); c = np.broadcast_to(piel, v.shape); nud = sum(np.exp(-((v - cad[n][0][i]) ** 2).sum(1) / (2 * 0.007 ** 2)) for n in N for i in (0, 1)); c = mez(c, ROJA, np.clip(nud, 0, 1) * 0.10); pun = sum(np.exp(-((v - cad[n][0][3]) ** 2).sum(1) / (2 * 0.008 ** 2)) for n in N); c = mez(c, ROJA, np.clip(pun, 0, 1) * 0.30); c = mez(c, lin('#ffb9b0'), esc(0.0011, 0.0004, cu))
    for l, k in (('.L', 1), ('.R', -1)): P.pon('mano' + l, (M[0] * V(k, 1, 1), M[1] if k > 0 else M[1][:, ::-1], M[2] * V(k, 1, 1)), c, 'piel', [h + l for h in hs + todos], W=W)
    P.flex = {n: [un_(np.cross(cad[n][0][i + 1] - cad[n][0][i], q)) for i in range(3)] for n in N if n != 'pul'}; P.lateral = q; P.pulgar = (un_(np.cross(u, q * 0.5 - s * 0.85)), un_(np.cross(u2, q * 0.35 - s * 0.94)))
def un_(v): return v / max(1e-9, np.linalg.norm(v))

# ---------------------------------------------------------------- pelo a mechones: hojas gruesas acabadas en punta que siguen una guía
def mechon(G, ancho, gordo, na=15, fuera=None, punta=1.6, raiz=0.55, filo=0.55, tuerce=0.0):
    """G: puntos guía; ancho y gordo en lo más grueso. fuera: función(puntos) → hacia dónde mira la cara de fuera. Sección con lomo: dos planos y una arista suave."""
    C = curva([(*g, 0) for g in G], na)[:, :3]; T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; s = np.linspace(0, 1, na); F = fuera(C); F = F - T * (F * T).sum(1)[:, None]; F /= np.linalg.norm(F, axis=1)[:, None]; B = np.cross(T, F); an = np.radians(tuerce) * s; F, B = F * np.cos(an)[:, None] + B * np.sin(an)[:, None], B * np.cos(an)[:, None] - F * np.sin(an)[:, None]
    w = np.maximum(0.012, np.minimum(1, raiz + (1 - raiz) * s / 0.35) * (1 - np.clip((s - 0.35) / 0.65, 0, 1) ** punta)); sec = [(-1, -0.10), (-0.55, 0.62), (0, 1.0), (0.55, 0.62), (1, -0.10), (0.5, -0.55), (-0.5, -0.55)]; P_ = np.stack([C + B * (a * ancho * w)[:, None] + F * (b * gordo * w ** 0.8)[:, None] for a, b in sec], 1).astype(np.float32); v, t, n = rejilla(P_, cierra=True); sg = (n * (v - np.repeat(C, 7, 0))).sum() < 0; v, t, n = (v, t[:, ::-1], -n) if sg else (v, t, n); u = np.tile([0, 0.25, 0.5, 0.75, 1, 0.75, 0.25], na); return v, t, n, np.repeat(T, 7, 0).astype(np.float32), np.repeat(s, 7), u
ORO_, CLARO = lin('#fbd388'), lin('#ffe6b0')
def peinado(P, lisa):
    """Flequillo de pocos mechones grandes, dos mechones largos que enmarcan la cara y dos trenzas gordas que caen por delante de la capa."""
    r = np.random.default_rng(5); M = []; cab = huevo((0, 0.020, 0.040), (0.118, 0.134, 0.124)); sal = lambda C: C - V(0, 0.030, 0.0)
    def sobre(pts, alto):   # apoya la guía en el cráneo, a cierta altura
        q = np.array(pts, np.float32); al = np.broadcast_to(np.asarray(alto, np.float32), (len(q),)).astype(np.float32)
        for _ in range(12): D = trozos(cab, q) - al; N = gradiente(cab, q); q = q - D[:, None] * N / np.maximum((N * N).sum(1), 0.3)[:, None]
        return q
    # flequillo: (raíz, punta, altura de la punta, anchura, capa, cuánto se comba)
    for x0, x1, z1, w, h, cb in ((0.002, 0.007, 0.012, 0.0180, 0.0080, -0.010), (0.016, 0.040, 0.031, 0.0245, 0.0020, 0.010), (0.036, 0.083, 0.020, 0.0250, 0.0060, 0.017), (-0.016, -0.034, 0.032, 0.0245, 0.0030, -0.010), (-0.036, -0.082, 0.018, 0.0250, 0.0070, -0.017), (0.026, 0.060, 0.043, 0.0110, 0.0110, 0.012), (-0.024, -0.056, 0.042, 0.0110, 0.0115, -0.012), (0.052, 0.097, -0.004, 0.0150, 0.0010, 0.012), (-0.052, -0.097, -0.006, 0.0150, 0.0010, -0.012)):
        X = lambda q, c: x0 + (x1 - x0) * q + cb * c; g = [(X(0, 0), -0.030, 0.172), (X(0.30, 0.5), -0.100, 0.146), (X(0.62, 1.0), -0.138, 0.098), (X(0.90, 0.75), -0.140, z1 + (0.098 - z1) * 0.45), (x1, -0.130, z1)]; g = sobre(g, [0.002 + h * 0.4, 0.008 + h * 0.7, 0.0165 + h, 0.0165 + h, 0.0135 + h]); M.append((*mechon(g, w, 0.0100, 19, sal, punta=2.4, raiz=0.75), 0, r.random()))
    for k in (1, -1):
        # mechones que enmarcan la cara: pasan por fuera del ojo, siguen el moflete y se meten hacia la barbilla
        for P1, w, h in (([(0.058, -0.040, 0.150), (0.098, -0.066, 0.096), (0.1120, -0.078, 0.030), (0.1130, -0.083, -0.030), (0.104, -0.088, -0.080), (0.083, -0.092, -0.122)], 0.0170, 0.0), ([(0.060, -0.020, 0.150), (0.104, -0.044, 0.090), (0.1200, -0.056, 0.020), (0.1230, -0.062, -0.045), (0.119, -0.070, -0.105), (0.102, -0.080, -0.158)], 0.0170, 0.0), ([(0.050, -0.060, 0.142), (0.086, -0.092, 0.098), (0.100, -0.097, 0.040), (0.1020, -0.096, 0.000), (0.098, -0.092, -0.030), (0.088, -0.089, -0.056)], 0.0095, 0.0)):
            M.append((*mechon([(k * x, y, z) for x, y, z in P1], w, 0.0085, 22, lambda C, k=k: C * V(1, 1, 0) - V(-k * 0.035, 0.030, 0), punta=1.9, raiz=0.7), k * 0.5, r.random()))
    # trenzas: gajos que se cruzan a izquierda y derecha, goma roja y borla
    G = curva([(*q, 0) for q in ((0.108, -0.036, -0.072), (0.119, -0.064, -0.105), (0.126, -0.098, -0.142), (0.125, -0.126, -0.184), (0.119, -0.140, -0.226), (0.112, -0.146, -0.266))], 60)[:, :3]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G, axis=0), axis=1))]; en = lambda d: np.stack([np.interp(d, L, G[:, i]) for i in range(3)], -1); n = 11; an = np.linspace(0, 2 * np.pi, 13)[:-1]; el = np.linspace(-np.pi / 2, np.pi / 2, 9)
    for i in range(n):
        d = L[-1] * (i + 0.5) / n; c, T = en(d), un_(en(d + 0.004) - en(d - 0.004)); F = un_(V(0.25, -1, 0) - T * (V(0.25, -1, 0) @ T)); B = np.cross(T, F); q = 1 if i % 2 else -1; g = np.radians(44) * q; T2, B2 = T * np.cos(g) - B * np.sin(g), B * np.cos(g) + T * np.sin(g); t_ = 1.0 - 0.22 * i / n; ce, se = np.cos(el), np.sin(el); U = (ce[:, None] * np.cos(an))[..., None] * B2 * 0.0168 * t_ + (ce[:, None] * np.sin(an))[..., None] * F * 0.0190 * t_ + (se[:, None] * np.ones(12))[..., None] * T2 * 0.0290 * t_
        v = (c + B * q * 0.0082 * t_ + U).astype(np.float32); nn = un_filas(U.reshape(-1, 3)).reshape(U.shape); v2, t2, n2 = rejilla(v, nn.astype(np.float32), True)
        for k in (1, -1): kk = V(k, 1, 1); M.append((v2 * kk, t2 if k > 0 else t2[:, ::-1], n2 * kk, np.broadcast_to(T2 * kk, v2.shape).astype(np.float32), np.full(len(v2), 0.45), np.tile((np.cos(an) * 0.5 + 0.5), 9), k, 0.5))
    fin, TF = en(L[-1]), un_(en(L[-1]) - en(L[-1] - 0.01))
    for k in (1, -1):
        for j in range(6): a = j / 6 * 2 * np.pi; ro = V(np.cos(a), np.sin(a) * 0.8, 0) * (0.007 if j else 0); pts = [(fin + TF * 0.004 + ro * 0.6), (fin + TF * 0.026 + ro * 2.3), (fin + TF * 0.052 + ro * 2.2), (fin + TF * (0.082 + 0.006 * (j % 2)) + ro * 0.7)]; M.append((*mechon([V(k, 1, 1) * q for q in pts], 0.0105, 0.0085, 11, lambda C, a=a, k=k: np.broadcast_to(V(k * np.cos(a), np.sin(a) - 0.6, 0.05), C.shape), punta=2.0, raiz=0.6), k, r.random()))
    v, t, n_ = une_mallas([m[:3] for m in M]); tg, s, u = (np.concatenate([m[i] for m in M]) for i in (3, 4, 5)); kd = np.concatenate([np.full(len(m[0]), m[6]) for m in M]); az = np.concatenate([np.full(len(m[0]), m[7]) for m in M]); z = v[:, 2]; c = mez(np.broadcast_to(ORO_, v.shape), CLARO, 0.5 * esc(-0.28, -0.38, z) * (np.abs(kd) > 0.9)) * (0.97 + 0.06 * az)[:, None]
    # sombra limpia: el flequillo y los mechones toman las normales de una cabeza redonda; las trenzas, las suyas
    pro = gradiente(huevo((0, 0.030, 0.030), (0.120, 0.135, 0.150)), v); pro /= np.linalg.norm(pro, axis=1)[:, None]; q = (0.45 * (np.abs(kd) < 0.9))[:, None]; q = np.where((n_ * pro).sum(1)[:, None] < 0, 0, q); n_ = un_filas(n_ * (1 - q) + pro * q).astype(np.float32)
    for i, (a, b) in enumerate([((0.118, -0.055, -0.100), (0.128, -0.105, -0.165)), ((0.128, -0.105, -0.165), (0.125, -0.134, -0.225)), ((0.125, -0.134, -0.225), (0.112, -0.148, -0.370))]): P.hueso2(f'melena{i + 1}', 'cabeza' if i == 0 else f'melena{i}', tuple(V(*a) + O), tuple(V(*b) + O), 0.02, (150 - 25 * i, 10 - i, 0.25 + 0.15 * i))
    P.hueso2('patilla', 'cabeza', tuple(V(0.118, -0.076, 0.010) + O), tuple(V(0.100, -0.088, -0.110) + O), 0.02, (190, 11, 0.15)); hs = ['cabeza'] + [f'melena{i}{l}' for l in ('.L', '.R') for i in (1, 2, 3)] + ['patilla.L', 'patilla.R']; W = np.zeros((len(v), 9)); a, b, d = esc(-0.085, -0.125, z), esc(-0.145, -0.19, z), esc(-0.21, -0.255, z)
    for j, k in ((1, 1), (4, -1)): m = kd == k; W[m, j] = (a * (1 - b))[m]; W[m, j + 1] = (a * b * (1 - d))[m]; W[m, j + 2] = (a * b * d)[m]
    for j, k in ((7, 0.5), (8, -0.5)): m = kd == k; W[m, j] = esc(0.020, -0.060, z)[m]
    W[:, 0] = 1 - W.sum(1); P.pon('pelo', (v + O, t, n_), c, 'mechon', hs, W=W, peine=lambda *_: tg, largo=lambda *_: s, ao=False); P.piezas[-1]['libre'] = u * 0.98 + 0.01
    casco = corta(infla(cab, 0.0060), plano((0, -0.86, -0.50), 0.014), k=0.01); m = malla(casco, (-0.14, -0.15, -0.09), (0.14, 0.18, 0.19), 0.005, 2200); P.pon('casco', (m[0] + O, m[1], m[2]), ORO_ * 0.80, 'mechon', ['cabeza'], peine=lambda v, n: un_filas(np.cross(n, V(1, 0, 0)) + 1e-5), largo=0.3, ao=False); P.piezas[-1]['libre'] = np.full(len(m[0]), 0.5)
    # lazo rojo al final de cada trenza
    for l, k in (('.L', 1), ('.R', -1)): c0 = fin * V(k, 1, 1) + V(0, -0.014, 0); ha = une(*[huevo(c0 + V(q * 0.0175, -0.002, 0.0035), (0.0165, 0.0085, 0.0120), giro('y', 18 * q)) for q in (1, -1)], *[(huevo(c0 + V(q * 0.0105, -0.002, -0.0165), (0.0062, 0.0050, 0.0140), giro('y', -26 * q)), 0.003) for q in (1, -1)], (bola(c0 + V(0, -0.004, 0), 0.0072), 0.0015), (aro(fin * V(k, 1, 1), 0.0110, 0.0050), 0.002), k=0.002); m = malla(ha, c0 - 0.045, c0 + 0.045, 0.0026, 1500); P.pon('goma' + l, (m[0] + O, m[1], m[2]), '#e32636', 'panio', ['melena3' + l])
MAT.update(mechon=(0.42, 0, 0, 0, 0, 11), blusa=(0.85, 0.5, 0, 0, 0, 1), panio=(0.92, 1.0, 0, 0, 0, 2), vaquero=(0.9, 0.6, 0, 0, 0, 1), metal=(0.28, 0, 0, 0, 0, 6))

# ---------------------------------------------------------------- cuerpo y ropa
HOM, COD, MUN = (0.112, 0.012, 1.250), (0.246, 0.022, 1.076), (0.360, -0.012, 0.914)
def joven():
    P = Personaje('joven'); m = lambda a, b, k=0.5: tuple(np.array(a) + (np.array(b) - np.array(a)) * k); cad, pec, cue, cab = (0, 0.012, 0.88), (0, 0.012, 1.15), (0, 0.016, 1.282), (0, 0.010, 1.326)
    P.hueso('raiz', None, (0, 0, 0), (0, 0.1, 0)); P.hueso('cadera', 'raiz', cad, m(cad, pec, 0.35), 0.09); P.hueso('tripa', 'cadera', m(cad, pec, 0.35), m(cad, pec, 0.7), 0.09); P.hueso('pecho', 'tripa', m(cad, pec, 0.7), cue, 0.09); P.hueso('cuello', 'pecho', cue, cab, 0.035); P.hueso('cabeza', 'cuello', cab, (cab[0], cab[1], cab[2] + 0.2), 0.1)
    P.hueso2('ojo', 'cabeza', tuple(OJO + O), tuple(OJO + O + V(0, -0.05, 0)), 0.01); P.hueso2('hombro', 'pecho', (0.025, 0.016, 1.256), HOM, 0.04); P.hueso2('brazo', 'hombro', HOM, COD, 0.036); P.hueso2('codo', 'brazo', COD, m(COD, MUN, 0.2), 0.02); P.hueso2('antebrazo', 'brazo', COD, MUN, 0.03); dm = np.array(MUN) - np.array(COD); P.hueso2('mano', 'antebrazo', MUN, tuple(np.array(MUN) + dm * 0.4), 0.02)
    P.hueso('capucha', 'cabeza', (0, 0.05, 1.340), (0, 0.10, 1.580), 0.08); P.hueso('pico', 'capucha', (0, 0.16, 1.546), (0, 0.27, 1.520), 0.05, (120, 9, 0.1)); P.hueso2('vuelo', 'pecho', (0.075, -0.055, 1.27), (0.115, -0.115, 1.10), 0.05, (120, 10, 0.12)); P.hueso('caida', 'pecho', (0, 0.09, 1.25), (0, 0.13, 1.05), 0.06, (100, 9, 0.12)); P.hueso2('lazo', 'pecho', (0.008, -0.080, 1.250), (0.024, -0.103, 1.150), 0.012, (110, 8, 0.3))
    cara(P); lisa = P.cara.lisa; peinado(P, lisa); manos(P, MUN, dm, (-0.80, 0.25, -0.35))

    # blusa: cuerpo, mangas anchas con pliegues, puños y cuello bebé
    bl, blo = lin('#fffaf2'), lin('#b9b6c4'); tor = torno([(0.80, 0.098), (0.88, 0.088), (0.97, 0.072), (1.06, 0.077), (1.15, 0.084), (1.21, 0.078), (1.250, 0.058), (1.275, 0.040), (1.292, 0.034)], (0, 0.014), 0, None, 0, 1.36); tor = une(tor, (par(bola(HOM, 0.040)), 0.05)); arr = lambda p: 0.0022 * np.sin(p[:, 2] * 70 + p[:, 0] * 45 + 3 * ruido(p, 9)) * esc(1.0, 1.2, p[:, 2])
    M = malla(infla(tor, arr), (-0.20, -0.12, 0.80), (0.20, 0.15, 1.31), 0.0055, 5200); P.pon('blusa', M, bl, 'blusa', ['cadera', 'tripa', 'pecho', 'hombro.L', 'hombro.R'], 0.02, largo=lambda v, n: esc(0.048, 0.072, np.abs(v[:, 0])) * esc(1.10, 1.16, v[:, 2]))
    H, C_, W_ = V(*HOM), V(*COD), V(*MUN); u1, u2 = un_(C_ - H), un_(W_ - C_); L1, L2 = np.linalg.norm(C_ - H), np.linalg.norm(W_ - C_); eje_ = cuerda([(*(H - u1 * 0.014), 0.030), (*(H + u1 * 0.05), 0.043), (*(H + u1 * L1 * 0.62), 0.046), (*C_, 0.042), (*(C_ + u2 * L2 * 0.42), 0.046), (*(C_ + u2 * L2 * 0.74), 0.047), (*(W_ - u2 * 0.026), 0.032), (*(W_ - u2 * 0.014), 0.024)], 26)
    def pli(p):
        t = np.where((p - C_) @ (u1 + u2) < 0, (p - H) @ u1, L1 + (p - C_) @ u2); q = p - np.where((t < L1)[:, None], H + np.clip(t, 0, L1)[:, None] * u1, C_ + np.clip(t - L1, 0, L2)[:, None] * u2); e1 = V(0, 1, 0); e2 = np.cross(u1, e1); a = np.arctan2(q @ e1, q @ e2); LT = L1 + L2; fr = esc(0.62, 0.95, t / LT); co = np.exp(-((t - L1) / 0.05) ** 2); return 0.0052 * fr * np.sin(a * 9 + 2 * ruido(p, 12)) + 0.0040 * co * np.sin(t * 150 + a * 1.5 + 2 * ruido(p, 14)) + 0.0032 * np.sin(t * 52 + a * 2 + 4 * ruido(p, 8)) * (1 - co) + 0.0030 * esc(0.05, 0.0, t) * np.sin(a * 12)
    man = infla(eje_, pli); M = malla(man, np.minimum.reduce([H, C_, W_]) - 0.07, np.maximum.reduce([H, C_, W_]) + 0.07, 0.0056, 5200)
    def pman(v): t = np.where((v - C_) @ (u1 + u2) < 0, (v - H) @ u1, L1 + (v - C_) @ u2); a = esc(-0.03, 0.045, t); b = esc(L1 - 0.055, L1 - 0.002, t); c = esc(L1 + 0.002, L1 + 0.055, t); d = esc(L1 + L2 - 0.03, L1 + L2 - 0.008, t) * 0.5; return np.stack([1 - a, a * (1 - b), a * b * (1 - c), a * b * c * (1 - d), a * b * c * d], 1)
    W = pman(M[0]); dos_(P, 'manga', M, bl, 'blusa', ['hombro', 'brazo', 'codo', 'antebrazo', 'mano'], W, esc(L1 * 0.95, L1 * 0.55, (M[0] - H) @ u1))   # largo: lo que tapa siempre la capa
    e1 = un_(np.cross(u2, V(0, 1, 0))); R_ = np.stack([e1, np.cross(u2, e1), u2], 1); pu = une(quita(tubo(W_ - u2 * 0.026, W_ + u2 * 0.002, 0.0262, 0.0252), tubo(W_ - u2 * 0.05, W_ + u2 * 0.02, 0.0205), k=0.003), (aro(W_ - u2 * 0.024, 0.0262, 0.0022, R_), 0.002), (aro(W_ + u2 * 0.001, 0.0246, 0.0020, R_), 0.002), k=0.002)
    bo = bola(W_ - u2 * 0.013 + R_[:, 0] * -0.0268, 0.0042); M = malla(une(pu, (bo, 0)), W_ - 0.052, W_ + 0.052, 0.0023, 2600); wp = lambda v: np.stack([1 - esc(-0.03, 0.0, (v - W_) @ u2) * 0.7, esc(-0.03, 0.0, (v - W_) @ u2) * 0.7], 1); dos_(P, 'punio', M, bl * 0.97, 'blusa', ['antebrazo', 'mano'], wp(M[0]))
    an = np.linspace(0, 2 * np.pi, 96, endpoint=False); G = np.stack([W_ + u2 * h + (R_[:, 0] * np.cos(an)[:, None] + R_[:, 1] * np.sin(an)[:, None]) * (r0 + am * np.sin(an * 12))[:, None] for h, r0, am in ((-0.001, 0.0240, 0.0004), (0.004, 0.0250, 0.0016), (0.009, 0.0268, 0.0026), (0.014, 0.0288, 0.0034), (0.0142, 0.0278, 0.0034), (0.009, 0.0256, 0.0026), (0.002, 0.0236, 0.0012))]).astype(np.float32); M = rejilla(G, cierra=True); M = (M[0], M[1][:, ::-1], -M[2]) if (M[2][96 * 2:96 * 3] * (M[0][96 * 2:96 * 3] - W_)).sum() < 0 else M; dos_(P, 'volante', M, bl, 'blusa', ['antebrazo', 'mano'], wp(M[0]))
    cu = [cuerda([(0.004, -0.050, 1.272, 0.007), (0.022, -0.058, 1.258, 0.015), (0.046, -0.042, 1.260, 0.017), (0.057, -0.004, 1.272, 0.016), (0.042, 0.036, 1.284, 0.016), (0, 0.052, 1.290, 0.016)], 14, ((0.25, -0.5, 0.85), 0.22))]; M = malla(par(cu[0]), (-0.11, -0.11, 1.22), (0.11, 0.10, 1.34), 0.0032, 2600); P.pon('cuellito', M, bl, 'blusa', ['pecho', 'cuello'], 0.012)

    # pichi azul con peto, tirantes y botones
    az, azo = lin('#3f74cf'), lin('#2b52a4'); pf = [(0.80, 0.128), (0.86, 0.105), (0.93, 0.0840), (0.97, 0.0780), (1.06, 0.0830), (1.15, 0.0895), (1.21, 0.0830)]; pi = tela(torno(pf, (0, 0.014), 0, None, 0, 1.36, False), 0.0038); escote = lambda p: np.where(p[:, 1] < 0.014, 1.166 + 0.02 * np.clip(np.abs(p[:, 0]) / 0.09, 0, 1) ** 3, 1.150); lado_ = lambda p: np.maximum(p[:, 2] - escote(p), (np.abs(p[:, 0]) - (0.088 + 0.6 * np.maximum(1.10 - p[:, 2], 0))) * 0.9)
    f = lambda p: -smin(-pi(p), -np.maximum(lado_(p), 0.80 - p[:, 2]), 0.004); cinta = lambda p: np.maximum(np.maximum(np.abs(torno([(0.80, 0.128), (1.06, 0.0835), (1.15, 0.0905), (1.21, 0.0845), (1.245, 0.066), (1.268, 0.048)], (0, 0.014), 0, None, 0, 1.36, False)(p)) - 0.0034, np.abs(np.abs(p[:, 0]) - (0.058 - 0.10 * np.maximum(p[:, 2] - 1.18, 0))) - 0.0125), 1.13 - p[:, 2]); talle = lambda p: np.maximum(np.abs(torno([(0.80, 0.128), (0.93, 0.0860), (0.97, 0.0805), (1.0, 0.0815), (1.06, 0.085)], (0, 0.014), 0, None, 0, 1.36, False)(p)) - 0.0040, np.abs(p[:, 2] - 0.975) - 0.014)
    M = malla(une(f, (cinta, 0.002), (talle, 0.003)), (-0.19, -0.13, 0.80), (0.19, 0.16, 1.28), 0.0050, 6500); P.pon('pichi', M, lambda v, n: mez(np.broadcast_to(az, v.shape), azo, 0.30 * esc(0.2, 1, ruido(v, 10))), 'vaquero', ['cadera', 'tripa', 'pecho'], 0.02); bz = lambda x, z: float(apoya(torno(pf, (0, 0.014), 0, None, 0, 1.36, False), np.array([[x, -0.3, z]], np.float32))[0, 1])
    M = malla(une(*[lambda p, c=V(x, bz(x, 1.150) - 0.0065, 1.150): np.maximum(np.linalg.norm((p - c)[:, [0, 2]], axis=1) - 0.0098, np.abs(p[:, 1] - c[1]) - 0.0030) - 0.0012 for x in (-0.055, 0.055)], k=0), (-0.085, -0.13, 1.13), (0.085, -0.05, 1.17), 0.0020, 700); P.pon('botones', M, '#e2b65a', 'metal', ['pecho'])

    # capa corta de lana y capucha
    ro, ros, viv = lin('#e02230'), lin('#a3101f'), lin('#fff0d2'); tono = lambda v, n: mez(np.broadcast_to(ro, v.shape), ros, 0.22 * esc(0.1, 1, ruido(v, 7)))
    hond = lambda z: 0.0105 * esc(1.24, 1.08, z); pc = [(1.298, 0.034), (1.290, 0.050), (1.276, 0.080), (1.235, 0.110), (1.17, 0.140), (1.11, 0.162), (1.05, 0.178)]; ab = lambda p: np.abs(p[:, 0]) - (0.010 + 0.62 * np.clip(1.250 - p[:, 2], 0, 1) ** 0.92); bajo = lambda p: 1.062 + 0.035 * esc(0.02, -0.12, p[:, 1]) - p[:, 2]
    ct = torno(pc, (0, 0.018), 10, hond, 0.4, 1.80, False); cp = tela(ct, 0.0046); fren = lambda p: np.maximum(-ab(p) * 0.85, 0) if False else np.maximum(ab(p) * 0.85, p[:, 1] - 0.0); cp = quita(cp, fren, k=0.006); cp = lambda p, f=cp: -smin(-f(p), -bajo(p), 0.006); vivo = lambda p: np.maximum(np.abs(ct(p)) - 0.0062, np.where(p[:, 1] < 0, np.minimum(np.abs(ab(p) * 0.85 - 0.004), np.abs(bajo(p) + 0.004)), np.abs(bajo(p) + 0.004)) - 0.0042); top = plano((0, 0, 1), 1.303)
    cpv = lambda p: np.maximum(cp(p), p[:, 2] - 1.295); hs = ['pecho', 'caida', 'vuelo.L', 'vuelo.R', 'hombro.L', 'hombro.R', 'brazo.L', 'brazo.R']
    def pcapa(v): W = P.pesos(v, hs, 0.028); al = esc(1.29, 1.20, v[:, 2]); W[:, 1:] *= al[:, None]; W[:, 0] += 1 - W.sum(1); return W
    M = malla(cpv, (-0.37, -0.22, 1.03), (0.37, 0.25, 1.315), 0.0056, 10000); P.pon('capa', M, tono, 'panio', hs, W=pcapa(M[0])); vv = lambda p: np.maximum(np.maximum(vivo(p), np.maximum(bajo(p) - 0.003, -np.maximum(ab(p) * 0.85, p[:, 1]) - 0.003)), p[:, 2] - 1.288); M = malla(vv, (-0.37, -0.22, 1.03), (0.37, 0.25, 1.315), 0.0042, 6000); P.pon('vivocapa', M, viv, 'blusa', hs, W=pcapa(M[0]))
    cx = une(huevo((0, 0.040, 0.034), (0.160, 0.166, 0.152)), (cuerda([(0, 0.110, 0.115, 0.085), (0, 0.190, 0.115, 0.050), (0, 0.262, 0.075, 0.012)], 9), 0.07), (tubo((0, 0.030, -0.215), (0, 0.030, -0.08), 0.082, 0.128), 0.08)); pl = lambda p: 0.0034 * np.sin(p[:, 1] * 62 + np.abs(p[:, 0]) * 30 + p[:, 2] * 26 + 3 * ruido(p, 7)) * esc(-0.04, 0.09, p[:, 1]) * esc(0.28, 0.20, p[:, 1]) + 0.0024 * esc(-0.09, -0.19, p[:, 2]) * np.sin(np.arctan2(p[:, 0], -p[:, 1]) * 8 + 1); ex = infla(cx, pl); den = infla(cx, lambda p: pl(p) - 0.0085)
    boca_ = une(huevo((0, -0.196, 0.016), (0.1500, 0.200, 0.154)), (tubo((0, -0.140, -0.30), (0, -0.172, -0.06), 0.118, 0.150), 0.05)); cap = quita(quita(ex, den, k=0.004), boca_, k=0.006); cap = lambda p, f=cap: np.maximum(f(p), -0.205 - p[:, 2])
    def pcap(v): W = np.zeros((len(v), 4)); b = esc(-0.08, -0.170, v[:, 2]); c = esc(0.15, 0.25, v[:, 1]) * (1 - b); W[:, 0] = (1 - b) * (1 - c); W[:, 1] = c; W[:, 2] = b * esc(-0.11, -0.185, v[:, 2]); W[:, 3] = b - W[:, 2]; return W
    M = malla(cap, (-0.19, -0.17, -0.26), (0.19, 0.31, 0.235), 0.0050, 11000); v = M[0]; P.pon('capucha', (v + O, M[1], M[2]), lambda w, n: mez(tono(w, n), ros * 0.8, 0.6 * esc(-0.0045, -0.0075, trozos(infla(cx, pl), v))), 'panio', ['capucha', 'pico', 'pecho', 'cuello'], W=pcap(v))
    q = np.array([0, -0.08, 0.17], np.float32); T = np.radians(np.r_[np.linspace(0, 150, 60), np.linspace(152, 168.5, 14)]); L = []
    for t in T:   # donde se cortan la tela y la abertura, ángulo a ángulo
        for _ in range(14): F_ = np.array([cx(q[None])[0], boca_(q[None])[0] - 0.001, q[0] * np.cos(t) - (q[2] - 0.02) * np.sin(t)]); J_ = np.stack([gradiente(cx, q[None])[0], gradiente(boca_, q[None])[0], [np.cos(t), 0, -np.sin(t)]]); q = (q - np.clip(np.linalg.solve(J_ + 1e-6 * np.eye(3), F_), -0.01, 0.01)).astype(np.float32)
        L.append(q)
    L = np.array(L); L = np.concatenate([L[:0:-1] * V(-1, 1, 1), L]); M = cordon(L, 0.0058); P.pon('vivocapucha', (M[0] + O, M[1], M[2]), viv, 'blusa', ['capucha', 'pico', 'pecho', 'cuello'], W=pcap(M[0]))

    # lazo crema
    lz = une(*[quita(huevo((k * 0.0270, -0.094, 1.250), (0.0265, 0.0130, 0.0185), giro('y', -14 * k)), (huevo((k * 0.0330, -0.106, 1.249), (0.0130, 0.0100, 0.0085), giro('y', -14 * k)), 0.004), k=0.004) for k in (1, -1)], k=0.003); lz = une(lz, (huevo((0, -0.100, 1.248), (0.0095, 0.0085, 0.0105)), 0.0015)); M = malla(lz, (-0.07, -0.125, 1.21), (0.07, -0.07, 1.29), 0.0022, 2600); P.pon('lazada', M, lin('#fff3dc'), 'blusa', ['pecho'])
    for l, k in (('.L', 1), ('.R', -1)): tz = np.linspace(0, 1, 12); C0 = curva([(0, -0.089, 1.247, 0), (k * 0.014, -0.099, 1.213, 0), (k * 0.022, -0.105, 1.180, 0), (k * 0.030 + 0.003, -0.107, 1.140, 0)], 12)[:, :3]; w = 0.0050 + 0.0045 * tz; a = np.linspace(-1, 1, 5); Q = np.stack([C0 + V(1, 0, 0) * (w * x)[:, None] + V(0, -1, 0) * (0.0025 * np.cos(x * 1.5) + 0.0015 * np.sin(tz * 9 + x))[:, None] + V(0, 0, 1) * (0.006 * abs(x) * (tz > 0.99))[:, None] for x in a], 1); q1 = rejilla(Q); q2 = (q1[0] + V(0, 0.0022, 0), q1[1][:, ::-1], -q1[2]); P.pon('cinta' + l, une_mallas([q1, q2]), lin('#fff3dc'), 'blusa', ['lazo' + l, 'pecho'], W=np.tile(np.stack([esc(0, 0.25, np.repeat(tz, 5)), 1 - esc(0, 0.25, np.repeat(tz, 5))], 1), (2, 1)))
    return P
def cordon(C, r, n=8):
    """Tubo redondo a lo largo de unos puntos."""
    T = un_filas(np.gradient(C, axis=0)); F = un_filas(np.cross(T, V(0, 1, 0.01))); B = np.cross(T, F); a = np.linspace(0, 2 * np.pi, n, endpoint=False); N = F[:, None] * np.cos(a)[None, :, None] + B[:, None] * np.sin(a)[None, :, None]; return rejilla((C[:, None] + N * r).astype(np.float32), N.astype(np.float32), True)
def dos_(P, nombre, M, color, mat, hs, W, largo=0.0):
    for l, s in (('.L', 1), ('.R', -1)): P.pon(nombre + l, (M[0] * V(s, 1, 1), M[1] if s > 0 else M[1][:, ::-1], M[2] * V(s, 1, 1)), color, mat, [h + l for h in hs], W=W, largo=(lambda *_: largo) if isinstance(largo, np.ndarray) else largo)
