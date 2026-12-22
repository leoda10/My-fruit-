"""Genera los modelos 3D del juego con Blender y los exporta a public/models/*.glb.

Uso (con el módulo bpy de Blender instalado):
    python3 art/blender/build_assets.py

Convenciones:
- Blender usa Z hacia arriba y -Y hacia el frente; el exportador glTF lo convierte
  al sistema del juego (Y arriba, +Z hacia la cámara).
- 1 unidad = 1 metro. La fresa mide ~0.6 m y el cuarto 5 x 4 m.
- Los nombres de los objetos importan: el juego los busca por nombre
  (Bed, Bowl, BowlFood, Tub, TubWater, Ball, Face, FootL, ArmL...).
"""
import base64
import json
import math
import os
import struct

import bpy  # bpy primero: trae bmesh y mathutils
import bmesh
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "..", "public", "models"))


# ---------------------------------------------------------------- utilidades
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


MATS = {}


def mat(name, hex_color, rough=0.85):
    if name in MATS:
        return MATS[name]
    h = hex_color.lstrip("#")
    rgb = [srgb_to_linear(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)]
    m = bpy.data.materials.new(name)
    if m.node_tree is None:
        m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1)
    bsdf.inputs["Roughness"].default_value = rough
    m.diffuse_color = (*rgb, 1)
    MATS[name] = m
    return m


