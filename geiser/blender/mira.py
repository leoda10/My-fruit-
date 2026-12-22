"""Fotos de prueba de un personaje: python mira.py SALIDA.png nombre [lado de la foto] [giros…]"""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings; warnings.filterwarnings("ignore"); import bpy, addon_utils, math, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('cycles', default_set=True)
from taller import *; import caperucita as C
def estudio(sc, n, muestras=24):
    sc.render.engine = 'CYCLES'; sc.cycles.samples = muestras; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = n; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs[0].default_value = (0.55, 0.68, 0.9, 1); bg.inputs[1].default_value = 0.55
    for loc, e, t, c in (((-2.2, -2.6, 3.0), 130, 0.9, (1, 0.9, 0.74)), ((2.4, 1.6, 2.2), 110, 0.7, (1, 0.8, 0.6)), ((2.6, -2.2, 0.8), 18, 1.5, (0.7, 0.85, 1))):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = t; l.color = c; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, 0.5)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=30); s = bpy.context.object; M = bpy.data.materials.new('s'); M.use_nodes = True; next(x for x in M.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.22, 0.32, 0.16, 1); s.data.materials.append(M)
from mathutils import Vector
if __name__ == '__main__':
    out, nom, n = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 420; giros = [float(x) for x in sys.argv[4:]] or [25, -40, 0]; t = time.time(); P = C.ELENCO[nom]().monta(); print('modelo', round(time.time() - t, 1), 's ·', sum(len(q['v']) for q in P.piezas), 'vértices', sum(len(q['t']) for q in P.piezas), 'triángulos', len(P.orden), 'huesos')
    sc = bpy.context.scene; estudio(sc, n); al = max(q['v'][:, 2].max() for q in P.piezas); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70; tiras = []
    vistas = [(g, al * 0.5, al * 1.12) for g in giros[:-1]] + [(giros[-1], al * 0.77, al * 0.55)]
    for i, (g, z, h) in enumerate(vistas):
        P.arm.rotation_euler = (0, 0, math.radians(g)); d = h * 70 / 36; cam.location = (0, -d, z + d * 0.06); cam.rotation_euler = (Vector((0, 0, z)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{out}.{i}.png'; bpy.ops.render.render(write_still=True); tiras.append(sc.render.filepath)
    from PIL import Image; I = [Image.open(x).convert('RGB') for x in tiras]; T = Image.new('RGB', (n * len(I), n)); [T.paste(x, (n * i, 0)) for i, x in enumerate(I)]; T.save(out); [os.remove(x) for x in tiras]; print('total', round(time.time() - t, 1), 's')
