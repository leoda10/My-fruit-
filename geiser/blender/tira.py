"""Tira de cuadros de un gesto, para revisarlo: python tira.py SALIDA.png nombre gesto [cuadros] [lado] [giro]"""
import warnings; warnings.filterwarnings('ignore'); import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mira; from mira import *; import anima; from mathutils import Matrix
def pose(P, W):
    """Lleva la pose resuelta a los huesos de Blender."""
    for h in P.orden: R, p = W[h]; M = Matrix.Identity(4); a = P.huesos[h]['a']; K = np.eye(4); K[:3, :3] = R; K[:3, 3] = p - R @ a; P.arm.pose.bones[h].matrix = Matrix(K.tolist()) @ P.arm.data.bones[h].matrix_local; bpy.context.view_layer.update()
def cuelga(A, W, P):
    """Sin muelles en las fotos: lo que cuelga sigue a su padre."""
    return W
if __name__ == '__main__':
    out, nom, ges = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 8; lado = int(sys.argv[5]) if len(sys.argv) > 5 else 240; giro_ = float(sys.argv[6]) if len(sys.argv) > 6 else 30; P = C.ELENCO[nom]().monta(); B, G = anima.GESTOS[nom](); A = anima.Actor(P, B, getattr(P, 'estilo', None)); A.extra = getattr(P, 'extra', None); sc = bpy.context.scene; estudio(sc, lado, 10); al = max(q['v'][:, 2].max() for q in P.piezas); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70; h = al * 1.32; cam.location = (0, -h * 70 / 36, al * 0.62); cam.rotation_euler = (Vector((0, 0, al * 0.56)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); from PIL import Image; F = []
    for ge in ges.split(','):
        g = G[ge].listo({**anima.RETRASO, **A.estilo.get('retraso', {})}); fila = []
        for i in range(n): W, _ = A.pose(g, g.dur * i / (n if g.bucle else n - 1)); P.arm.rotation_euler = (0, 0, math.radians(giro_)); pose(P, W); sc.render.filepath = out + '.t.png'; bpy.ops.render.render(write_still=True); fila.append(Image.open(out + '.t.png').convert('RGB').copy())
        F.append(fila)
    T = Image.new('RGB', (lado * n, lado * len(F))); [T.paste(x, (lado * i, lado * j)) for j, f in enumerate(F) for i, x in enumerate(f)]; T.save(out); os.remove(out + '.t.png')
