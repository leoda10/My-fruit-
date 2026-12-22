"""Taller de modelado: formas suaves (campos de distancia) que se convierten en mallas de Blender con color, material y pesos.

Ejes de Blender: x a la izquierda del personaje, y hacia su espalda (mira a −y), z arriba. Un niño mide 1.
"""
import bpy, math, numpy as np
from skimage.measure import marching_cubes
from scipy.interpolate import CubicSpline

V = lambda *a: np.array(a, np.float32)
DETALLE = 0.56   # cuántas caras de las pedidas se dejan (los normales son exactos, así que se nota poco)
def lin(h):
    """#rrggbb → color lineal."""
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)
def mez(a, b, k): k = np.clip(k, 0, 1)[..., None] if np.ndim(k) else min(1, max(0, k)); return a + (b - a) * k
def esc(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def giro(eje, g):
    a = math.radians(g); c, s = math.cos(a), math.sin(a); return np.array(dict(x=[[1, 0, 0], [0, c, -s], [0, s, c]], y=[[c, 0, s], [0, 1, 0], [-s, 0, c]], z=[[c, -s, 0], [s, c, 0], [0, 0, 1]])[eje], np.float32)

# ---------------------------------------------------------------- formas: cada una es una función de puntos (n×3) a distancias
def bola(c, r): c = V(*c); return lambda p: np.linalg.norm(p - c, axis=1) - r
def huevo(c, r, R=None):
    c, r = V(*c), V(*r)
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        a = np.linalg.norm(q / r, axis=1); b = np.linalg.norm(q / (r * r), axis=1); return a * (a - 1) / np.maximum(b, 1e-6)
    return f
def tubo(a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; d = b - a; L = max(1e-9, float(d @ d))
    def f(p): t = np.clip((p - a) @ d / L, 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1) - (ra + (rb - ra) * t)
    return f
def curva(P, n):
    P = np.array(P, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :3], axis=0), axis=1))]; return CubicSpline(t, P, bc_type='natural')(np.linspace(0, t[-1], n)).astype(np.float32)
def cuerda(P, n=14, aplana=None):
    """Tubo por una curva; cada punto: x, y, z, radio. aplana: (dirección, factor) para mechones y cintas."""
    Q = curva(P, n); Q[:, 3] = np.maximum(Q[:, 3], 0.0008)
    def f(p):
        if aplana is not None: u, k = V(*aplana[0]), aplana[1]; u = u / np.linalg.norm(u)
        m = np.full(len(p), 1e3, np.float32)
        for a, b in zip(Q[:-1], Q[1:]):
            d = b[:3] - a[:3]; L = max(1e-9, float(d @ d)); t = np.clip((p - a[:3]) @ d / L, 0, 1); q = p - a[:3] - t[:, None] * d
            if aplana is not None: q = q + np.outer(q @ u, u) * (1 / k - 1)
            m = np.minimum(m, np.linalg.norm(q, axis=1) - (a[3] + (b[3] - a[3]) * t))
        return m if aplana is None else m * 0.7
    return f
def torno(perfil, c=(0, 0), pliegues=0, hondo=None, fase=0, ovalo=1.0, tapa=True):
    """Pieza de revolución: perfil [(z, radio)…]. pliegues: cuántos; hondo(z): su profundidad. ovalo: ancho frente a fondo."""
    z, r = np.array(perfil, float).T; o = np.argsort(z); S = CubicSpline(z[o], r[o], bc_type='natural'); z0, z1 = z.min(), z.max(); dS = S.derivative()
    def f(p):
        x, y = (p[:, 0] - c[0]) / ovalo, p[:, 1] - c[1]; Z = np.clip(p[:, 2], z0, z1); R = S(Z); a = np.arctan2(x, -y); q = np.hypot(x, y)
        if pliegues: w = np.sin(a * pliegues + fase + 0.7 * np.sin(a * 2 + 1)); R = R + hondo(Z) * (w - 0.25 * np.sin(2 * (a * pliegues + fase)))
        d = (q - R) / np.sqrt(1 + dS(Z) ** 2)
        if tapa: d = np.maximum(d, np.maximum(p[:, 2] - z1, z0 - p[:, 2]))
        return d.astype(np.float32)
    return f
