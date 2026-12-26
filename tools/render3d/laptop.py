"""The open laptop in lesson 3, modelled and rendered in Blender (Cycles).

    python -m pip install bpy pillow
    python tools/render3d/laptop.py OUT stage:3 1500 64      the laptop with the first three parts in (0 to 7, in the order of FIX)
    python tools/render3d/laptop.py OUT cut:fan 1500 64      one part by itself, seen from the same place
    python tools/render3d/laptop.py OUT spin:fan 480 24      one part turning round: 30 pictures at each of 3 heights
    python tools/render3d/laptop.py OUT all                  everything. Pictures already there are kept

tools/render3d/pack.py turns the pictures into what the app loads. All shapes and pictures here are our own.
"""
from __future__ import annotations

import math
import random
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

INK, SUN, TOM, MINT, LIL, VIO = "#23163a", "#ffcf3f", "#ff6a4d", "#8fe0c4", "#c9b6ff", "#6b45c6"
PARTS = ["screen", "chip", "memory", "storage", "fan", "battery", "keyboard"]          # in the order the lesson puts them back
TURNS, TILTS = 30, {"screen": (4, 24, 56), "keyboard": (16, 42, 72)}
MADE: dict[str, list] = {k: [] for k in PARTS + ["body", "socket"]}
into = "body"
rad = math.radians


# ---- small helpers
def rgb(h, a=1.0):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


_mats: dict = {}


def mat(color, rough=0.45, metal=0.0, coat=0.0, glow=0.0, image=None):
    key = (color, rough, metal, coat, glow, image)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(str(key)[:60])
    m.use_nodes = True
    n = m.node_tree.nodes["Principled BSDF"]
    n.inputs["Base Color"].default_value = rgb(color)
    n.inputs["Roughness"].default_value = rough
    n.inputs["Metallic"].default_value = metal
    n.inputs["Coat Weight"].default_value = coat
    if image:
        t = m.node_tree.nodes.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(image)
        m.node_tree.links.new(t.outputs["Color"], n.inputs["Base Color"])
        m.node_tree.links.new(t.outputs["Color"], n.inputs["Emission Color"])
        n.inputs["Emission Strength"].default_value = glow
    elif glow:
        n.inputs["Emission Color"].default_value = rgb(color)
        n.inputs["Emission Strength"].default_value = glow
    _mats[key] = m
    return m


def keep(o, m=None, smooth=True):
    if m:
        o.data.materials.clear()
        o.data.materials.append(m)
    if smooth and o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True
    MADE[into].append(o)
    return o