def link(name, bm, material, parent=None, loc=(0, 0, 0), smooth=False, rot=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    o.rotation_euler = rot
    return o


def empty(name, parent=None, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    o.location = loc
    return o


def soften(bm, amount):
    if amount > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=amount, segments=2,
                        profile=0.5, affect="EDGES", clamp_overlap=True)


def box(name, size, loc, material, parent=None, bevel=0.0, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    soften(bm, bevel)
    return link(name, bm, material, parent, loc, smooth=bevel > 0, rot=rot)


def cyl(name, r, h, loc, material, parent=None, r2=None, seg=20, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg,
                          radius1=r, radius2=r if r2 is None else r2, depth=h)
    soften(bm, bevel)
    o = link(name, bm, material, parent, loc, smooth=True, rot=rot)
    return o


def ball(name, r, loc, material, parent=None, scale=(1, 1, 1), seg=16, rings=10, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return link(name, bm, material, parent, loc, smooth=True, rot=rot)


def lathe(name, profile, material, parent=None, seg=24):
    """Gira un perfil (radio, altura) alrededor del eje Z."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r <= 1e-5:
            rings.append([bm.verts.new((0, 0, z))])
            continue
        rings.append([bm.verts.new((r * math.sin(a), -r * math.cos(a), z))
                      for a in (i / seg * math.tau for i in range(seg))])
    for lo, hi in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(lo) == 1:
                bm.faces.new((lo[0], hi[i], hi[j]))
            elif len(hi) == 1:
                bm.faces.new((lo[i], lo[j], hi[0]))
            else:
                bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return link(name, bm, material, parent, smooth=True)


def export(name):
    """Exporta a GLB y lo guarda como glTF de texto (.json con los datos embebidos):
    es el mismo formato, pero en un tipo de archivo que cualquier servidor web acepta."""
    os.makedirs(OUT, exist_ok=True)
    glb = os.path.join(OUT, name + ".glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_yup=True,
                              export_apply=True, export_animations=False)
    with open(glb, "rb") as f:
        data = f.read()
    os.remove(glb)
    json_len = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20 + json_len])
    bin_start = 20 + json_len + 8
    bin_len = struct.unpack_from("<I", data, 20 + json_len)[0]
    blob = base64.b64encode(data[bin_start:bin_start + bin_len]).decode()
    gltf["buffers"][0]["uri"] = "data:application/octet-stream;base64," + blob
    path = os.path.join(OUT, name + ".json")
    with open(path, "w") as f:
        json.dump(gltf, f, separators=(",", ":"))
    print("exportado", path, os.path.getsize(path), "bytes")


# ---------------------------------------------------------------- la fresa
# Perfil (radio, altura) del cuerpo: más ancha arriba, redondeada abajo.
BODY = [(0, 0.0), (0.08, 0.012), (0.15, 0.05), (0.2, 0.12), (0.24, 0.22), (0.255, 0.32),
        (0.24, 0.4), (0.18, 0.47), (0.09, 0.5), (0, 0.505)]
LIFT = 0.07  # altura del cuerpo sobre el suelo (las patitas van debajo)


def radius_at(z):
    for (r0, z0), (r1, z1) in zip(BODY, BODY[1:]):
        if z <= z1:
            t = (z - z0) / ((z1 - z0) or 1)
            return r0 + (r1 - r0) * t
    return 0


def build_strawberry():
    reset()
    red, seed = mat("Body", "#ff3b55", 0.6), mat("Seed", "#ffe27a")
    leaf, foot = mat("Leaf", "#3fbf5a"), mat("Foot", "#c9283f")

    root = empty("Pet")
    squash = empty("Squash", root)  # el juego lo escala para aplastar/estirar
    body = lathe("Body", BODY, red, squash, seg=28)
    body.location.z = LIFT

    # semillas (una sola malla), dejando libre la zona de la cara
    bm = bmesh.new()
    row = 0
    z = 0.05
    while z < 0.47:
        r = radius_at(z)
        n = max(5, round(r * 52))
        for k in range(n):
            a = (k + 0.5 * (row % 2)) / n * math.tau
            front = abs(math.atan2(math.sin(a), math.cos(a))) < 0.95
            if front and 0.1 < z < 0.43:
                continue
            tmp = bmesh.new()
            bmesh.ops.create_uvsphere(tmp, u_segments=6, v_segments=4, radius=1)
            bmesh.ops.scale(tmp, vec=(0.009, 0.006, 0.014), verts=tmp.verts)
            bmesh.ops.rotate(tmp, verts=tmp.verts, cent=(0, 0, 0),
                             matrix=Matrix.Rotation(a, 3, "Z"))
            pos = (r * math.sin(a), -r * math.cos(a), z + LIFT)
            bmesh.ops.translate(tmp, vec=pos, verts=tmp.verts)
            me = bpy.data.meshes.new("tmp")
            tmp.to_mesh(me)
            tmp.free()
            bm.from_mesh(me)
            bpy.data.meshes.remove(me)
        z += 0.055
        row += 1
    link("Seeds", bm, seed, squash, smooth=True)

    # hojas de la corona + tallo
    top = LIFT + 0.49
    crown = empty("Crown", squash, (0, 0, top))
    for i in range(6):
        a = i / 6 * math.tau + 0.3
        piv = empty(f"LeafPivot{i}", crown)
        piv.rotation_euler = (0, 0, a)
        lf = ball(f"Leaf{i}", 1, (0, -0.085, 0), leaf, piv, scale=(0.045, 0.1, 0.012), seg=10, rings=6)
        lf.rotation_euler = (-0.45, 0, 0)
    cyl("Stem", 0.014, 0.08, (0.006, 0, 0.04), leaf, crown, r2=0.01, seg=8, rot=(0, 0.3, 0))
    empty("HatAnchor", crown, (0, 0, 0.02))  # aquí irán los sombreros

    # cara: un parche curvo con UV, el juego le pinta las expresiones
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    W, Z0, Z1, N = 0.17, 0.11, 0.42, 10
    grid = []
    for j in range(N + 1):
        zz = Z0 + (Z1 - Z0) * j / N
        r = radius_at(zz)
        line = []
        for i in range(N + 1):
            x = -W + 2 * W * i / N
            y = -math.sqrt(max(0.0, r * r - x * x)) - 0.0025
            line.append(bm.verts.new((x, y, zz + LIFT)))
        grid.append(line)
    for j in range(N):
        for i in range(N):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop in f.loops:
                co = loop.vert.co
                loop[uv].uv = ((co.x + W) / (2 * W), (co.z - LIFT - Z0) / (Z1 - Z0))
    link("Face", bm, mat("Face", "#ffffff"), squash, smooth=True)

    # patitas y bracitos, con el pivote en la articulación
    for side, sx in (("L", -1), ("R", 1)):
        hip = empty(f"Foot{side}", root, (0.085 * sx, 0, 0.075))
        ball(f"FootMesh{side}", 1, (0, -0.025, -0.045), foot, hip, scale=(0.055, 0.075, 0.035))
        sh = empty(f"Arm{side}", squash, (0.235 * sx, -0.02, LIFT + 0.24))
        ball(f"ArmMesh{side}", 1, (0.035 * sx, 0, -0.03), red, sh, scale=(0.032, 0.03, 0.06), rot=(0, 0.6 * sx, 0))
    export("strawberry")


# ---------------------------------------------------------------- la casa
def build_room():
    reset()
    M = {
        "plank_a": mat("WoodA", "#e3ad72"), "plank_b": mat("WoodB", "#d69a5c"),
        "base": mat("Base", "#9c6a44"), "wall": mat("Wall", "#fff0b3"),
        "wainscot": mat("Wainscot", "#ff9aa8"), "trim": mat("Trim", "#ffffff"),
        "rug": mat("Rug", "#ffb8cc"), "rug2": mat("Rug2", "#ff7fa3"),
        "basket": mat("Basket", "#c98a5a"), "cushion": mat("Cushion", "#8ecdf5"),
        "pillow": mat("Pillow", "#ffffff"),
        "bowl": mat("BowlMat", "#ff6b6b"), "food": mat("Food", "#f7d488"),
        "tub": mat("TubMat", "#ffffff", 0.4), "water": mat("Water", "#7fd3ff", 0.2),
        "gold": mat("Gold", "#ffd23f", 0.4), "shelf": mat("ShelfMat", "#a86b3c"),
        "glass": mat("Glass", "#a8e0ff", 0.2), "curtain": mat("Curtain", "#ff8fab"),
        "door": mat("DoorMat", "#b5754a"), "pot": mat("Pot", "#e07a5f"),
        "plant": mat("PlantMat", "#5cbf60"), "ballr": mat("BallRed", "#ff4d6d"),
        "lamp": mat("LampShade", "#fff7d6"), "pic": mat("Picture", "#bde7ff"),
        "hill": mat("Hill", "#7bd860"), "b1": mat("Book1", "#6c8cff"),
        "b2": mat("Book2", "#ffb347"), "b3": mat("Book3", "#59c9a5"),
    }
    room = empty("Room")

    # suelo de tablones sobre una base, estilo maqueta
    box("FloorBase", (5.2, 4.2, 0.35), (0, 0, -0.19), M["base"], room, bevel=0.04)
    for i in range(10):
        x = -2.25 + i * 0.5
        box(f"Plank{i}", (0.49, 4.0, 0.04), (x, 0, -0.02), M["plank_a" if i % 2 else "plank_b"], room)

    # paredes: fondo (Y+) e izquierda (X-)
    box("WallBack", (5.15, 0.14, 2.5), (-0.03, 2.07, 1.25), M["wall"], room)
    box("WallLeft", (0.14, 4.15, 2.5), (-2.57, 0.03, 1.25), M["wall"], room)
    box("WainBack", (5.0, 0.04, 0.75), (0.07, 1.99, 0.375), M["wainscot"], room)
    box("WainLeft", (0.04, 4.0, 0.75), (-2.49, -0.07, 0.375), M["wainscot"], room)
    box("RailBack", (5.0, 0.07, 0.06), (0.07, 1.98, 0.76), M["trim"], room, bevel=0.01)
    box("RailLeft", (0.07, 4.0, 0.06), (-2.48, -0.07, 0.76), M["trim"], room, bevel=0.01)

    # ventana con cortinas y una colina afuera
    win = empty("Window", room, (-0.4, 1.99, 1.45))
    box("Sky", (1.1, 0.01, 0.85), (0, 0.0, 0), M["glass"], win)  # paisaje pintado (Glass)
    for nm, sz, loc in (("FrameT", (1.24, 0.08, 0.07), (0, -0.02, 0.46)),
                        ("FrameB", (1.3, 0.14, 0.07), (0, -0.05, -0.46)),
                        ("FrameL", (0.07, 0.08, 0.92), (-0.585, -0.02, 0)),
                        ("FrameR", (0.07, 0.08, 0.92), (0.585, -0.02, 0)),
                        ("FrameM", (0.04, 0.06, 0.86), (0, -0.02, 0))):
        box(nm, sz, loc, M["trim"], win, bevel=0.012)
    for sx in (-1, 1):
        box(f"Curtain{sx}", (0.26, 0.06, 1.05), (0.74 * sx, -0.07, -0.02), M["curtain"], win, bevel=0.03)
    box("CurtainRod", (1.9, 0.04, 0.04), (0, -0.07, 0.56), M["gold"], win, bevel=0.01)

    # puerta en la pared izquierda
    door = empty("Door", room, (-2.49, 0.45, 0))
    box("DoorPanel", (0.06, 0.95, 1.75), (0.02, 0, 0.875), M["door"], door, bevel=0.03)
    box("DoorFrame", (0.05, 1.08, 0.08), (0.03, 0, 1.78), M["trim"], door, bevel=0.01)
    ball("DoorKnob", 0.045, (0.08, -0.33, 0.85), M["gold"], door)

    # cuadro sobre la cama
    pic = empty("PictureFrame", room, (-1.75, 1.98, 1.5))
    box("PicFrame", (0.6, 0.04, 0.48), (0, 0, 0), M["trim"], pic, bevel=0.015)
    box("PicArt", (0.5, 0.02, 0.38), (0, -0.02, 0), M["pic"], pic)  # cuadro pintado (Picture)

    # alfombra
    cyl("Rug", 1.15, 0.02, (0.25, 0.05, 0.01), M["rug2"], room, seg=40)
    cyl("RugInner", 0.95, 0.025, (0.25, 0.05, 0.012), M["rug"], room, seg=40)

    # camita: canasta con cojín y almohada  (interactivo: Bed)
    bed = empty("Bed", room, (-1.75, 1.3, 0))
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24, radius1=0.5, radius2=0.55, depth=0.24)
    link("BedBasket", bm, M["basket"], bed, (0, 0, 0.12), smooth=True)
    cyl("BedCushion", 0.47, 0.08, (0, 0, 0.27), M["cushion"], bed, seg=24, bevel=0.03)
    box("BedPillow", (0.38, 0.2, 0.1), (0, 0.22, 0.35), M["pillow"], bed, bevel=0.04)

    # plato de comida  (interactivo: Bowl, BowlFood)
    bowl = empty("Bowl", room, (1.15, 1.25, 0))
    cyl("BowlDish", 0.2, 0.1, (0, 0, 0.05), M["bowl"], bowl, r2=0.25, seg=20, bevel=0.015)
    ball("BowlFood", 0.17, (0, 0, 0.1), M["food"], bowl, scale=(1, 1, 0.35), seg=14, rings=8)

    # bañera  (interactivo: Tub, TubWater)
    tub = empty("Tub", room, (-1.75, -1.0, 0))
    L, Wd, H, T = 1.05, 0.7, 0.42, 0.07
    box("TubBottom", (L, Wd, T), (0, 0, 0.1), M["tub"], tub, bevel=0.02)
    box("TubSideF", (L, T, H), (0, -Wd / 2 + T / 2, 0.1 + H / 2), M["tub"], tub, bevel=0.03)
    box("TubSideB", (L, T, H), (0, Wd / 2 - T / 2, 0.1 + H / 2), M["tub"], tub, bevel=0.03)
    box("TubSideL", (T, Wd, H), (-L / 2 + T / 2, 0, 0.1 + H / 2), M["tub"], tub, bevel=0.03)
    box("TubSideR", (T, Wd, H), (L / 2 - T / 2, 0, 0.1 + H / 2), M["tub"], tub, bevel=0.03)
    box("TubWater", (L - 2 * T, Wd - 2 * T, 0.02), (0, 0, 0.36), M["water"], tub)
    for fx in (-1, 1):
        for fy in (-1, 1):
            ball(f"TubFoot{fx}{fy}", 0.05, (fx * (L / 2 - 0.08), fy * (Wd / 2 - 0.08), 0.05), M["gold"], tub)
    cyl("TubTap", 0.03, 0.25, (-L / 2 + 0.03, 0, 0.6), M["gold"], tub, seg=10)

    # repisa con libros y juguetes
    shelf = empty("Shelf", room, (1.2, 1.82, 0))
    box("ShelfBody", (1.2, 0.32, 0.9), (0, 0, 0.45), M["shelf"], shelf, bevel=0.03)
    box("ShelfTop", (1.28, 0.36, 0.05), (0, 0, 0.92), M["shelf"], shelf, bevel=0.015)
    for i, (w, h, m) in enumerate(((0.08, 0.28, "b1"), (0.07, 0.24, "b2"), (0.09, 0.3, "b3"), (0.07, 0.26, "b1"))):
        box(f"Book{i}", (w, 0.22, h), (-0.45 + i * 0.1, 0, 0.945 + h / 2), M[m], shelf, bevel=0.01)
    box("Clock", (0.22, 0.1, 0.22), (0.35, 0, 1.06), M["curtain"], shelf, bevel=0.05)
    cyl("ClockFace", 0.08, 0.02, (0.35, -0.055, 1.06), M["trim"], shelf, seg=16, rot=(math.pi / 2, 0, 0))

    # maceta
    plant = empty("Plant", room, (2.15, 1.55, 0))
    cyl("PlantPot", 0.2, 0.36, (0, 0, 0.18), M["pot"], plant, r2=0.24, seg=16, bevel=0.02)
    for i, (x, y, z, s) in enumerate(((0, 0, 0.6, 0.22), (0.12, 0.05, 0.78, 0.16), (-0.1, -0.04, 0.82, 0.15), (0.02, -0.06, 0.95, 0.12))):
        ball(f"PlantLeaf{i}", s, (x, y, z), M["plant"], plant, seg=10, rings=7)

    # lámpara de pie
    lamp = empty("Lamp", room, (2.2, -0.15, 0))
    cyl("LampBase", 0.16, 0.04, (0, 0, 0.02), M["gold"], lamp, seg=16)
    cyl("LampPole", 0.02, 1.2, (0, 0, 0.62), M["gold"], lamp, seg=8)
    cyl("LampShadeMesh", 0.16, 0.28, (0, 0, 1.3), M["lamp"], lamp, r2=0.24, seg=16)

    # bloques de juguete
    for i, (x, y, z, m) in enumerate(((1.55, -1.35, 0.1, "b1"), (1.78, -1.3, 0.1, "b2"), (1.66, -1.33, 0.3, "b3"))):
        box(f"Block{i}", (0.2, 0.2, 0.2), (x, y, z), M[m], room, bevel=0.02, rot=(0, 0, 0.2 * i))

    # pelota  (interactiva: Ball, el juego la mueve)
    ball("Ball", 0.13, (0.75, -0.65, 0.13), M["ballr"], room, seg=18, rings=12)
    export("room")


# ---------------------------------------------------------------- la mano mágica
def build_hand():
    """Guante blanco de caricatura que flota para cargar a la fruta.
    Origen en la palma; los dedos apuntan al frente (-Y) y se cierran hacia abajo
    girando sus pivotes (Finger0..2, FingerTip0..2, Thumb, ThumbTip)."""
    reset()
    glove, stitch = mat("Glove", "#ffffff", 0.6), mat("Stitch", "#4a4458")
    inside = mat("GloveInside", "#d9d6e8")
    root = empty("MagicHand")
    ball("Palm", 1, (0, 0, 0), glove, root, scale=(0.105, 0.1, 0.055), seg=20, rings=12)
    for i, x in enumerate((-0.034, 0.0, 0.034)):  # las tres costuras del dorso
        box(f"Stitch{i}", (0.009, 0.07, 0.008), (x, 0.005, 0.053), stitch, root, bevel=0.003)
    tilt = math.radians(-50)
    cyl("Wrist", 0.062, 0.07, (0, 0.075, 0.03), glove, root, seg=18, rot=(tilt, 0, 0))
    cyl("Cuff", 0.082, 0.06, (0, 0.115, 0.065), glove, root, r2=0.088, seg=20, rot=(tilt, 0, 0), bevel=0.02)
    cyl("CuffHole", 0.066, 0.01, (0, 0.139, 0.086), inside, root, seg=20, rot=(tilt, 0, 0))
    for i, x in enumerate((-0.058, 0.0, 0.058)):
        k = empty(f"Finger{i}", root, (x, -0.08, 0))
        ball(f"FingerA{i}", 1, (0, -0.042, 0), glove, k, scale=(0.034, 0.055, 0.034), seg=12, rings=8)
        tip = empty(f"FingerTip{i}", k, (0, -0.085, 0))
        ball(f"FingerB{i}", 1, (0, -0.03, 0), glove, tip, scale=(0.032, 0.044, 0.032), seg=12, rings=8)
    th = empty("Thumb", root, (0.0, 0.075, -0.015))
    ball("ThumbA", 1, (0, 0.04, 0), glove, th, scale=(0.036, 0.05, 0.034), seg=12, rings=8)
    tt = empty("ThumbTip", th, (0, 0.08, 0))
    ball("ThumbB", 1, (0, 0.028, 0), glove, tt, scale=(0.032, 0.038, 0.03), seg=12, rings=8)
    export("hand")


# ---------------------------------------------------------------- comidas
def build_foods():
    """Repertorio de comidas. Cada una es un objeto raíz Food_<id> en el origen,
    apoyado en Z=0 y de unos 15 cm."""
    reset()
    M = {k: mat(k, c) for k, c in {
        "Dough": "#d9a066", "Choco": "#5b3a29", "Wrapper": "#ff9ec4", "Frosting": "#fff0f6",
        "Cherry": "#e8243c", "CandyBlue": "#6fd0ff", "CandyEnd": "#ffd23f", "Bread": "#e3ad62",
        "Crust": "#c98a3e", "Cone": "#e8b06a", "Mint": "#a8f0c4", "Leaf": "#3fbf5a",
        "Plate": "#f3e7c9", "Sponge": "#ffc7dc", "Candle": "#7ec8ff"}.items()}

    cookie = empty("Food_galleta")
    cyl("CookieBody", 0.08, 0.028, (0, 0, 0.014), M["Dough"], cookie, seg=20, bevel=0.01)
    for i, (x, y) in enumerate(((0.03, 0.02), (-0.035, 0.01), (0.0, -0.04), (-0.01, 0.045), (0.045, -0.025))):
        ball(f"Chip{i}", 0.012, (x, y, 0.03), M["Choco"], cookie, scale=(1, 1, 0.6), seg=8, rings=5)

    cup = empty("Food_pastelito")
    cyl("CupBase", 0.05, 0.065, (0, 0, 0.0325), M["Wrapper"], cup, r2=0.068, seg=14)
    for i, (z, r) in enumerate(((0.085, 0.07), (0.12, 0.052), (0.148, 0.032))):
        ball(f"Swirl{i}", r, (0, 0, z), M["Frosting"], cup, scale=(1, 1, 0.6), seg=14, rings=8)
    ball("CupCherry", 0.02, (0, 0, 0.18), M["Cherry"], cup, seg=10, rings=7)

    candy = empty("Food_caramelo")
    ball("CandyBall", 0.045, (0, 0, 0.045), M["CandyBlue"], candy, seg=14, rings=10)
    for sx in (-1, 1):
        cyl(f"CandyEnd{sx}", 0.0, 0.05, (0.065 * sx, 0, 0.045), M["CandyEnd"], candy, r2=0.035, seg=10,
            rot=(0, math.pi / 2 * sx, 0))

    bread = empty("Food_pan")
    box("BreadBody", (0.15, 0.09, 0.07), (0, 0, 0.035), M["Bread"], bread, bevel=0.03)
    for i in range(3):
        box(f"Slash{i}", (0.012, 0.07, 0.01), (-0.04 + i * 0.04, 0, 0.07), M["Crust"], bread, bevel=0.004, rot=(0, 0, 0.5))

    ice = empty("Food_helado")
    cyl("IceCone", 0.0, 0.11, (0, 0, 0.055), M["Cone"], ice, r2=0.042, seg=12)
    ball("Scoop", 0.05, (0, 0, 0.13), M["Mint"], ice, seg=14, rings=10)
    ball("Drip", 0.012, (0.03, -0.03, 0.105), M["Mint"], ice, scale=(1, 1, 1.6), seg=8, rings=6)

    # pastel de cumpleaños (versión miniatura para la bandeja)
    mini = empty("Food_cumple")
    cyl("MiniPlate", 0.085, 0.01, (0, 0, 0.005), M["Plate"], mini, seg=20)
    cyl("MiniTier1", 0.07, 0.05, (0, 0, 0.035), M["Sponge"], mini, seg=20, bevel=0.006)
    cyl("MiniCream1", 0.072, 0.012, (0, 0, 0.062), M["Frosting"], mini, seg=20, bevel=0.005)
    cyl("MiniTier2", 0.046, 0.04, (0, 0, 0.085), M["Sponge"], mini, seg=18, bevel=0.005)
    cyl("MiniCream2", 0.048, 0.01, (0, 0, 0.106), M["Frosting"], mini, seg=18, bevel=0.004)
    for i in range(5):
        a = i / 5 * math.tau
        ball(f"MiniBerry{i}", 0.011, (math.cos(a) * 0.058, math.sin(a) * 0.058, 0.074), M["Cherry"], mini, seg=8, rings=6)
    cyl("MiniCandle", 0.006, 0.04, (0, 0, 0.13), M["Candle"], mini, seg=8)
    ball("MiniFlame", 0.009, (0, 0, 0.158), M["CandyEnd"], mini, scale=(1, 1, 1.6), seg=8, rings=6)
    export("foods")


def build_party():
    """Cinemática de cumpleaños: pastel grande (con decoraciones que se van
    poniendo una a una), globo y gorrito de fiesta."""
    reset()
    M = {k: mat(k, c) for k, c in {
        "Plate": "#f6ecd2", "PlateRim": "#e7b94a", "Sponge": "#ffc7dc", "Cream": "#fff6fa",
        "Drip": "#ff8fb8", "Berry": "#e8243c", "BerryLeaf": "#3fbf5a", "Candle": "#7ec8ff",
        "CandleStripe": "#ffffff", "Wick": "#3a2a2a", "SprA": "#ffd23f", "SprB": "#6fd0ff",
        "SprC": "#a8f0c4", "SprD": "#c59bff", "BalloonSkin": "#ff5fa2", "String": "#fff6fa",
        "HatA": "#ff5fa2", "HatB": "#ffd23f", "Pompom": "#ffffff"}.items()}

    cake = empty("Cake")
    cyl("Plate", 0.27, 0.02, (0, 0, 0.01), M["Plate"], cake, seg=32, bevel=0.008)
    cyl("PlateRim", 0.275, 0.008, (0, 0, 0.004), M["PlateRim"], cake, seg=32)
    cyl("Tier1", 0.21, 0.14, (0, 0, 0.09), M["Sponge"], cake, seg=32, bevel=0.02)
    cyl("Cream1", 0.215, 0.03, (0, 0, 0.165), M["Cream"], cake, seg=32, bevel=0.012)
    for i in range(14):  # gotas de glaseado
        a = i / 14 * math.tau
        ball(f"Drip1_{i}", 0.026, (math.cos(a) * 0.205, math.sin(a) * 0.205, 0.14 - (i % 3) * 0.012),
             M["Drip"], cake, scale=(1, 1, 1.6), seg=10, rings=7)
    cyl("Tier2", 0.14, 0.1, (0, 0, 0.23), M["Sponge"], cake, seg=28, bevel=0.016)
    cyl("Cream2", 0.145, 0.025, (0, 0, 0.285), M["Cream"], cake, seg=28, bevel=0.01)
    for i in range(10):
        a = i / 10 * math.tau + 0.2
        ball(f"Drip2_{i}", 0.02, (math.cos(a) * 0.137, math.sin(a) * 0.137, 0.265 - (i % 2) * 0.012),
             M["Drip"], cake, scale=(1, 1, 1.6), seg=10, rings=7)
    # vela con rayitas
    cyl("Candle", 0.016, 0.11, (0, 0, 0.35), M["Candle"], cake, seg=12)
    for i in range(3):
        cyl(f"CandleStripe{i}", 0.0168, 0.012, (0, 0, 0.315 + i * 0.03), M["CandleStripe"], cake, seg=12)
    cyl("Wick", 0.003, 0.018, (0, 0, 0.414), M["Wick"], cake, seg=6)
    empty("CandleTop", cake, (0, 0, 0.435))

    # decoraciones (aparecen una a una en la cinemática)
    n = 0
    for i in range(6):  # fresitas en el piso de abajo
        a = i / 6 * math.tau
        d = empty(f"Deco{n}", cake, (math.cos(a) * 0.178, math.sin(a) * 0.178, 0.19)); n += 1
        ball("Berry", 0.032, (0, 0, 0.028), M["Berry"], d, scale=(1, 1, 1.15), seg=12, rings=8)
        cyl("BerryLeaf", 0.026, 0.012, (0, 0, 0.062), M["BerryLeaf"], d, r2=0.006, seg=6)
    for i in range(6):  # copitos de crema en el piso de arriba
        a = i / 6 * math.tau + math.pi / 6
        d = empty(f"Deco{n}", cake, (math.cos(a) * 0.108, math.sin(a) * 0.108, 0.3)); n += 1
        ball("Swirl", 0.026, (0, 0, 0.014), M["Cream"], d, scale=(1, 1, 0.7), seg=12, rings=8)
        ball("SwirlTop", 0.016, (0, 0, 0.036), M["Cream"], d, scale=(1, 1, 0.8), seg=10, rings=6)
    d = empty(f"Deco{n}", cake, (0, 0, 0.3))  # chispitas de colores
    import random
    random.seed(7)
    cols = [M["SprA"], M["SprB"], M["SprC"], M["SprD"]]
    for i in range(22):
        a = random.random() * math.tau
        r = 0.03 + random.random() * 0.08
        box(f"Sprinkle{i}", (0.022, 0.007, 0.007), (math.cos(a) * r, math.sin(a) * r, 0.002), cols[i % 4], d,
            rot=(0, 0, random.random() * math.pi))

    # globo: el origen está en el nudo
    bal = empty("Balloon")
    ball("BalloonBody", 0.12, (0, 0, 0.15), M["BalloonSkin"], bal, scale=(1, 1, 1.18), seg=20, rings=14)
    cyl("BalloonKnot", 0.014, 0.025, (0, 0, 0.012), M["BalloonSkin"], bal, r2=0.004, seg=8)
    cyl("String", 0.003, 0.5, (0, 0, -0.25), M["String"], bal, seg=5)

    # gorrito de fiesta: el origen está en la base
    hat = empty("PartyHat")
    bands = 5
    for i in range(bands):
        z0, z1 = i / bands * 0.19, (i + 1) / bands * 0.19
        r0, r1 = 0.08 * (1 - i / bands), 0.08 * (1 - (i + 1) / bands)
        cyl(f"HatBand{i}", r0, z1 - z0, (0, 0, (z0 + z1) / 2), M["HatA" if i % 2 == 0 else "HatB"], hat,
            r2=max(r1, 0.0005), seg=18)
    cyl("HatTrim", 0.086, 0.018, (0, 0, 0.006), M["Pompom"], hat, seg=18, bevel=0.007)
    ball("Pompom", 0.028, (0, 0, 0.2), M["Pompom"], hat, seg=10, rings=8)
    export("party")


def rib(name, R, r, z, material, parent, gap=0.0, seg=22, tilt=0.0):
    """Costilla: un aro (radio R, grosor r) a la altura z, abierto por delante."""
    bm = bmesh.new()
    rings = []
    for i in range(seg + 1):
        a = gap + (math.tau - 2 * gap) * i / seg
        ring = []
        for k in range(7):
            b = k / 7 * math.tau
            q = R + r * math.cos(b)
            ring.append(bm.verts.new((q * math.sin(a), -q * math.cos(a), r * math.sin(b) - tilt * math.cos(a))))
        rings.append(ring)
    for lo, hi in zip(rings, rings[1:]):
        for k in range(7):
            bm.faces.new((lo[k], hi[k], hi[(k + 1) % 7], lo[(k + 1) % 7]))
    bm.faces.new(rings[0])
    bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return link(name, bm, material, parent, (0, 0, z), smooth=True)


def build_frutiderrumbe():
    """Minijuego: el esqueleto de la fresa (mismas medidas y nombres que la fresa),
    el marco del tablero (1 unidad = 1 cajita, tablero de 8 x 14) y el huerto."""
    reset()
    bone, dark = mat("Bone", "#fff4dc"), mat("Hollow", "#2b1524")
    shade, wilt = mat("BoneShade", "#e2cfae"), mat("Wilt", "#8c7a3f")
    glow = mat("Glow", "#ff5d7f")

    skel = empty("Skel")
    sq = empty("SkelSquash", skel)
    # calavera: la mitad de arriba de la fresa
    skull = [(0, 0.215), (0.12, 0.215), (0.2, 0.228), (0.238, 0.26), (0.255, 0.32), (0.24, 0.4), (0.18, 0.47), (0.09, 0.5), (0, 0.505)]
    lathe("Skull", skull, bone, sq, seg=28).location.z = LIFT
    for sx in (-1, 1):
        ball(f"Socket{sx}", 1, (0.082 * sx, -0.222, LIFT + 0.335), dark, sq, scale=(0.052, 0.028, 0.06), rot=(0, 0.18 * sx, 0.33 * sx))
        ball(f"Pupil{sx}", 0.013, (0.08 * sx, -0.25, LIFT + 0.335), glow, sq, seg=8, rings=6)
        ball(f"Nose{sx}", 1, (0.011 * sx, -0.252, LIFT + 0.27), dark, sq, scale=(0.009, 0.008, 0.017), seg=8, rings=6, rot=(0, -0.4 * sx, 0))
    for i in range(6):  # dientes de arriba
        a = (i - 2.5) * 0.17
        box(f"Tooth{i}", (0.034, 0.016, 0.034), (0.212 * math.sin(a), -0.212 * math.cos(a), LIFT + 0.212), bone, sq, bevel=0.006, rot=(0, 0, a))
    # huequitos donde iban las semillas
    for i, (a, z) in enumerate(((1.25, 0.3), (-1.25, 0.3), (1.0, 0.41), (-1.0, 0.41), (0.32, 0.445), (-0.32, 0.445), (1.7, 0.37), (-1.7, 0.37),
                                (2.3, 0.3), (-2.3, 0.3), (3.0, 0.38))):
        r = radius_at(z)
        ball(f"Pit{i}", 1, (r * math.sin(a), -r * math.cos(a), LIFT + z), shade, sq, scale=(0.012, 0.006, 0.018), seg=8, rings=5, rot=(0, 0, a))
    # mandíbula (aparte: castañetea)
    jaw = empty("Jaw", sq, (0, 0.05, LIFT + 0.2))
    bm_jaw = rib("JawBone", 0.175, 0.02, -0.035, bone, jaw, gap=0.0)
    bm_jaw.scale = (1, 1, 1.25)
    bm_jaw.location.y = -0.05
    for i in range(5):
        a = (i - 2) * 0.19
        box(f"ToothB{i}", (0.03, 0.014, 0.028), (0.18 * math.sin(a), -0.05 - 0.18 * math.cos(a), -0.008), bone, jaw, bevel=0.005, rot=(0, 0, a))
    # columna y costillas, que se angostan como una fresa
    for i in range(5):
        ball(f"Vert{i}", 1, (0, 0.03, LIFT + 0.17 - i * 0.036), bone, sq, scale=(0.03, 0.03, 0.017), seg=10, rings=6)
    for i, (R_, z) in enumerate(((0.165, 0.118), (0.135, 0.076), (0.095, 0.038))):
        rib(f"Rib{i}", R_, 0.0125, LIFT + z, bone, sq, gap=0.2, tilt=0.012)
    ball("Hip", 1, (0, 0, LIFT + 0.008), bone, sq, scale=(0.075, 0.055, 0.022), seg=14, rings=8)
    # corona marchita
    crown = empty("SkelCrown", sq, (0, 0, LIFT + 0.49))
    for i in range(6):
        piv = empty(f"WiltPivot{i}", crown)
        piv.rotation_euler = (0, 0, i / 6 * math.tau + 0.3)
        lf = ball(f"Wilt{i}", 1, (0, -0.09, -0.014), wilt, piv, scale=(0.036, 0.1, 0.012), seg=10, rings=6)
        lf.rotation_euler = (0.32 + 0.1 * (i % 3), 0, 0.15 * (i % 2))
    cyl("WiltStem", 0.013, 0.07, (0.02, 0, 0.03), wilt, crown, r2=0.008, seg=8, rot=(0, 0.75, 0))
    # huesitos de brazos y piernas
    for side, sx in (("L", -1), ("R", 1)):
        sh = empty(f"SkelArm{side}", sq, (0.2 * sx, -0.02, LIFT + 0.17))
        cyl(f"ArmBone{side}", 0.012, 0.1, (0.04 * sx, 0, -0.035), bone, sh, seg=8, rot=(0, -0.85 * sx, 0))
        for k, (dx, dz) in enumerate(((0.0, 0.008), (0.012, -0.008))):
            ball(f"ArmTop{side}{k}", 0.017, (dx * sx, 0, dz), bone, sh, seg=8, rings=6)
        for k in range(3):
            ball(f"Hand{side}{k}", 1, ((0.083 + 0.012 * k) * sx, 0.018 * (k - 1), -0.07 - 0.004 * k), bone, sh, scale=(0.02, 0.011, 0.012), seg=8, rings=6)
        hip = empty(f"SkelFoot{side}", skel, (0.055 * sx, 0, 0.085))
        cyl(f"LegBone{side}", 0.012, 0.06, (0, 0, -0.03), bone, hip, seg=8)
        ball(f"Knee{side}", 0.018, (0, 0, 0), bone, hip, seg=8, rings=6)
        for k in range(3):
            ball(f"Toe{side}{k}", 1, (0.017 * (k - 1), -0.03, -0.068), bone, hip, scale=(0.012, 0.036, 0.015), seg=8, rings=6)

    # ---------------- tablero: piezas sueltas para que se puedan derrumbar
    w1, w2, w3 = mat("FrameWood", "#c98a4b"), mat("BackWood", "#6b4436"), mat("BackWood2", "#5f3b30")
    brass, leaf = mat("Brass", "#f0b93a"), mat("VineLeaf", "#4fbf5a")
    fr = empty("Frame")
    for side, sx in (("L", -1), ("R", 1)):
        for k in range(3):  # cada poste son 3 tramos
            box(f"Post{side}{k}", (0.6, 1.35, 4.85), (4.32 * sx, 0, 2.35 + k * 4.85), w1, fr, bevel=0.07)
            box(f"Band{side}{k}", (0.68, 1.43, 0.32), (4.32 * sx, 0, 0.35 + k * 4.85), brass, fr, bevel=0.05)
        ball(f"Cap{side}", 0.42, (4.32 * sx, 0, 14.75), brass, fr, seg=14, rings=10)
    for k in range(2):
        box(f"Base{k}", (4.66, 1.5, 0.55), (-2.33 + 4.66 * k, 0, -0.3), w1, fr, bevel=0.07)
    for i in range(8):
        for k in range(3):
            box(f"Back{i}_{k}", (0.985, 0.14, 4.72), (-3.5 + i, 0.64, 2.36 + k * 4.733), w2 if (i + k) % 2 else w3, fr, bevel=0.03)
    # enredadera en los postes
    for i in range(9):
        sx = -1 if i % 2 else 1
        z = 1.6 + i * 1.45
        ball(f"Vine{i}", 1, (4.32 * sx + 0.16 * math.sin(i * 2.1), -0.74, z), leaf, fr, scale=(0.24, 0.07, 0.15), seg=8, rings=6, rot=(0, 0.7 * sx * math.cos(i), 0))

    # ---------------- huerto
    trunk, green, green2 = mat("Trunk", "#8a5a38"), mat("Tree", "#5cbf4e"), mat("Tree2", "#79d160")
    red, fence = mat("Apple", "#ff5b5b"), mat("FenceMat", "#fff1d6")
    tree = empty("Tree")
    cyl("TrunkMesh", 0.55, 4, (0, 0, 2), trunk, tree, r2=0.38, seg=10)
    for i, (x, y, z, r) in enumerate(((0, 0, 5.6, 2.2), (-1.5, 0.3, 4.7, 1.5), (1.5, 0.2, 4.8, 1.55), (0.3, -0.5, 6.9, 1.35))):
        ball(f"Foliage{i}", r, (x, y, z), green if i % 2 else green2, tree, scale=(1, 0.9, 0.88), seg=14, rings=10)
    for i, (x, y, z) in enumerate(((-0.9, -1.9, 5.3), (0.8, -1.95, 6.1), (1.9, -1.2, 4.6), (-1.9, -1.0, 4.5), (0.1, -2.0, 4.7))):
        ball(f"Apple{i}", 0.27, (x, y, z), red, tree, seg=10, rings=7)
    fen = empty("Fence")
    for i in range(4):
        box(f"Picket{i}", (0.5, 0.16, 2.2), (-2.1 + i * 1.4, 0, 1.1), fence, fen, bevel=0.08)
    for z in (0.7, 1.6):
        box(f"Rail{z}", (5.6, 0.12, 0.28), (0, 0.12, z), fence, fen, bevel=0.04)
    stool = empty("Stool")  # cajón donde se para la fruta
    for i in range(3):
        box(f"Slat{i}", (3.1, 0.12, 0.36), (0, -1.3, 0.25 + i * 0.44), w1, stool, bevel=0.04)
    box("StoolIn", (2.9, 2.5, 1.2), (0, 0, 0.64), w2, stool)
    box("StoolTop", (3.3, 2.8, 0.18), (0, 0, 1.36), w1, stool, bevel=0.05)
    export("frutiderrumbe")


if __name__ == "__main__":
    build_strawberry()
    build_room()
    build_hand()
    build_foods()
    build_party()
    build_frutiderrumbe()