def caja(c, h, r=0.0, R=None):
    c, h = V(*c), V(*h) - r
    def f(p):
        q = p - c
        if R is not None: q = q @ R
        q = np.abs(q) - h; return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
    return f
def aro(c, R, r, M=None, ovalo=1.0):
    c = V(*c)
    def f(p):
        q = p - c
        if M is not None: q = q @ M
        return np.hypot(np.hypot(q[:, 0] / ovalo, q[:, 1]) - R, q[:, 2]) - r
    return f
def plano(n, d): n = V(*n); n = n / np.linalg.norm(n); return lambda p: p @ n - d

def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * 0.25
def une(*l, k=0.02):
    def f(p):
        d = (l[0][0] if isinstance(l[0], tuple) else l[0])(p)
        for g in l[1:]: g, q = g if isinstance(g, tuple) else (g, k); d = smin(d, g(p), q) if q else np.minimum(d, g(p))
        return d
    return f
def quita(a, *l, k=0.01):
    def f(p):
        d = a(p)
        for b in l: b, q = b if isinstance(b, tuple) else (b, k); d = -smin(-d, b(p), q)
        return d
    return f
def corta(a, *l, k=0.01):
    def f(p):
        d = a(p)
        for b in l: d = -smin(-d, -b(p), k)
        return d
    return f
def tela(a, t): return lambda p: np.abs(a(p)) - t
def infla(a, t): return lambda p: a(p) - (t(p) if callable(t) else t)
def espejo(a): return lambda p: a(p * V(-1, 1, 1))
def par(a): return lambda p: a(np.c_[np.abs(p[:, 0]), p[:, 1:]])
def ruido(p, f, s=0):
    """Ruido suave en 3D, de −1 a 1."""
    q = p * f + s; i = np.floor(q); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for k in range(8):
        b = np.array([k & 1, k >> 1 & 1, k >> 2 & 1]); h = np.sin((i + b) @ np.array([127.1, 311.7, 74.7])) * 43758.5453; r = r + np.prod(np.where(b, u, 1 - u), axis=1) * (h - np.floor(h))
    return (r * 2 - 1).astype(np.float32)

# ---------------------------------------------------------------- de forma a malla
def trozos(f, p, n=260000): return np.concatenate([np.asarray(f(p[i:i + n].astype(np.float32)), np.float32) for i in range(0, len(p), n)])
def gradiente(f, p, e=0.0012): return np.stack([trozos(f, p + V(*(e * (i == j) for i in range(3)))) - trozos(f, p - V(*(e * (i == j) for i in range(3)))) for j in range(3)], 1) / (2 * e)
def malla(f, lo, hi, paso, caras=None):
    """Superficie f = 0 dentro de la caja lo–hi. caras: cuántos triángulos se quieren."""
    lo, hi = np.array(lo, float), np.array(hi, float); C = 4; n = np.ceil((hi - lo) / (paso * C)).astype(int) + 1; ej = [lo[i] + np.arange(n[i]) * paso * C for i in range(3)]
    G = np.stack(np.meshgrid(*ej, indexing='ij'), -1).reshape(-1, 3); g = trozos(f, G).reshape(n); from scipy.ndimage import zoom, binary_dilation
    m = (n - 1) * C + 1; D = zoom(g, m / n, order=1, grid_mode=False, mode='nearest'); cerca = np.abs(g) < paso * C * 2.6; cerca = binary_dilation(cerca, iterations=1); fino = zoom(cerca.astype(np.uint8), m / n, order=0, grid_mode=False, mode='nearest') > 0
    ix = np.argwhere(fino); D[tuple(ix.T)] = trozos(f, lo + ix * paso); v, t, _, _ = marching_cubes(D, 0, spacing=(paso,) * 3); v = v + lo; t = t[:, ::-1]
    if caras and len(t) > caras * DETALLE: v, t = simplifica(v, t, caras * DETALLE / len(t))
    for _ in range(3): d = trozos(f, v); N = gradiente(f, v); v = v - np.clip(d, -paso, paso)[:, None] * N / np.maximum((N * N).sum(1), 0.05)[:, None]
    N = gradiente(f, v); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]; a, b, c = (v[t[:, i]] for i in range(3)); 
    if (np.cross(b - a, c - a) * N[t].mean(1)).sum() < 0: t = t[:, ::-1]
    return v.astype(np.float32), t.astype(np.int32), N.astype(np.float32)
