"""De Blender al juego: malla con esqueleto, formas de la cara y gestos, en un solo archivo comprimido.

python exporta.py CARPETA
Vértice (32 bytes): sitio 3×i16, grietas i16, normal 3×i16, material u8, libre u8, color 4×u8, huesos 4×u8, pesos 4×u8, peine 3×i8, largo u8. Las piezas de la cara van delante.
Forma: qué vértices mueve (u16) y cuánto (sitio 3×i16 en 1/2^19, normal 3×i8 en 1/63).
"""
import warnings; warnings.filterwarnings('ignore')
import sys, os, json, gzip, struct, time
import bpy, addon_utils
from taller import *; import joven as J, anima, actuacion

def grietas(P, muestras=48, alcance=0.16):
    """Oclusión ambiental calculada con Cycles, por vértice."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = alcance; sc.render.bake.target = 'VERTEX_COLORS'; R = []
    for q, o in zip(P.piezas, P.obj):
        if not q['ao']: R.append(np.ones(len(q['v']))); continue
        a = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); c = np.zeros(len(q['v']) * 4, np.float32); a.data.foreach_get('color', c); g = c.reshape(-1, 4)[:, 0]; t = q['t']; s = g.copy(); n = np.ones(len(g))
        for i in range(3): np.add.at(s, t[:, i], g[t[:, (i + 1) % 3]]); np.add.at(n, t[:, i], 1)
        R.append(s / n)
    return R
y3 = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)   # el juego usa y hacia arriba
def escribe(P, ruta, G=None):
    G = G if G is not None else grietas(P.monta()); todo = np.concatenate([q['v'] for q in P.piezas]); E_ = float(np.abs(todo).max()) * 1.001; orden = sorted(range(len(P.piezas)), key=lambda i: 'F' not in P.piezas[i]); V_, I_, mats, F = [], [], [], {f: [] for f in J.FORMAS_}; ini = nc = ic = 0
    for i in orden:
        q, ao = P.piezas[i], G[i]; m = [q['m'][k] for k in ('rug', 'brillo', 'sss', 'luz', 'trama')]
        if m not in mats: mats.append(m)
        n = len(q['v']); K = np.argsort(-q['J'], 1)[:, :4]; W = np.take_along_axis(q['J'], K, 1); W = W / W.sum(1, keepdims=True); W8 = np.round(W * 255).astype(int); W8[:, 0] += 255 - W8.sum(1); K = np.where(W8 > 0, K, 0); r = np.zeros(n, [('p', '<i2', 3), ('ao', '<i2'), ('n', '<i2', 3), ('m', 'u1'), ('x', 'u1'), ('c', 'u1', 4), ('j', 'u1', 4), ('w', 'u1', 4), ('k', 'i1', 3), ('l', 'u1')])
        nn = q.get('n0', q['n']); r['p'] = np.round(y3(q.get('v0', q['v'])) / E_ * 32767); r['ao'] = np.round(np.clip(ao, 0, 1) * 32767); r['n'] = np.round(y3(nn / np.maximum(np.linalg.norm(nn, axis=1), 1e-6)[:, None]) * 32767); r['m'] = mats.index(m); r['x'] = np.round(np.clip(q.get('libre', np.zeros(n)), 0, 1) * 255); r['c'][:, :3] = np.round(np.sqrt(np.clip(q['c'], 0, 1)) * 255); r['j'], r['w'] = K, W8; r['k'] = np.round(np.clip(y3(q['peine']), -1, 1) * 127); r['l'] = np.round(np.clip(q['largo'], 0, 1) * 255); V_.append(r); I_.append((q['t'] + ini).ravel())
        for f, (d, dn) in q.get('F', {}).items():
            k = np.nonzero((np.abs(d).max(1) > 4e-5) | (np.abs(dn).max(1) > 0.02))[0]
            if len(k): F[f].append((k + ini, d[k], dn[k]))
        ini += n
        if 'F' in q: nc, ic = ini, ic + q['t'].size
    v, ix = np.concatenate(V_), np.concatenate(I_); chico = ini < 65536; formas, fb = [], []
    for f, l in F.items():
        if not l: continue
        k, d, dn = (np.concatenate([x[i] for x in l]) for i in range(3)); formas.append([f, len(k)]); fb += [k.astype('<u2').tobytes(), np.round(np.clip(y3(d) * 2 ** 19, -32767, 32767)).astype('<i2').tobytes(), np.round(np.clip(y3(dn) * 63, -127, 127)).astype('i1').tobytes()]
    al = lambda b: b + b'\0' * (-len(b) % 4); fb = [al(b) for b in fb]; B, ges_ = actuacion.gestos(P); A = anima.Actor(P, B, getattr(P, 'estilo', None)); A.extra = getattr(P, 'extra', None); ges, datos, o = {}, [], 0
    for n, g in ges_.items():
        Q, D, S = anima.graba(A, g); pistas = []; Q = np.stack([Q[..., 0], Q[..., 2], -Q[..., 1], Q[..., 3]], -1); D = np.stack([D[..., 0], D[..., 2], -D[..., 1]], -1); T = np.arange(len(Q)) / anima.FPS
        for b in range(len(P.orden)):
            if P.huesos[P.orden[b]]['muelle']: continue
            for tipo, X, cero, u in (('q', Q[:, b], np.array([0, 0, 0, 1.0]), 4), ('d', D[:, b], np.zeros(3), 3)):
                if np.abs(X - cero).max() < 1e-4: continue
                fijo = np.abs(X - X[:1]).max() < 1e-4; Y = np.round(np.clip((X[:1] if fijo else X) * 32767, -32767, 32767)).astype('<i2'); pistas.append([tipo, b, o, 1 if fijo else len(X)]); datos.append(Y.ravel()); o += Y.size
        for c in J.FORMAS + actuacion.SUELTOS:   # la cara: cada forma es una pista de un número
            if 'c:' + c not in g.F: continue
            X = np.array([float(g.F['c:' + c](t)[0]) for t in T])
            if np.abs(X).max() < 2e-3: continue
            Y = np.round(np.clip(X * 16384, -32767, 32767)).astype('<i2'); pistas.append(['c', c, o, len(Y)]); datos.append(Y); o += Y.size
        ges[n] = dict(n=len(Q), dur=round(g.dur, 4), bucle=int(g.bucle), pistas=pistas)
    d = np.concatenate(datos); y = lambda a: [round(float(a[0]), 5), round(float(a[2]), 5), round(float(-a[1]), 5)]; hs = [[h, P.orden.index(q['padre']) if q['padre'] else -1, y(q['a']), y(q['b']), list(q['muelle']) if q['muelle'] else 0] for h, q in ((h, P.huesos[h]) for h in P.orden)]
    crudo = [al(v.tobytes()), al(ix.astype('<u2' if chico else '<u4').tobytes()), al(d.tobytes()), *fb]; ficha = dict(nombre=P.nombre, escala=E_, v=len(v), i=len(ix), vc=nc, ic=ic, chico=int(chico), mats=mats, huesos=hs, fps=anima.FPS, formas=formas, gestos=ges, datos=len(d), ojo=dict(c=y(J.OJO + J.O), r=J.RO)); j = json.dumps(ficha, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    with open(ruta, 'wb') as s: s.write(gzip.compress(struct.pack('<I', len(j)) + j + b''.join(crudo), 9, mtime=0))
    print(f"{P.nombre}: {len(v)} vértices ({nc} de cara), {len(ix) // 3} caras, {len(P.orden)} huesos, {len(formas)} formas ({sum(map(len, fb)) // 1024} KB), {len(ges)} gestos ({len(d) * 2 // 1024} KB), {os.path.getsize(ruta) // 1024} KB en total")
if __name__ == '__main__': t = time.time(); os.makedirs(sys.argv[1], exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True); escribe(J.joven(), os.path.join(sys.argv[1], 'joven.bin')); print(round(time.time() - t, 1), 's')
