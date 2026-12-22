"""Lleva un personaje de Blender al juego: python exporta.py CARPETA nombre…  →  CARPETA/nombre.bin

El archivo: largo de la ficha (4 bytes), ficha JSON (huesos, muelles, materiales, gestos, trozos) y datos seguidos.
Vértice (28 bytes): posición int16×3 y grieta int16 · normal int8×3 y material · color×3 y libre · 4 huesos · 4 pesos · peine int8×3 y largo.
"""
import warnings; warnings.filterwarnings('ignore'); import sys, os, json, struct, gzip, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, addon_utils, numpy as np
from taller import *; import caperucita as C, anima

def grietas(P, muestras=48, alcance=0.22):
    """Oclusión ambiental calculada con Cycles, por vértice."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = alcance; sc.render.bake.target = 'VERTEX_COLORS'; R = []
    for q, o in zip(P.piezas, P.obj):
        if not q['ao']: R.append(np.ones(len(q['v']))); continue
        a = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); c = np.zeros(len(q['v']) * 4, np.float32); a.data.foreach_get('color', c); g = c.reshape(-1, 4)[:, 0]
        t = q['t']; s = g.copy(); n = np.ones(len(g))
        for i in range(3): np.add.at(s, t[:, i], g[t[:, (i + 1) % 3]]); np.add.at(n, t[:, i], 1)
        R.append(s / n)
    return R
def escribe(P, ruta):
    P.monta(); G = grietas(P); ini = 0; V_, I_, trozos_, mats = [], [], [], []; todo = np.concatenate([q['v'] for q in P.piezas]); E_ = float(np.abs(todo).max()) * 1.001; orden = sorted(range(len(P.piezas)), key=lambda i: P.piezas[i]['m']['pelaje'])
    for i in orden:
        q, ao = P.piezas[i], G[i]; m = [q['m'][k] for k in ('rug', 'brillo', 'sss', 'luz', 'trama', 'pelaje')]
        if m not in mats: mats.append(m)
        n = len(q['v']); J = np.argsort(-q['J'], 1)[:, :4]; W = np.take_along_axis(q['J'], J, 1); W = W / W.sum(1, keepdims=True); W8 = np.round(W * 255).astype(int); W8[:, 0] += 255 - W8.sum(1); J = np.where(W8 > 0, J, 0); y = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)   # el juego usa y hacia arriba
        r = np.zeros(n, [('p', '<i2', 3), ('ao', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 4), ('j', 'u1', 4), ('w', 'u1', 4), ('k', 'i1', 3), ('l', 'u1')]); r['p'] = np.round(y(q['v']) / E_ * 32767); r['ao'] = np.round(np.clip(ao, 0, 1) * 32767); r['n'] = np.round(y(q['n']) * 127); r['m'] = mats.index(m); r['c'][:, :3] = np.round(np.sqrt(np.clip(q['c'], 0, 1)) * 255); r['j'], r['w'] = J, W8; k = q['peine']; r['k'] = np.round(np.clip(y(k), -1, 1) * 127); r['l'] = np.round(np.clip(q['largo'] / 0.12, 0, 1) * 255); V_.append(r); a = sum(len(x) for x in I_); I_.append((q['t'] + ini).ravel()); ini += n
        if q['m']['pelaje']: trozos_.append([a, q['t'].size])
    v, ix = np.concatenate(V_), np.concatenate(I_); chico = ini < 65536; B, G_ = anima.GESTOS[P.nombre](); A = anima.Actor(P, B, getattr(P, 'estilo', None)); A.extra = getattr(P, 'extra', None); ges, datos = {}, []; o = 0
    for n, g in G_.items():
        if n == 'calma' and 'acecha' in G_: continue
        Q, D, S = anima.graba(A, g); pistas = []; Q = np.stack([Q[..., 0], Q[..., 2], -Q[..., 1], Q[..., 3]], -1); D = np.stack([D[..., 0], D[..., 2], -D[..., 1]], -1); S = S[..., [0, 2, 1]]
        for b in range(len(P.orden)):
            if P.huesos[P.orden[b]]['muelle']: continue
            for tipo, X, cero, e, u in (('q', Q[:, b], np.array([0, 0, 0, 1.0]), 32767, 4), ('d', D[:, b], np.zeros(3), 32767, 3), ('s', S[:, b], np.ones(3), 16384, 3)):
                if np.abs(X - cero).max() < 1e-4: continue
                fijo = np.abs(X - X[:1]).max() < 1e-4; Y = np.round(np.clip((X[:1] if fijo else X) * e, -32767, 32767)).astype('<i2'); pistas.append([tipo, b, o, 1 if fijo else len(X)]); datos.append(Y.ravel()); o += Y.size
        ges[n] = dict(n=len(Q), dur=round(g.dur, 4), bucle=int(g.bucle), pistas=pistas)
    d = np.concatenate(datos); y = lambda a: [round(float(a[0]), 5), round(float(a[2]), 5), round(float(-a[1]), 5)]; hs = [[h, P.orden.index(q['padre']) if q['padre'] else -1, y(q['a']), y(q['b']), list(q['muelle']) if q['muelle'] else 0] for h, q in ((h, P.huesos[h]) for h in P.orden)]
    crudo = [v.tobytes(), ix.astype('<u2' if chico else '<u4').tobytes(), d.tobytes()]; crudo = [c + b'\0' * (-len(c) % 4) for c in crudo]; ficha = dict(nombre=P.nombre, escala=E_, alto=round(float(todo[:, 2].max()), 3), v=len(v), i=len(ix), chico=int(chico), mats=mats, pelo=trozos_, huesos=hs, fps=anima.FPS, gestos=ges, parpado=list(getattr(P, 'estilo', {}).get('parpado', (41, 44))), datos=len(d)); j = json.dumps(ficha, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    with open(ruta, 'wb') as s: s.write(gzip.compress(struct.pack('<I', len(j)) + j + b''.join(crudo), 9, mtime=0))
    print(f"{P.nombre}: {len(v)} vértices, {len(ix) // 3} caras, {len(P.orden)} huesos, {len(ges)} gestos, {os.path.getsize(ruta) // 1024} KB (gestos {len(d) * 2 // 1024})")
if __name__ == '__main__':
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:]: t = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True); escribe(C.ELENCO[n](), os.path.join(sys.argv[1], n + '.bin')); print(round(time.time() - t, 1), 's')