def simplifica(v, t, k):
    me = bpy.data.meshes.new('x'); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new('x', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = k; m.use_collapse_triangulate = True; dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh()
    V2 = np.zeros(len(e.vertices) * 3, np.float32); e.vertices.foreach_get('co', V2); e.calc_loop_triangles(); T = np.zeros(len(e.loop_triangles) * 3, np.int32); e.loop_triangles.foreach_get('vertices', T); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return V2.reshape(-1, 3), T.reshape(-1, 3)
def rejilla(P, N=None, cierra=False):
    """Malla a partir de una rejilla de puntos (n×m×3)."""
    n, m = P.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m - (0 if cierra else 1)), indexing='ij'); a = i * m + j; b = i * m + (j + 1) % m; c, d = a + m, b + m; t = np.concatenate([np.stack([a, c, b], -1).reshape(-1, 3), np.stack([b, c, d], -1).reshape(-1, 3)]); v = P.reshape(-1, 3)
    if N is None: q = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros_like(v); [np.add.at(N, t[:, k], q) for k in range(3)]; N = N / np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]
    else: N = N.reshape(-1, 3)
    a, b, c = (v[t[:, i]] for i in range(3))
    if (np.cross(b - a, c - a) * N[t[:, 0]]).sum() < 0: t = t[:, ::-1]
    return v.astype(np.float32), t.astype(np.int32), N.astype(np.float32)

# ---------------------------------------------------------------- materiales: rugosidad, brillo de tela, piel translúcida, pelo (largo), luz propia, trama
MAT = dict(piel=(0.52, 0.10, 0.9, 0, 0, 0), tela=(0.9, 0.7, 0.05, 0, 0, 1), lana=(0.95, 1.0, 0.05, 0, 0, 2), cuero=(0.5, 0.1, 0, 0, 0, 3), pelo=(0.45, 0.3, 0.2, 0, 0, 4), ojo=(0.06, 0, 0, 0, 0, 0), liso=(0.4, 0, 0, 0, 0, 0), mate=(0.85, 0, 0.1, 0, 0, 0), madera=(0.7, 0, 0, 0, 0, 5), metal=(0.28, 0, 0, 0, 0, 6), luz=(0.5, 0, 0, 0, 1, 0), pelaje=(0.9, 0.5, 0.2, 1, 0, 0), diente=(0.25, 0, 0.5, 0, 0, 0), cuadros=(0.9, 0.7, 0.05, 0, 0, 7), punto=(0.95, 1.0, 0.05, 0, 0, 8), lunares=(0.9, 0.7, 0.05, 0, 0, 9))