def box(x, y, z, w, d, h, m, r=0.12, seg=4, rot=0.0):
    """A box with rounded edges. x, y is its middle and z its underside."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=(0, 0, rot))
    o = bpy.context.object
    o.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if r:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = min(r, w / 2.01, d / 2.01, h / 2.01), seg, "NONE"
        b.harden_normals = False
    return keep(o, m)


def slab(x, y, z, w, d, h, m, corner=1.0, edge=0.1):
    """A plate with big round corners seen from above, and small rounded edges."""
    pts = []
    for cx, cy, a0 in ((w / 2 - corner, d / 2 - corner, 0), (-w / 2 + corner, d / 2 - corner, 90), (-w / 2 + corner, -d / 2 + corner, 180), (w / 2 - corner, -d / 2 + corner, 270)):
        pts += [(cx + corner * math.cos(rad(a0 + i * 9)), cy + corner * math.sin(rad(a0 + i * 9))) for i in range(11)]
    return poly(x, y, z, pts, h, m, edge)


def poly(x, y, z, pts, h, m, edge=0.05):
    n = len(pts)
    me = bpy.data.meshes.new("p")
    me.from_pydata([(a, b, 0) for a, b in pts] + [(a, b, h) for a, b in pts], [],
                   [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)])
    o = bpy.data.objects.new("p", me)
    o.location = (x, y, z)
    bpy.context.collection.objects.link(o)
    if edge:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = edge, 3, "ANGLE", rad(40)
    return keep(o, m, smooth=False)


def cyl(x, y, z, r, h, m, edge=0.05, sides=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=h, location=(x, y, z + h / 2))
    o = bpy.context.object
    if edge:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = edge, 3, "ANGLE", rad(40)
    return keep(o, m)


def cut(o, tool):
    """Takes the shape of one thing out of another."""
    b = o.modifiers.new("cut", "BOOLEAN")
    b.object, b.operation, b.solver = tool, "DIFFERENCE", "EXACT"
    bpy.context.view_layer.objects.active = o
    o.modifiers.move(len(o.modifiers) - 1, 0)
    bpy.ops.object.modifier_apply(modifier="cut")
    MADE[into].remove(tool)
    bpy.data.objects.remove(tool)


def text(s, x, y, z, size, m, font=None, h=0.01):
    bpy.ops.object.text_add(location=(x, y, z))
    o = bpy.context.object
    o.data.body, o.data.size, o.data.extrude, o.data.align_x, o.data.align_y = s, size, h, "CENTER", "CENTER"
    if font:
        o.data.font = font
    o.data.materials.append(m)
    MADE[into].append(o)
    return o


def screw(x, y, z, r=0.28):
    cyl(x, y, z, r, 0.12, mat("#c9c5d6", 0.3, 1.0), 0.04, 32)
    for a in (0, 90):
        box(x, y, z + 0.1, r * 1.2, 0.07, 0.03, mat("#3a3450", 0.6), 0, rot=rad(a + 20))


# ---- the parts
def body():
    shell = mat("#cfc3ee", 0.38, 0.25, 0.3)
    o = slab(0, 0, 0, 33, 23, 1.75, shell, 1.5, 0.16)
    cut(o, slab(0, 0, 0.35, 31.6, 21.6, 3, shell, 1.0, 0))
    board = mat("#3b2c63", 0.5, 0, 0.25)
    slab(0, 0, 0.35, 31.5, 21.5, 0.1, mat("#a795d8", 0.55), 0.95, 0)
    slab(0, 4.35, 0.45, 30.6, 11.6, 0.14, board, 0.6, 0.03)            # the main board
    trace, random_ = mat("#6a55a8", 0.45, 0.2), random.Random(4)
    for i in range(46):                                                # copper lines on it
        x, y = random_.uniform(-14.6, 14.6), random_.uniform(-0.9, 9.7)
        w = random_.uniform(1, 4.5)
        flat = random_.random() < .55
        if abs(x) + (w / 2 if flat else 0) > 15 or y + (0 if flat else w / 2) > 9.9 or y - (0 if flat else w / 2) < -1.2:
            continue
        box(x, y, 0.585, w if flat else 0.09, 0.09 if flat else w, 0.012, trace, 0)
    for i in range(34):                                                # little bits along the edges
        x, y = random_.uniform(-14.6, 14.6), random_.choice((random_.uniform(8.6, 9.7), random_.uniform(-1.1, -0.4)))
        c = random_.choice(("#e9c26b", "#20183a", "#b9a9dc", "#20183a", "#d8d3ea"))
        box(x, y, 0.58, random_.choice((0.45, 0.7)), 0.32, 0.22, mat(c, 0.4, 0.3), 0.03)
    for x, y in ((-15.1, 10.1), (15.1, 10.1), (-15.1, -10.1), (15.1, -10.1), (0, 9.95), (0, -10.15)):
        cyl(x, y, 0.4, 0.5, 1.1, shell, 0.05, 32)
        screw(x, y, 1.48)
    for x, y in ((-7.35, 9), (0.55, -0.7), (7.9, 9)):
        screw(x, y, 0.58, 0.22)
    pipe = mat("#e39a63", 0.25, 1.0)                                   # the copper bar that carries heat from chip to fan
    box(-5.5, 8.55, 0.62, 8.2, 0.62, 0.3, pipe, 0.14)
    for i, (y, w) in enumerate(((7, 1.5), (4.8, 1.1), (3, 1.1))):      # sockets in the sides
        for sx in (-1, 1):
            box(sx * 16.45, y, 0.62, 0.3, w, 0.55, mat("#1b1230", 0.5), 0.1)
    for sx in (-1, 1):                                                 # hinges
        cyl(sx * 10.5, 0, 0, 0.42, 4.2, mat("#8c80ad", 0.35, 0.7), 0.06, 40)
        h = MADE[into][-1]
        h.rotation_euler, h.location = (0, rad(90), 0), (sx * 10.5, 11.15, 1.75)


def sockets():
    """What shows where a part has been taken out."""
    m, gold = mat("#2a1d4a", 0.6), mat("#d9a441", 0.3, 1.0)
    slab(-11.35, 3.9, 0.58, 7.0, 7.0, 0.04, m, 0.7, 0)
    slab(-3.3, 3.9, 0.58, 6.0, 6.0, 0.05, mat("#d8d2ea", 0.5), 0.35, 0)
    slab(-3.3, 3.9, 0.62, 5.2, 5.2, 0.03, m, 0.2, 0)
    for i in range(12):
        for j in range(12):
            if not (3 < i < 8 and 3 < j < 8):
                cyl(-3.3 + (i - 5.5) * 0.4, 3.9 + (j - 5.5) * 0.4, 0.64, 0.09, 0.03, gold, 0, 10)
    for y in (6.1, 2.2):
        slab(4.55, y, 0.58, 8.0, 3.2, 0.04, m, 0.2, 0)
        box(4.55, y - 1.55, 0.58, 8.0, 0.36, 0.42, mat("#efe9ff", 0.5), 0.06)
    slab(12.0, 3.9, 0.58, 5.9, 8.4, 0.04, m, 0.4, 0)
    box(12.0, 7.95, 0.58, 3.4, 0.4, 0.45, mat("#efe9ff", 0.5), 0.06)
    slab(0, -5.95, 0.45, 30.2, 7.3, 0.05, mat("#5a478f", 0.7), 0.6, 0)
    box(9.2, -2.15, 0.45, 2.4, 0.4, 0.45, mat("#efe9ff", 0.5), 0.06)


def fan():
    x, y, z = -11.35, 3.9, 0.62
    case = mat("#54407f", 0.42, 0.1, 0.4)
    o = slab(x, y, z, 7.0, 7.0, 1.0, case, 0.75, 0.1)
    cut(o, cyl(x, y, z + 0.18, 3.05, 3, case, 0))
    cyl(x, y, z + 0.1, 3.04, 0.1, mat("#1b1230", 0.7), 0)
    blade = mat("#cdbcff", 0.35, 0, 0.5)
    blade.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.05
    for k in range(9):
        verts, faces, n, w = [], [], 12, 5
        for i in range(n + 1):
            r = 0.8 + (2.86 - 0.8) * i / n
            sweep = rad(k * 40 + 42 * (i / n) ** 1.25)
            for j in range(w + 1):
                a = sweep + rad(27) * (j / w - 0.5) * (0.72 + 0.35 * i / n)
                verts.append((r * math.cos(a), r * math.sin(a), 0.42 - 0.5 * (j / w - 0.5) + 0.1 * math.sin(math.pi * j / w)))
        for i in range(n):
            for j in range(w):
                q = i * (w + 1) + j
                faces.append((q, q + w + 1, q + w + 2, q + 1))
        me = bpy.data.meshes.new("blade")
        me.from_pydata(verts, [], faces)
        b = bpy.data.objects.new("blade", me)
        b.location = (x, y, z + 0.12)
        bpy.context.collection.objects.link(b)
        s = b.modifiers.new("s", "SOLIDIFY")
        s.thickness = 0.07
        keep(b, blade)
    cyl(x, y, z + 0.2, 0.98, 0.72, mat("#f6f2ff", 0.35, 0, 0.5), 0.14)
    cyl(x, y, z + 0.915, 0.5, 0.02, mat(TOM, 0.4, 0, 0.5), 0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            screw(x + sx * 2.95, y + sy * 2.95, z + 0.97, 0.24)


def chip():
    x, y, z = -3.3, 3.9, 0.66
    slab(x, y, z, 5.3, 5.3, 0.22, mat("#2f9f7d", 0.45, 0, 0.4), 0.25, 0.03)
    gold = mat("#f2bd3d", 0.22, 1.0)
    for i in range(9):
        for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            t = (i - 4) * 0.52
            box(x + (sx * 2.5 or t), y + (sy * 2.5 or t), z + 0.2, 0.42 if sx else 0.24, 0.42 if sy else 0.24, 0.05, gold, 0.02, 2)
    slab(x, y, z + 0.2, 4.1, 4.1, 0.34, mat("#ff6a4d", 0.28, 0.35, 0.4), 0.4, 0.1)
    slab(x, y, z + 0.53, 2.7, 2.7, 0.16, mat("#ffb3a3", 0.3, 0.3, 0.4), 0.3, 0.07)
    cyl(x - 1.6, y - 1.6, z + 0.535, 0.13, 0.02, mat("#ffe1d8", 0.5), 0, 24)


def memory():
    for y in (6.1, 2.2):
        x, z = 4.55, 0.78
        slab(x, y, z, 7.7, 2.75, 0.18, mat("#25987a", 0.4, 0, 0.45), 0.16, 0.03)
        for i in range(4):
            box(x + (i - 1.5) * 1.75, y + 0.28, z + 0.17, 1.35, 1.5, 0.24, mat("#1e1433", 0.42, 0, 0.3), 0.05)
            box(x + (i - 1.5) * 1.75 - 0.35, y + 0.62, z + 0.405, 0.4, 0.09, 0.01, mat("#8d80b3", 0.6), 0)
        for i in range(22):
            if i != 8:
                box(x + (i - 10.5) * 0.33, y - 1.12, z + 0.165, 0.22, 0.42, 0.03, mat("#f2bd3d", 0.22, 1.0), 0)


def storage(font):
    x, y, z = 12.0, 3.9, 0.66
    slab(x, y, z, 5.7, 8.0, 0.95, mat("#6b45c6", 0.34, 0.25, 0.5), 0.5, 0.12)
    slab(x, y + 1.35, z + 0.945, 4.5, 3.9, 0.02, mat("#ffffff", 0.55), 0.25, 0)
    text("500 GB", x, y + 2.15, z + 0.97, 1.05, mat(INK, 0.6), font)
    for k, w in enumerate((3.2, 2.2)):
        box(x - 1.8 + w / 2 + 0.1, y + 1.0 - k * 0.62, z + 0.965, w, 0.2, 0.01, mat(LIL, 0.6), 0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            screw(x + sx * 2.35, y + sy * 3.5, z + 0.9, 0.2)
    slab(x, y - 2.2, z + 0.945, 1.5, 1.5, 0.03, mat(LIL, 0.35, 0.2, 0.5), 0.7, 0.01)


def battery():
    y, z = -5.95, 0.52
    for i in range(3):
        slab((i - 1) * 9.95, y, z, 9.7, 6.9, 1.0, mat("#7fdcbc", 0.42, 0, 0.35), 0.6, 0.22)
    for sx in (-1, 1):
        box(sx * 4.97, y, z + 0.2, 0.5, 5.4, 0.5, mat("#46a88a", 0.6), 0.1)
    bolt = [(0.55, 2.0), (-1.35, -0.3), (-0.15, -0.3), (-0.6, -2.0), (1.35, 0.45), (0.15, 0.45)]
    poly(0, y, z + 0.98, bolt[::-1] if area(bolt) < 0 else bolt, 0.12, mat(INK, 0.35, 0, 0.5), 0.03)
    for i, sx in enumerate((-1, 1)):
        for k, w in enumerate((3.6, 2.4)):
            box(sx * 9.95 - 3.6 + w / 2 + (0 if sx < 0 else 0), y + 1.9 - k * 0.7, z + 0.985, w, 0.26, 0.02, mat("#c4f3e3", 0.6), 0)
    box(9.2, -2.42, z + 0.25, 1.9, 0.5, 0.28, mat("#1e1433", 0.5), 0.06)


def area(p):
    return sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))


def screen(picture):
    slab(0, 10.4, 0, 33, 20.8, 0.62, mat("#cfc3ee", 0.38, 0.25, 0.3), 1.5, 0.14)
    slab(0, 10.4, 0.6, 32.3, 20.1, 0.08, mat("#1b1230", 0.3, 0, 0.6), 1.2, 0.03)
    w, d = 30.4, 17.6
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 10.75, 0.69))
    o = bpy.context.object
    o.scale = (w, d, 1)
    keep(o, mat("#ffffff", 0.25, 0, 0.2, 0.55, picture), smooth=False)
    cyl(0, 19.98, 0.675, 0.16, 0.02, mat("#5c4c8a", 0.2, 0, 1), 0, 24)
    # lie it down as made, then stand it up on its hinge
    m = Matrix.Translation((0, 11.2, 1.75)) @ Matrix.Rotation(rad(87), 4, "X") @ Matrix.Translation((0, 0.1, -0.35))
    move("screen", m)


def move(part, m):
    bpy.context.view_layer.update()
    for o in MADE[part]:
        o.matrix_world = m @ o.matrix_world


ROWS = [("esc", "1234567890-=", "back"), ("tab", "QWERTYUIOP[]", "\\"), ("caps", "ASDFGHJKL;'", "enter"), ("shift", "ZXCVBNM,./", "shift")]


def keyboard(font):
    slab(0, 0, 0, 31.4, 13.2, 0.55, mat("#cfc3ee", 0.38, 0.25, 0.3), 1.0, 0.12)
    slab(0, 0, 0.5, 30.2, 12.0, 0.07, mat("#8f7fc4", 0.55), 0.6, 0.02)
    cap, white, pitch = mat("#2c1f4d", 0.42, 0, 0.35), mat("#ffffff", 0.5), 2.22

    def key(x, y, w, label, m=cap):
        slab(x, y, 0.56, w, 1.95, 0.36, m, 0.24, 0.09)
        if label:
            text(label, x, y, 0.925, 0.95 if len(label) == 1 else 0.6, white, font, 0.004)

    left, right = -14.75, 14.75
    for r, (a, mid, b) in enumerate(ROWS):
        y = 4.75 - r * pitch
        n = len(mid)
        first = {0: 1.95, 1: 2.7, 2: 3.3, 3: 4.3}[r]
        last_x = left + first + 0.27 + n * 2.05
        key(left + first / 2, y, first, a)
        for i, c in enumerate(mid):
            key(left + first + 0.27 + 2.05 * i + 0.89, y, 1.78, c)
        key((last_x + right) / 2, y, right - last_x, b, mat(TOM, 0.38, 0, 0.4) if b == "enter" else cap)
    y = 4.75 - 4 * pitch
    x = left
    for w, label in ((2.6, "ctrl"), (2.6, "alt"), (13.4, ""), (2.6, "alt"), (2.6, "ctrl")):
        key(x + w / 2, y, w, label)
        x += w + 0.27
    key((x + right) / 2, y, right - x, "")
    move("keyboard", Matrix.Translation((35.6, -3.6, 0.15)) @ Matrix.Rotation(rad(-5), 4, "Z") @ Matrix.Rotation(rad(5), 4, "X"))


# ---- the picture on the laptop's screen
def wallpaper(path):
    from PIL import Image, ImageDraw, ImageFilter
    W, H = 1520, 880
    im = Image.new("RGB", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        d.line((0, y, W, y), fill=tuple(int(a + (b - a) * t) for a, b in zip((112, 190, 240), (216, 244, 250))))
    d.ellipse((1130, 130, 1290, 290), fill=(255, 207, 63))

    def hill(color, f):
        d.polygon([(0, H)] + [(x, f(x)) for x in range(0, W + 8, 8)] + [(W, H)], fill=color)
    hill((126, 214, 184), lambda x: 520 - 90 * math.sin(x / 240 + 0.6) - 40 * math.sin(x / 97))
    hill((79, 191, 154), lambda x: 620 - 100 * math.sin(x / 310 + 2.4) - 24 * math.sin(x / 120))
    hill((38, 152, 122), lambda x: 740 - 60 * math.sin(x / 270 + 4.4))
    for cx, cy, s in ((330, 190, 1.0), (760, 120, 0.7)):
        for dx, dy, r in ((-70, 10, 46), (0, -18, 64), (72, 8, 50)):
            d.ellipse((cx + (dx - r) * s, cy + (dy - r) * s, cx + (dx + r) * s, cy + (dy + r) * s), fill=(255, 255, 255))
        d.rounded_rectangle((cx - 118 * s, cy + 8 * s, cx + 124 * s, cy + 60 * s), 26 * s, fill=(255, 255, 255))
    d.rounded_rectangle((400, 800, 1120, 866), 26, fill=(244, 240, 255))
    for i, c in enumerate(("#6b45c6", "#ff6a4d", "#ffcf3f", "#8fe0c4", "#23163a", "#c9b6ff", "#ff6a4d")):
        d.rounded_rectangle((436 + i * 96, 810, 484 + i * 96, 856), 12, fill=c)
    im.filter(ImageFilter.GaussianBlur(0.6)).save(path)


# ---- light, camera, pictures
def studio(size, samples):
    s = bpy.context.scene
    s.render.engine, s.cycles.device, s.cycles.samples = "CYCLES", "CPU", samples
    s.cycles.use_denoising, s.cycles.denoiser = True, "OPENIMAGEDENOISE"
    s.cycles.use_adaptive_sampling, s.cycles.adaptive_threshold = True, 0.04
    s.cycles.max_bounces, s.cycles.sample_clamp_indirect = 6, 4
    s.render.film_transparent = True
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    s.view_settings.view_transform = "Khronos PBR Neutral"
    s.render.resolution_x, s.render.resolution_y = size
    s.render.use_persistent_data = True
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs["Color"].default_value = rgb("#f4f0ff")
    w.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.62


def lamp(loc, at, size, power, color="#ffffff"):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.size, d.color = power, size, rgb(color)[:3]
    o = bpy.data.objects.new("l", d)
    o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


def camera(loc, at, lens):
    c = bpy.data.cameras.new("c")
    c.lens = lens
    o = bpy.data.objects.new("c", c)
    o.location = loc
    o.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def show(*names):
    for k, l in MADE.items():
        for o in l:
            o.hide_render = k not in names


def build(tmp):
    global into
    bpy.ops.wm.read_factory_settings(use_empty=True)
    font = bpy.data.fonts.load(str(tmp / "font.ttf")) if (tmp / "font.ttf").exists() else None
    wall = str(tmp / "wall.png")
    wallpaper(wall)
    for k, f in (("body", body), ("socket", sockets), ("fan", fan), ("chip", chip), ("memory", memory), ("storage", lambda: storage(font)),
                 ("battery", battery), ("screen", lambda: screen(wall)), ("keyboard", lambda: keyboard(font))):
        into = k
        f()


def scene(what, size, samples, out):
    """The laptop on its table. what is stage:N or cut:part."""
    kind, _, x = what.partition(":")
    build(out)
    studio((size, int(size * 0.56)), samples)
    camera((8, -82, 101), (17.0, 3.0, 3.0), 60)
    lamp((-30, 4, 52), (8, 0, 0), 30, 21000)
    lamp((58, -34, 44), (24, -4, 0), 34, 9500, "#fff1e4")
    lamp((8, 46, 26), (0, 6, 4), 20, 4200, "#e6dcff")
    if kind == "stage":
        bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, -0.02))
        bpy.context.object.is_shadow_catcher = True
        show("body", "socket", *PARTS[:int(x)])
    else:
        show(x)
    shoot(out / f"{kind}-{x}.png")


def shoot(path):
    if not path.exists():
        bpy.context.scene.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)


def spin(part, size, samples, out):
    build(out)
    turntable(part, size, samples, out)


def turntable(part, size, samples, out):
    """One part, or one of the things in things.py, turning round: 30 pictures at each of 3 heights."""
    studio((size, size), samples)
    show(part)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in MADE[part] for c in o.bound_box]
    lo, hi = (Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max))
    mid, reach = (lo + hi) / 2, max((p - (lo + hi) / 2).length for p in pts)
    turn = bpy.data.objects.new("turn", None)
    turn.location = mid
    bpy.context.collection.objects.link(turn)
    bpy.context.view_layer.update()
    for o in MADE[part]:
        w = o.matrix_world.copy()
        o.parent = turn
        o.matrix_world = w
    k, far = reach / 5, reach * 4.45
    lamp(mid + Vector((-7, -3, 10)) * k, mid, 6 * k, 640 * k * k)
    lamp(mid + Vector((8, -6, 5)) * k, mid, 6 * k, 260 * k * k, "#fff1e4")
    lamp(mid + Vector((2, 9, 5)) * k, mid, 5 * k, 300 * k * k, "#e6dcff")
    cam = camera(mid + Vector((0, -far, 0)), mid, 74)
    for h, tilt in enumerate(TILTS.get(part, (14, 38, 68))):
        cam.location = mid + Vector((0, -far * math.cos(rad(tilt)), far * math.sin(rad(tilt))))
        cam.rotation_euler = (rad(90 - tilt), 0, 0)
        for f in range(TURNS):
            turn.rotation_euler = (0, 0, rad(-18 + 360 * f / TURNS))
            shoot(out / f"spin-{part}-{h}-{f:02d}.png")


def main():
    out, what = Path(sys.argv[1]), sys.argv[2]
    out.mkdir(parents=True, exist_ok=True)
    jobs = [what] if what != "all" else [f"stage:{n}" for n in range(len(PARTS) + 1)] + [f"cut:{p}" for p in PARTS] + [f"spin:{p}" for p in PARTS]
    for job in jobs:
        turning = job.startswith("spin:")
        size, samples = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (480, 24) if turning else (1500, 28)
        for l in MADE.values():
            l.clear()
        _mats.clear()
        (spin(job[5:], size, samples, out) if turning else scene(job, size, samples, out))
        print("done", job, flush=True)


if __name__ == "__main__":
    main()