class Personaje:
    """Junta piezas (malla + color + material + pesos) y un esqueleto."""
    def __init__(s, nombre): s.nombre = nombre; s.piezas = []; s.huesos = {}; s.orden = []
    def hueso(s, n, padre, a, b, r=0.04, muelle=None):
        """a, b: principio y fin. r: grosor, para repartir pesos. muelle: (rigidez, freno, cuánto cuelga 0–1) si se mueve solo."""
        s.huesos[n] = dict(padre=padre, a=V(*a), b=V(*b), r=r, muelle=muelle); s.orden.append(n)
    def hueso2(s, n, padre, a, b, r=0.04, muelle=None):
        for l, k in (('.L', 1), ('.R', -1)): s.hueso(n + l, padre + l if padre + l in s.huesos else padre, (a[0] * k, *a[1:]), (b[0] * k, *b[1:]), r, muelle)
    def pesos(s, p, hs, k=0.02):
        D = []
        for h in hs:
            H = s.huesos[h]; d = H['b'] - H['a']; L = max(1e-9, float(d @ d)); t = np.clip((p - H['a']) @ d / L, 0, 1); D.append(np.linalg.norm(p - H['a'] - t[:, None] * d, axis=1) - H['r'])
        D = np.stack(D, 1); W = np.exp(-(D - D.min(1, keepdims=True)) / k); return W / W.sum(1, keepdims=True)
    def pon(s, nombre, M, color, mat='mate', hs=None, k=0.02, W=None, ao=True, peine=None, largo=0.0):
        """color: #hex, vector o función(p, n) → n×3. hs: huesos que la mueven. peine: función(p, n) → dirección del pelo; largo: su longitud."""
        v, t, n = M; m = dict(zip(('rug', 'brillo', 'sss', 'pelaje', 'luz', 'trama'), MAT[mat])); c = lin(color) if isinstance(color, str) else color(v, n) if callable(color) else color; c = np.broadcast_to(np.asarray(c, np.float32), (len(v), 3)).copy()
        w = s.pesos(v, hs, k) if W is None else W; J = np.zeros((len(v), len(s.orden)), np.float32)
        for i, h in enumerate(hs): J[:, s.orden.index(h)] += w[:, i]
        L = np.broadcast_to(np.asarray(largo(v, n) if callable(largo) else largo, np.float32), (len(v),)).copy(); P = np.zeros_like(v) if peine is None else np.asarray(peine(v, n), np.float32)
        s.piezas.append(dict(nombre=nombre, v=v, t=t, n=n, c=c, m=m, J=J, ao=ao, largo=L, peine=P)); return s

    # ---- a Blender
    def monta(s, col=None):
        """Crea el esqueleto y las mallas en la escena de Blender."""
        col = col or bpy.context.scene.collection; ar = bpy.data.armatures.new(s.nombre); A = s.arm = bpy.data.objects.new(s.nombre, ar); col.objects.link(A); bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode='EDIT')
        for n in s.orden:
            h = s.huesos[n]; b = ar.edit_bones.new(n); b.head = h['a'].tolist(); b.tail = h['b'].tolist(); b.roll = 0
            if h['padre']: b.parent = ar.edit_bones[h['padre']]
        bpy.ops.object.mode_set(mode='OBJECT'); s.obj = []
        for q in s.piezas:
            me = bpy.data.meshes.new(q['nombre']); me.from_pydata(q['v'].tolist(), [], q['t'].tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.normals_split_custom_set_from_vertices(q['n'].tolist()); a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[q['c'], np.ones(len(q['c']))].astype(np.float32).ravel())
            o = bpy.data.objects.new(q['nombre'], me); col.objects.link(o); o.parent = A; me.materials.append(material(q['m'])); s.obj.append(o)
            for i in np.nonzero(q['J'].max(0) > 0.004)[0]:
                g = o.vertex_groups.new(name=s.orden[i]); w = q['J'][:, i]
                for v in np.nonzero(w > 0.004)[0]: g.add([int(v)], float(w[v]), 'REPLACE')
            o.modifiers.new('esqueleto', 'ARMATURE').object = A
        return s
_mats = {}
def material(m):
    k = tuple(m.values())
    if k in _mats and _mats[k].name in bpy.data.materials: return _mats[k]
    M = bpy.data.materials.new('m%d' % len(_mats)); M.use_nodes = True; N = M.node_tree; b = next(x for x in N.nodes if x.type == 'BSDF_PRINCIPLED'); a = N.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; N.links.new(a.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = m['rug']; b.inputs['Sheen Weight'].default_value = m['brillo'] * 0.5; b.inputs['Subsurface Weight'].default_value = m['sss'] * 0.35; b.inputs['Subsurface Scale'].default_value = 0.03; b.inputs['Metallic'].default_value = float(m['trama'] == 6)
    if m['luz']: N.links.new(a.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 2
    _mats[k] = M; return M

# ---------------------------------------------------------------- caras: ojos, párpados, cejas y boca
def ojo(P, lado, c, r, iris='#5a8a4a', borde='#1c3020', pupila='#08060a', blanco='#f6f2ea', mira=(0, -1, 0), ai=36, ap=17, hueso='ojo', luz=True, rasgada=1.0):
    """Globo con anillos exactos: pupila, iris, borde y blanco. ai, ap: tamaño en grados."""
    k = {'.L': 1, '.R': -1}[lado]; c = V(c[0] * k, *c[1:]); u = V(mira[0] * k, *mira[1:]); u /= np.linalg.norm(u); e1 = np.cross(u, V(0, 0, 1)); e1 /= np.linalg.norm(e1); e2 = np.cross(e1, u)
    A = [0, ap * 0.5, ap - 0.6, ap + 0.6, (ap + ai) / 2, ai - 5, ai - 3.2, ai, ai + 1.4, ai + 14, 75, 100, 130, 180]; I, B, Pu, W = lin(iris), lin(borde), lin(pupila), lin(blanco); C = [Pu, Pu, Pu, mez(I, B, 0.45), I, mez(I, V(1, 1, 1), 0.10), mez(I, B, 0.6), B, W, W, W, W * 0.9, W * 0.8, W * 0.8]; m = 40; f = np.linspace(0, 2 * np.pi, m, endpoint=False); G = np.radians(np.array(A, float)); Rg = np.where(np.array(A)[:, None] <= ap + 1, rasgada, 1.0)
    d = np.cos(G)[:, None, None] * u + (np.sin(G)[:, None] * np.cos(f) * Rg)[..., None] * e1 + (np.sin(G)[:, None] * np.sin(f))[..., None] * e2; d /= np.linalg.norm(d, axis=2, keepdims=True); M = rejilla(c + d * r, d, True); col = np.repeat(np.array(C)[:, None], m, 1).copy(); s = np.sin(f)
    for i in (3, 4, 5): col[i] *= (1.0 - 0.55 * np.clip(s, 0, 1) + 0.75 * np.clip(-s, 0, 1))[:, None]   # el iris se aclara por abajo, como en un ojo de verdad
    P.pon('ojo' + lado, M, col.reshape(-1, 3), 'ojo', [hueso + lado], ao=False)
    if luz:
        for (x, y, q) in ((-0.34, 0.40, 0.20), (0.30, -0.34, 0.09)):
            w = V(*(u + x * e1 * 1 + y * e2)); w /= np.linalg.norm(w); a1 = np.cross(w, V(0, 0, 1)); a1 /= np.linalg.norm(a1); a2 = np.cross(a1, w); R = np.array([0.0, 0.6, 1.0]); d2 = w + (q * R[:, None] * np.cos(f))[..., None] * a1 + (q * R[:, None] * np.sin(f))[..., None] * a2; d2 /= np.linalg.norm(d2, axis=2, keepdims=True); P.pon('brillo' + lado, rejilla(c + d2 * r * 1.012, d2, True), '#ffffff', 'luz', [hueso + lado], ao=False)
def parpado(P, lado, c, r, color, borde='#3a2018', arriba=28, abajo=-38, grosor=1.06, pestana=0.0, ancho=78, inclina=0, hueso='parpado', tb=None):
    """Dos cascarones sobre el ojo. arriba, abajo: por dónde asoman en reposo (grados)."""
    k = {'.L': 1, '.R': -1}[lado]; c0 = V(c[0] * k, *c[1:]); R0 = giro('y', inclina * k); cu = color if callable(color) else None; co = lin(color) if isinstance(color, str) else None; bo = lin(borde)
    for nom, e0, sg in (('sup', arriba, 1), ('inf', abajo, -1)):
        th = np.r_[0, 1.6, 4.2, 5.2, 9, 20, 40, 65, 95, 125] if sg > 0 else np.r_[0, 1.2, 2.2, 6, 14, 30, 55, 80]; f = np.linspace(-1, 1, 23); g = np.radians(ancho) * f; T = np.radians(e0 + sg * th); rr = r * grosor * np.ones(len(th)); rr[0] = r * 1.005
        if sg > 0: rr[1:3] *= 1.018
        d = np.stack([np.sin(g)[None] * np.ones(len(T))[:, None], -np.cos(g)[None] * np.cos(T)[:, None], np.cos(g)[None] * np.sin(T)[:, None]], -1); d = d @ R0.T; q = d * rr[:, None, None]
        if sg > 0 and pestana: w = np.exp(-((f * k - 0.62) / 0.16) ** 2); q[1] += (d[1] * 0.7 + V(0.75 * k, 0, 0.35)) * (w * pestana)[:, None]
        v, t, n = rejilla(c0 + q, d)
        col = np.broadcast_to(co, (len(v), 3)).copy() if cu is None else np.array(cu(v, n), np.float32); nb = 3 if sg > 0 else 1; col[:nb * len(f)] = bo if sg > 0 else mez(col[:nb * len(f)], bo, 0.35); P.pon('parpado' + nom + lado, (v, t, n), col, 'piel', [hueso + ('' if sg > 0 else 'inf') + lado], ao=False)
def boca(P, cara, c, ancho=0.036, abre=0.012, labio=0.0034, color='#8c2c2c', dentro='#4a0d14', lengua='#b8444e', dientes=True, fuera=0.0016, tabla='cabeza', curva0=0.006):
    """Boca pegada a la cara: cuatro huesos (comisuras y labios) le dan cualquier forma. cara: forma de la cabeza."""
    c = V(*c); U = np.linspace(-1, 1, 25); filas = [(1, 1), (1, 0), (0.98, 0), (0.66, 0), (0.62, 0), (0.30, 0), (0, 0), (-0.35, 0), (-0.42, 0), (-0.98, 0), (-1, 0), (-1, -1)]; L, D, G, Di = lin(color), lin(dentro), lin(lengua), lin('#fbf6ec'); cols = [L, L, Di if dientes else D, Di if dientes else D, D, D * 0.6, D * 0.7, D, G, G, L, L]; Q = []
    arco = 1 - U ** 2; x = c[0] + U * ancho
    for h, l in filas: Q.append(np.stack([x + l * 0 + (U ** 9) * labio * (1 if l else 0), np.full(25, c[1] - 0.2), c[2] + curva0 * (U ** 2) * 2 + arco * abre * h + l * labio], 1))
    Q = np.array(Q, np.float32); p = Q.reshape(-1, 3).copy(); p = apoya(cara, p); n = gradiente(cara, p); n /= np.linalg.norm(n, axis=1)[:, None]; ho = np.zeros((len(filas), 25)); ho[3:9] = -0.6; p = p + n * (fuera + 0.0012 * np.repeat([1.6, 1.2, 0, 0, -0.4, -0.6, -0.6, -0.6, -0.2, 0, 1.2, 1.6], 25)[:, None]); v, t, nn = rejilla(p.reshape(len(filas), 25, 3), n.reshape(len(filas), 25, 3))
    u = np.tile(U, len(filas)); h = np.repeat([q[0] for q in filas], 25); esq = np.abs(u) ** 2.2; W = np.stack([esq * (u > 0), esq * (u < 0), (1 - esq) * (0.5 + h / 2), (1 - esq) * (0.5 - h / 2)], 1); P.pon('boca', (v, t, n), np.where((np.isin(np.repeat(np.arange(len(filas)), 25), (8, 9)) & (np.abs(u) > 0.6))[:, None], D, np.repeat(np.array(cols), 25, 0)), 'mate', ['comisura.L', 'comisura.R', 'labiosup', 'labioinf'], W=W, ao=False)
def apoya(f, p, d=V(0, 1, 0), n=60):
    """Lleva puntos hasta la superficie siguiendo d."""
    p = p.copy()
    for _ in range(n): p = p + np.clip(trozos(f, p), -0.05, 0.05)[:, None] * 0.9 * d
    return p
