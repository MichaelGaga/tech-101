"""Everything else in the lessons as 3D models: the living room and what is in it, the machines, the robot, the house, the
restaurant and the pieces of the pointer games. Uses the helpers in laptop.py.

    python tools/render3d/things.py OUT icon:phone [SIZE SAMPLES]    one thing by itself
    python tools/render3d/things.py OUT spin:phone                   one thing turning round
    python tools/render3d/things.py OUT room                         the living room, and each thing in it cut out
    python tools/render3d/things.py OUT scene:robot-good             a scene: robot-*, sign-*, house-*, kitchen
    python tools/render3d/things.py OUT list                         the names of all the icons and scenes

tools/render3d/pack_things.py turns the pictures into what the app loads. All shapes here are our own.
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).parent))
import laptop as L  # noqa: E402
from laptop import INK, LIL, MINT, SUN, TOM, VIO, area, box, camera, cut, cyl, keep, lamp, mat, poly, rad, shoot, slab, studio  # noqa: E402

WOOD, WOOD2, SKY, WHITE, GREEN, TEAL = "#c8743a", "#a85a28", "#a9e2f5", "#ffffff", "#2f9f7d", "#36b899"
SHELL, GREY, SKIN, SKIN2, SKIN3 = "#f1edfb", "#cfc3ee", "#c98a4b", "#e0a566", "#8a5527"
OUT, FONT = Path("."), None
THINGS: dict = {}


def thing(f):
    THINGS[f.__name__.rstrip("_")] = f
    return f


def m(c, rough=0.42, metal=0.0, coat=0.35, glow=0.0):
    return mat(c, rough, metal, coat, glow)


# ---- more helpers. Things stand on z = 0 and face the front, which is -y
def got(n=1):
    return L.MADE[L.into][-n:]


def put(objs, matrix):
    bpy.context.view_layer.update()
    for o in objs:
        o.matrix_world = matrix @ o.matrix_world


def move(x=0, y=0, z=0, turn=0, tip=0, lean=0, s=1.0):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(turn), 4, "Z") @ Matrix.Rotation(rad(tip), 4, "X") @ Matrix.Rotation(rad(lean), 4, "Y") @ Matrix.Scale(s, 4)


class group:
    """Everything made inside it, to be moved together: with group() as g: ...  g.put(move(...))"""

    def __enter__(self):
        self.at = len(L.MADE[L.into])
        return self

    def __exit__(self, *_):
        self.objs = L.MADE[L.into][self.at:]

    def put(self, matrix):
        put(self.objs, matrix)


def rounded(w, h, r, steps=10):
    r = min(r, w / 2 - 1e-3, h / 2 - 1e-3)
    out = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(rad(a0 + i * 90 / steps)), cy + r * math.sin(rad(a0 + i * 90 / steps))) for i in range(steps + 1)]
    return out


def shape(x, y, z, pts, t, c, edge=0.05):
    """A flat shape standing up, seen from the front. pts are (across, up) from (x, z). Its front is t in front of y."""
    o = poly(0, 0, 0, pts if area(pts) > 0 else pts[::-1], t, c, edge)
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(90), 4, "X")
    return o


def panel(x, y, z, w, h, t, c, r=0.4, edge=0.08):
    """A rounded plate standing up, its lowest edge at z."""
    return shape(x, y, z + h / 2, rounded(w, h, r), t, c, edge)


def disc(x, y, z, r, t, c, edge=0.05, sides=56):
    o = cyl(0, 0, 0, r, t, c, edge, sides)
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(90), 4, "X") @ Matrix.Translation((0, 0, t / 2))
    return o


def ball(x, y, z, r, c, sx=1.0, sy=1.0, sz=1.0, floor=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=56, ring_count=32, radius=1, location=(0, 0, 0))
    o = bpy.context.object
    for v in o.data.vertices:
        v.co = Vector((v.co.x * r * sx + x, v.co.y * r * sy + y, v.co.z * r * sz + z))
        if floor is not None:
            v.co.z = max(floor, v.co.z)
    return keep(o, c)


def turned(x, y, z, line, c, sides=64, soft=False):
    """A shape turned on a lathe. line is (distance from the middle, height) from the bottom up."""
    if soft:
        line = [(max(0, p.x), p.y) for p in curve([(a, b, 0) for a, b in line], 5)]
    n, verts, faces = len(line), [], []
    for i in range(sides):
        a = 2 * math.pi * i / sides
        verts += [(r * math.cos(a), r * math.sin(a), h) for r, h in line]
    for i in range(sides):
        for j in range(n - 1):
            p, q = i * n + j, ((i + 1) % sides) * n + j
            faces.append((p, q, q + 1, p + 1))
    me = bpy.data.meshes.new("t")
    me.from_pydata(verts, [], faces)
    me.validate()
    o = bpy.data.objects.new("t", me)
    o.location = (x, y, z)
    bpy.context.collection.objects.link(o)
    keep(o, c)
    o.modifiers.new("w", "WELD")
    e = o.modifiers.new("e", "EDGE_SPLIT")
    e.split_angle = rad(50)
    return o


def curve(line, steps=8):
    """More points along a smooth line through the given ones."""
    p = [Vector(v) for v in line]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(steps):
            t = k / steps
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-2]]


def tube(line, r, c, smooth=True, thin=None):
    pts = curve(line) if smooth else [Vector(v) for v in line]
    cu = bpy.data.curves.new("c", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 6, True
    s = cu.splines.new("POLY")
    s.points.add(len(pts) - 1)
    for i, v in enumerate(pts):
        s.points[i].co = (*v, 1)
        s.points[i].radius = 1 if not thin else 1 + (thin - 1) * i / (len(pts) - 1)
        s.use_smooth = True
    o = bpy.data.objects.new("c", cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(c)
    L.MADE[L.into].append(o)
    if smooth:
        ball(*pts[0], r, c)
        ball(*pts[-1], r * (thin or 1), c)
    return o


def arc(x, y, z, r, a0, a1, n=14):
    return [(x + r * math.cos(rad(a0 + (a1 - a0) * i / n)), y, z + r * math.sin(rad(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def words(s, x, y, z, size, c):
    o = L.text(s, 0, 0, 0, size, c, FONT, 0.015)
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(90), 4, "X")
    return o


def picture(x, y, z, w, h, image, glow=0.5):
    """A picture standing up, its lowest edge at z."""
    bpy.ops.mesh.primitive_plane_add(size=1)
    o = bpy.context.object
    o.matrix_world = Matrix.Translation((x, y, z + h / 2)) @ Matrix.Rotation(rad(90), 4, "X") @ Matrix.Diagonal((w, h, 1, 1))
    return keep(o, mat("#ffffff", 0.25, 0, 0.2, glow, image), smooth=False)


def wall():
    p = OUT / "wall.png"
    if not p.exists():
        L.wallpaper(str(p))
    return str(p)


def blend(objs, size=0.12):
    """Melts several shapes into one soft one."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    r = o.modifiers.new("r", "REMESH")
    r.mode, r.voxel_size, r.use_smooth_shade = "VOXEL", size, True
    s = o.modifiers.new("s", "SMOOTH")
    s.factor, s.iterations = 0.8, 14
    for x in objs[1:]:
        L.MADE[L.into].remove(x)
    return o


def face(x, y, z, s, c, happy=True):
    """Two eyes and a mouth, in front of y."""
    for sx in (-1, 1):
        disc(x + sx * 1.35 * s, y, z + 0.55 * s, 0.34 * s, 0.1, c, 0.03, 32)
    line = arc(x, y - 0.05, z + 0.35 * s, 1.25 * s, 215, 325) if happy else [(x - 0.95 * s, y - 0.05, z - 0.75 * s), (x + 0.95 * s, y - 0.05, z - 0.75 * s)]
    tube(line, 0.14 * s, c, happy)


# ---- machines
@thing
def phone():
    with group() as g:
        panel(0, 0, 0, 5.4, 10.6, 0.75, m(INK, 0.3, 0.2, 0.6), 0.95, 0.16)
        panel(0, -0.72, 0.32, 4.8, 9.95, 0.06, m("#fbf9ff", 0.3, 0, 0.6, 0.35), 0.7, 0.02)
        panel(0, -0.77, 6.9, 4.1, 2.7, 0.12, m(LIL), 0.45, 0.05)
        words("9:05", 0, -0.9, 8.25, 1.35, m(INK))
        for i, c in enumerate((TOM, "#5fd0ac", SUN, "#6cc7ea", VIO, "#ff9c86")):
            panel(-1.36 + 1.36 * (i % 3), -0.77, 4.95 - 1.5 * (i // 3), 1.12, 1.12, 0.16, m(c), 0.32, 0.05)
        panel(0, -0.77, 0.75, 4.1, 1.5, 0.08, m("#e4dcf5"), 0.5, 0.03)
        for i, c in enumerate((GREEN, TOM, VIO)):
            panel(-1.25 + 1.25 * i, -0.84, 1.0, 1.0, 1.0, 0.12, m(c), 0.3, 0.04)
        for z in (6.2, 7.6):
            box(2.74, -0.38, z, 0.14, 0.3, 1.0, m(INK), 0.05)
        panel(-1.2, 0.18, 7.3, 2.3, 2.5, 0.2, m("#33225a", 0.3), 0.5, 0.06)      # the cameras on the back
        for z in (7.95, 9.15):
            disc(-1.2, 0.32, z, 0.45, 0.2, m("#0e0820", 0.1, 0, 1), 0.04, 32)
    g.put(move(tip=-9))


@thing
def tablet():
    with group() as g:
        panel(0, 0, 0, 8.6, 11.2, 0.6, m(INK, 0.3, 0.2, 0.6), 0.9, 0.14)
        panel(0, -0.57, 0.55, 7.5, 10.1, 0.05, m("#fbf9ff", 0.3, 0, 0.6, 0.35), 0.35, 0.02)
        panel(0, -0.61, 1.1, 6.3, 4.4, 0.1, m(TOM), 0.4, 0.04)
        ball(1.5, -0.72, 3.9, 0.62, m(SUN), sy=0.25)
        shape(0, -0.68, 1.3, [(-2.9, 0), (2.9, 0), (2.9, 0.7), (1.4, 2.1), (0.2, 0.9), (-1.2, 2.5), (-2.9, 0.8)], 0.1, m(INK), 0.03)
        for i, w in enumerate((3.4, 6.0, 6.0, 4.4)):
            panel(-3.15 + w / 2, -0.61, 9.3 - i * 0.95, w, 0.42, 0.08, m(VIO if not i else LIL), 0.2, 0.03)
    g.put(move(tip=-11))


@thing
def tv():
    panel(0, 0, 1.5, 17, 10.2, 0.7, m(INK, 0.3, 0.2, 0.6), 0.7, 0.14)
    picture(0, -0.72, 2.25, 15.8, 8.9, wall(), 0.6)
    disc(0, -0.74, 6.7, 1.75, 0.16, m(WHITE), 0.06)
    shape(0.12, -0.88, 6.7, [(-0.6, -0.95), (1.0, 0), (-0.6, 0.95)], 0.12, m(TOM), 0.05)
    disc(0, -0.68, 1.87, 0.12, 0.05, m(TOM, glow=1), 0, 20)
    panel(0, 0.75, 0.4, 3.4, 4.2, 0.7, m("#33225a"), 0.4, 0.1)
    slab(0, 0.1, 0, 7.6, 3.6, 0.42, m("#33225a", 0.35, 0.2), 1.4, 0.12)
    panel(0, 0.75, 3.4, 10, 6, 0.8, m("#33225a"), 0.8, 0.2)


@thing
def laptop():
    shell = m(GREY, 0.36, 0.25, 0.3)
    slab(0, 0, 0.1, 14.4, 9.4, 0.62, shell, 0.8, 0.14)
    slab(0, 1.15, 0.69, 12.8, 4.7, 0.06, m("#8f7fc4", 0.55), 0.3, 0.02)
    for r in range(4):
        for c in range(12):
            slab(-5.72 + c * 1.04, 2.85 - r * 1.1, 0.72, 0.9, 0.94, 0.17, m(TOM if (r, c) == (1, 11) else INK, 0.42), 0.16, 0.05)
    slab(0, -2.9, 0.7, 4.2, 2.3, 0.04, m("#b9a9dc", 0.3), 0.3, 0.02)
    with group() as g:
        panel(0, 0.35, 0, 14.4, 9.5, 0.45, shell, 0.8, 0.12)
        panel(0, -0.08, 0.2, 13.9, 9.1, 0.05, m("#1b1230", 0.3, 0, 0.6), 0.6, 0.02)
        picture(0, -0.14, 0.75, 13.1, 8.0, wall(), 0.6)
    g.put(move(0, 4.75, 0.62, tip=-14))


@thing
def car():
    paint, dark, glass = m(TOM, 0.25, 0.15, 0.9), m("#d94c33", 0.3, 0.1, 0.8), m("#cdeefb", 0.08, 0.1, 1)
    side = [(-7.6, 1.3), (7.7, 1.3), (8.0, 2.2), (7.8, 3.6), (6.6, 4.1), (3.9, 4.5), (-6.6, 4.5), (-7.8, 4.0), (-8.0, 2.4)]
    shape(0, 3.3, 0, side, 6.6, paint, 0.5)
    roof = [(-5.9, 4.2), (4.2, 4.2), (2.2, 7.1), (-4.4, 7.3)]
    shape(0, 2.85, 0, roof, 5.7, paint, 0.55)
    for y in (-2.9, 3.0):
        shape(0, y, 0, [(-4.95, 4.75), (-1.1, 4.75), (-1.1, 6.65), (-4.0, 6.7)], 0.1, glass, 0.03)
        shape(0, y, 0, [(-0.6, 4.75), (3.2, 4.75), (1.9, 6.55), (-0.6, 6.65)], 0.1, glass, 0.03)
    o = shape(0, 0, 0, rounded(4.6, 2.3, 0.4), 0.1, glass, 0.03)
    o.matrix_world = Matrix.Translation((3.42, 0, 5.68)) @ Matrix.Rotation(rad(90), 4, "Z") @ Matrix.Rotation(rad(90 - 35), 4, "X")
    o = shape(0, 0, 0, rounded(4.6, 2.2, 0.4), 0.1, glass, 0.03)
    o.matrix_world = Matrix.Translation((-5.4, 0, 5.75)) @ Matrix.Rotation(rad(-90), 4, "Z") @ Matrix.Rotation(rad(90 - 24), 4, "X")
    box(0, 0, 1.0, 15.2, 6.2, 0.7, dark, 0.3)
    for x in (-4.6, 4.7):
        for y in (-3.45, 2.35):
            disc(x, y + 1.1, 1.75, 1.75, 1.15, m("#1b1230", 0.6, 0, 0.1), 0.22)
            disc(x, y - 0.02, 1.75, 0.95, 0.1, m(WHITE, 0.3, 0.4), 0.05)
            disc(x, y - 0.1, 1.75, 0.35, 0.08, m(GREY, 0.3, 0.5), 0.03)
    for y in (-2.1, 2.1):
        ball(7.75, y, 3.0, 0.62, m("#fff3c4", 0.2, 0, 1, 0.7), sx=0.4)
        box(-7.95, y, 2.9, 0.2, 0.9, 0.6, m("#a82a1c", 0.3, 0, 1, 0.3), 0.08)
    for x in (-1.0, 3.0):
        box(x, -3.36, 3.7, 0.9, 0.14, 0.22, m(WHITE, 0.3, 0.5), 0.06)
    box(7.9, 0, 1.75, 0.3, 4.2, 0.5, m(WHITE, 0.3, 0.4), 0.12)


@thing
def washer():
    shell = m(SHELL, 0.35)
    box(0, 0, 0.25, 10, 9, 13, shell, 0.45)
    for x in (-3.8, 3.8):
        for y in (-3.4, 3.4):
            cyl(x, y, 0, 0.5, 0.4, m(INK), 0.05, 24)
    panel(0, -4.42, 10.6, 9.3, 2.1, 0.14, m("#dcd3f3"), 0.35, 0.05)
    disc(-3.3, -4.5, 11.65, 0.72, 0.45, m(VIO), 0.12)
    box(-3.3, -4.98, 11.75, 0.14, 0.06, 0.5, m(WHITE), 0.02)
    panel(0.4, -4.52, 11.1, 3.3, 1.1, 0.1, m("#0d3b2c", 0.2), 0.2, 0.03)
    words("0:42", 0.4, -4.64, 11.64, 0.85, m("#7dffc8", glow=1.2))
    disc(3.5, -4.5, 11.65, 0.46, 0.25, m(TOM), 0.08)
    disc(0, -4.4, 5.7, 3.95, 0.5, m("#b9a9dc", 0.3, 0.3), 0.18)
    disc(0, -4.75, 5.7, 3.15, 0.2, m(INK), 0.04)
    disc(0, -4.9, 5.7, 2.95, 0.08, m("#24507a", 0.2), 0.02)
    for x, z, r, c in ((-1.2, 4.6, 1.15, TOM), (0.9, 4.4, 1.25, SUN), (0.1, 5.9, 0.95, "#5fd0ac"), (-1.7, 6.4, 0.7, LIL), (1.8, 6.1, 0.65, WHITE)):
        ball(x, -4.95, z, r, m(c, 0.7), sy=0.35)
    ball(0, -4.85, 5.7, 3.0, glassy(), sy=0.42)
    box(3.45, -5.05, 5.1, 0.6, 0.4, 1.3, m("#8c80ad", 0.3, 0.3), 0.16)


def glassy():
    g = mat("#fdfcff", 0.02, 0.0, 1.0)
    n = g.node_tree.nodes["Principled BSDF"]
    n.inputs["Alpha"].default_value = 0.16
    return g


@thing
def card():
    with group() as g:
        panel(0, 0, 0, 10.4, 6.6, 0.2, m(VIO, 0.3, 0.2, 0.7), 0.75, 0.06)
        wave = [(-5.0, 0.3), (5.0, 0.3), (5.0, 3.3)] + [(5.0 - i * 0.5, 2.55 + 0.75 * math.cos(i / 20 * 3.4)) for i in range(1, 21)]
        shape(0, -0.18, 0, wave, 0.05, m("#8a63e0", 0.3, 0.1, 0.7), 0.02)
        panel(-3.2, -0.2, 3.35, 2.0, 1.6, 0.09, m("#f2bd3d", 0.22, 1.0), 0.3, 0.03)
        for dz in (0.45, 1.1):
            box(-3.2, -0.3, 3.35 + dz, 1.9, 0.02, 0.05, m("#a87a16"), 0)
        box(-3.2, -0.3, 3.4, 0.05, 0.02, 1.5, m("#a87a16"), 0)
        for r in (0.5, 0.95, 1.4):
            tube(arc(-1.55, -0.26, 4.15, r, -42, 42), 0.1, m(WHITE))
        for i in range(4):
            panel(-3.35 + i * 2.05, -0.2, 1.55, 1.65, 0.5, 0.07, m("#e6dcff"), 0.22, 0.03)
        ball(3.6, -0.22, 5.3, 0.62, m(TOM), sy=0.15)
        ball(4.25, -0.24, 5.3, 0.62, m(SUN), sy=0.15)
        panel(0, 0.06, 4.6, 10.3, 1.1, 0.05, m("#1b1230"), 0.02, 0)               # the dark strip on the back
    g.put(move(tip=-16))


@thing
def microwave():
    box(0, 0, 0.35, 14, 8.6, 8, m(SHELL, 0.35), 0.45)
    for x in (-5.6, 5.6):
        for y in (-3, 3):
            cyl(x, y, 0, 0.5, 0.4, m(INK), 0.05, 24)
    panel(-1.9, -4.25, 0.95, 9.4, 6.8, 0.18, m("#dcd3f3"), 0.5, 0.06)
    panel(-1.9, -4.4, 1.55, 8.2, 5.6, 0.1, m("#2b1d45", 0.12, 0, 1), 0.4, 0.03)
    panel(-1.9, -4.5, 1.75, 7.8, 5.2, 0.05, m("#ffb35a", 0.3, 0, 0.6, 0.5), 0.35, 0)
    shape(-1.9, -4.54, 2.35, [(-1.9, 1.7), (-1.3, 0.2), (1.3, 0.2), (1.9, 1.7)], 0.16, m(WHITE), 0.05)
    panel(-1.9, -4.54, 2.05, 4.8, 0.32, 0.14, m("#e6dcff"), 0.14, 0.04)
    for i in (-1, 0, 1):
        tube([(-1.9 + i, -4.6, 4.5), (-2.15 + i, -4.6, 5.0), (-1.65 + i, -4.6, 5.55), (-1.9 + i, -4.6, 6.1)], 0.1, m(WHITE))
    box(3.0, -4.75, 1.6, 0.42, 0.5, 5.4, m("#8c80ad", 0.3, 0.3), 0.18)
    panel(5.1, -4.27, 6.3, 2.9, 1.3, 0.14, m("#0d3b2c", 0.2), 0.2, 0.04)
    words("2:00", 5.1, -4.43, 6.93, 0.9, m("#7dffc8", glow=1.2))
    for r in range(3):
        for c in range(3):
            disc(4.25 + c * 0.86, -4.27, 5.45 - r * 0.92, 0.3, 0.16, m(LIL), 0.05, 28)
    panel(5.1, -4.27, 1.2, 2.7, 1.1, 0.24, m(TOM), 0.4, 0.09)


@thing
def kettle():
    c = m(TOM, 0.22, 0.2, 0.9)
    turned(0, 0, 0, [(0, 0), (3.5, 0), (3.95, 0.3), (4.05, 1.1), (3.75, 3.0), (3.0, 4.6), (2.1, 5.3), (1.9, 5.45), (0, 5.45)], c, soft=True)
    turned(0, 0, 5.4, [(0, 0), (2.0, 0), (1.95, 0.25), (1.2, 0.6), (0, 0.75)], m("#d94c33", 0.25, 0.2, 0.9))
    ball(0, 0, 6.6, 0.55, m(INK))
    tube([(-3.2, 0, 2.6), (-4.6, 0, 3.6), (-5.3, 0, 5.2)], 0.85, c, thin=0.55)
    tube([(-2.5, 0, 4.7), (-2.4, 0, 7.6), (0, 0, 9.0), (2.4, 0, 7.6), (2.5, 0, 4.7)], 0.38, m(INK))
    tube([(3.0, -2.35, 1.4), (2.75, -2.2, 2.8), (2.1, -1.95, 4.0)], 0.13, m("#ffb3a3"))


@thing
def lamp_():
    turned(0, 0, 0, [(0, 0), (2.6, 0), (2.6, 0.25), (1.0, 0.6), (0.3, 0.9), (0, 0.9)], m(INK))
    cyl(0, 0, 0.5, 0.22, 16.5, m(INK, 0.3, 0.4), 0, 24)
    shade = mat(SUN, 0.6, 0, 0, 0.55)
    turned(0, 0, 15.2, [(3.9, 0), (2.3, 6.2), (2.2, 6.2), (3.8, 0)], shade)
    cyl(0, 0, 20.6, 2.25, 0.1, shade, 0)
    ball(0, 0, 17.2, 0.9, m("#fff6d8", glow=3))
    tube([(1.5, -0.6, 15.6), (1.5, -0.6, 13.3)], 0.06, m(INK), False)
    ball(1.5, -0.6, 13.1, 0.28, m(TOM))


@thing
def cat():
    fur, dark, pink = m("#5b4884", 0.75, 0, 0), m("#3d2f5e", 0.75, 0, 0), m("#ffb3a3", 0.6, 0, 0)
    a = [ball(0.8, 0.4, 1.9, 2.5, fur, 1.35, 1.0, 0.86, 0), ball(-1.0, -0.6, 2.2, 1.9, fur, 1, 1, 1.1, 0), ball(-2.0, -1.4, 4.4, 1.75, fur, 1.12, 0.95, 0.92),
         ball(-2.0, -1.9, 0.6, 0.72, fur, 0.85, 1.7, 0.9, 0), ball(-0.7, -1.9, 0.6, 0.72, fur, 0.85, 1.7, 0.9, 0), ball(2.6, -1.3, 0.9, 1.3, fur, 1.1, 1.1, 0.9, 0)]
    for sx in (-1, 1):
        o = turned(-2.0 + sx * 1.12, -1.35, 5.35, [(0, 0), (0.85, 0), (0.45, 0.95), (0.05, 1.7), (0, 1.7)], fur, 24)
        for md in list(o.modifiers):
            o.modifiers.remove(md)
        o.data.transform(Matrix.Diagonal((1, 0.6, 1, 1)))
        a.append(o)
    blend(a, 0.13)
    tube([(3.6, 0.8, 0.8), (4.9, -0.6, 0.55), (4.2, -2.4, 0.5), (2.2, -3.0, 0.5)], 0.46, dark, thin=0.7)
    for sx in (-1, 1):
        ball(-2.0 + sx * 0.72, -2.92, 4.65, 0.36, m("#ffd95c", 0.15, 0, 1, 0.3), sy=0.4)
        ball(-2.0 + sx * 0.72, -3.05, 4.65, 0.2, m("#150c26", 0.1, 0, 1), 0.55, 0.35, 1.2)
        shape(-2.0 + sx * 1.12, -1.75, 5.75, [(-0.32, 0), (0.32, 0), (0, 0.8)], 0.1, pink, 0.03)
        for k in (-1, 0, 1):
            tube([(-2.0 + sx * 0.6, -3.0, 4.0 + k * 0.08), (-2.0 + sx * 2.1, -2.9, 4.02 + k * 0.28)], 0.022, m(WHITE), False)
    ball(-2.0, -3.08, 4.18, 0.19, pink, 1.2, 0.6, 0.8)
    for sx in (-1, 1):
        tube(arc(-2.0 + sx * 0.22, -3.05, 3.98, 0.22, 180, 360), 0.045, dark)


@thing
def book():
    def one(x, w, h, c, lean=0.0, d=4.4):
        with group() as g:
            box(0, 0, 0, w, d, h, m(c, 0.5), 0.12)
            box(0, 0.12, 0.12, w - 0.26, d - 0.1, h - 0.24 + 0.2, m("#fff8ea", 0.8, 0, 0), 0.02)
            for z in (0.16, 0.82):
                box(0, -d / 2 - 0.01, h * z, w * 0.98, 0.06, 0.22, m(WHITE, 0.5), 0.02)
        g.put(move(x, lean=lean))
    one(-3.6, 1.5, 6.4, TOM)
    one(-2.2, 1.2, 7.2, VIO)
    one(-0.6, 1.8, 5.8, "#5fd0ac")
    one(1.1, 1.3, 6.8, "#6cc7ea")
    one(2.35, 1.4, 6.6, SUN, 17)


@thing
def mouse():
    with group() as g:
        ball(0, 0, 0.6, 3.2, m(TOM, 0.28, 0, 0.8), 0.98, 1.6, 0.92, 0)
        over = lambda x, y: (x, y, 0.62 + 2.944 * math.sqrt(max(0, 1 - (y / 5.12) ** 2 - (x / 3.136) ** 2)))
        tube([over(0, 0.9 - i * 0.58) for i in range(11)], 0.07, m("#8c2c1b"), False)
        tube([over(x * 0.307, 0.9) for x in range(-10, 11)], 0.07, m("#8c2c1b"), False)
        w = disc(0, 0, 0, 0.8, 0.62, m(INK, 0.5), 0.1, 40)
        w.matrix_world = Matrix.Translation((0, -1.5, 3.1)) @ Matrix.Rotation(rad(90), 4, "Y")
        tube([(0, -5.0, 0.7), (0, -6.2, 0.5), (-0.7, -7.4, 0.3), (-1.8, -8.4, 0.3), (-1.7, -9.8, 0.3), (-0.4, -10.6, 0.3)], 0.2, m(INK))
    g.put(move(turn=196))


def hint(lit=None):
    """A white mouse seen from above, for showing which button to press."""
    white, lines = m(WHITE, 0.3, 0, 0.7), m("#8f80ad")
    bpy.ops.mesh.primitive_uv_sphere_add(segments=180, ring_count=90, radius=1)
    o = bpy.context.object
    for v in o.data.vertices:
        v.co = Vector((v.co.x * 3.3, v.co.y * 5.1, 0.6 + max(-0.6, v.co.z * 2.4)))
    keep(o, white)
    o.data.materials.append(m(TOM, 0.3, 0, 0.7))
    for f in o.data.polygons:
        if lit and f.center.y > 0.7 and f.center.x * lit > 0:
            f.material_index = 1
    over = lambda x, y: (x, y, 0.62 + 2.4 * math.sqrt(max(0, 1 - (y / 5.1) ** 2 - (x / 3.3) ** 2)))
    tube([over(0, 0.7 + i * 0.44) for i in range(11)], 0.09, lines, False)
    tube([over(x * 0.326, 0.7) for x in range(-10, 11)], 0.09, lines, False)
    w = disc(0, 0, 0, 0.8, 0.5, m(INK, 0.5), 0.1, 40)
    w.matrix_world = Matrix.Translation((0, 2.4, 2.45)) @ Matrix.Rotation(rad(90), 4, "Y")
    tube([(0, 4.9, 0.7), (0, 6.0, 0.6), (0.7, 7.1, 0.5), (2.0, 7.7, 0.5)], 0.24, white)


for _n, _c in (("hint", None), ("hintleft", -1), ("hintright", 1)):
    THINGS[_n] = lambda c=_c: hint(c)


@thing
def speaker():
    box(0, 0, 0, 7.4, 6.4, 11.4, m(VIO, 0.35), 0.7)
    panel(0, -3.15, 0.45, 6.6, 10.5, 0.1, m("#4b2f96", 0.5), 0.5, 0.03)
    for z, r in ((3.7, 2.55), (8.7, 1.45)):
        disc(0, -3.2, z, r, 0.4, m("#cdbcff", 0.3, 0.2), 0.15)
        disc(0, -3.5, z, r * 0.8, 0.14, m(INK, 0.6, 0, 0.1), 0.04)
        ball(0, -3.55, z, r * 0.36, m(SUN), sy=0.6)
    for r in (2.2, 3.9, 5.6):
        for sx in (1,):
            tube(arc(3.2, -1.0, 7.6, r, -36, 36), 0.34, m(TOM))


@thing
def cupboard():
    w = m(WOOD, 0.45, 0, 0.3)
    box(0, 0, 1.0, 12, 6, 10.4, w, 0.25)
    box(0, 0, 11.2, 12.8, 6.7, 0.7, m(WOOD2, 0.45, 0, 0.3), 0.18)
    for x in (-5, 5):
        for y in (-2.2, 2.2):
            box(x, y, 0, 0.9, 0.9, 1.2, m(WOOD2), 0.1)
    for sx in (-1, 1):
        panel(sx * 2.92, -3.0, 1.45, 5.5, 9.4, 0.3, m("#d98a50", 0.45, 0, 0.3), 0.25, 0.08)
        panel(sx * 2.92, -3.26, 2.3, 4.0, 7.7, 0.12, w, 0.2, 0.05)
        ball(sx * 0.62, -3.6, 6.2, 0.4, m(SUN, 0.25, 0.4))


@thing
def server():
    box(0, 0, 0, 8.6, 7.4, 12, m(INK, 0.35, 0.2), 0.5)
    for i in range(4):
        z = 0.75 + i * 2.75
        panel(0, -3.65, z, 7.6, 2.3, 0.25, m(LIL, 0.4), 0.3, 0.07)
        disc(-2.95, -3.88, z + 1.15, 0.34, 0.12, m("#3be0a4", 0.2, 0, 0.5, 1.2), 0.04, 24)
        disc(-1.95, -3.88, z + 1.15, 0.34, 0.12, m(SUN if i % 2 else "#3be0a4", 0.2, 0, 0.5, 1.0), 0.04, 24)
        for k in range(6):
            box(-0.7 + k * 0.72, -3.92, z + 0.55, 0.34, 0.1, 1.2, m("#5a478f"), 0.05)


def router_body(lights=(TEAL, TEAL, TEAL)):
    box(0, 0, 0.2, 10, 5.6, 2.3, m(INK, 0.32, 0.1, 0.6), 0.5)
    for x in (-3.6, 3.6):
        cyl(x, 0, 0, 0.5, 0.3, m("#0e0820"), 0, 20)
        with group() as g:
            cyl(0, 0, 0, 0.33, 5.4, m(INK), 0.1, 24)
            ball(0, 0, 0, 0.6, m("#33225a"))
        g.put(move(x, 2.4, 2.2, lean=-9 if x < 0 else 9))
    for i, c in enumerate(lights):
        disc(-1.5 + i * 1.5, -2.76, 1.4, 0.36, 0.12, m(c, 0.2, 0, 0.5, 1.4 if c != "#5a4a80" else 0), 0.04, 28)


@thing
def wifi():
    router_body()
    for r in (2.4, 4.6, 6.8):
        tube(arc(0, 0.5, 4.6, r, 42, 138), 0.52, m(VIO))
    ball(0, 0.5, 4.7, 0.85, m(VIO))


@thing
def router():
    router_body()


@thing
def printer():
    box(0, 0, 0.2, 11.5, 7.6, 5.0, m(VIO, 0.35), 0.6)
    box(0, 0.4, 5.0, 10.4, 6.2, 0.7, m("#8a63e0", 0.35), 0.3)
    with group() as g:
        panel(0, 0, 0, 7.4, 5.2, 0.12, m(WHITE, 0.7, 0, 0), 0.1, 0.02)
    g.put(move(0, 2.2, 4.9, tip=-16))
    panel(0, -3.75, 1.2, 8.2, 1.2, 0.12, m(INK), 0.15, 0.03)
    slab(0, -5.6, 1.25, 7.2, 5.2, 0.1, m(WHITE, 0.7, 0, 0), 0.1, 0.02)
    slab(-0.6, -5.8, 1.35, 5.0, 0.4, 0.03, m(TOM), 0.1, 0)
    for k in range(3):
        slab(-0.2, -6.5 - k * 0.6, 1.35, 5.8, 0.24, 0.03, m(LIL), 0.1, 0)
    disc(4.3, -3.75, 4.2, 0.34, 0.12, m("#3be0a4", 0.2, 0, 0.5, 1.2), 0.04, 24)


@thing
def website():
    panel(0, 0, 0, 14, 11, 0.6, m(WHITE, 0.35), 0.8, 0.14)
    panel(0, -0.55, 8.7, 13.4, 2.0, 0.14, m(INK), 0.6, 0.05)
    for i, c in enumerate((TOM, SUN, "#5fd0ac")):
        ball(-5.9 + i * 0.95, -0.7, 9.7, 0.32, m(c), sy=0.5)
    panel(1.3, -0.66, 9.15, 9.2, 1.1, 0.12, m(LIL), 0.5, 0.05)
    for i, w in enumerate((5.6, 5.0, 5.6, 3.6)):
        panel(-6.0 + w / 2, -0.57, 7.0 - i * 1.25, w, 0.62, 0.12, m(VIO if not i else "#cdbff0"), 0.3, 0.04)
    panel(3.35, -0.57, 2.9, 5.6, 4.9, 0.16, m("#6cc7ea"), 0.4, 0.05)
    ball(4.7, -0.76, 6.5, 0.6, m(SUN), sy=0.3)
    shape(3.35, -0.7, 3.1, [(-2.6, 0), (2.6, 0), (2.6, 0.7), (1.2, 2.1), (0.2, 1.0), (-1.1, 2.4), (-2.6, 0.7)], 0.14, m(GREEN), 0.04)
    panel(-4.0, -0.57, 0.9, 3.8, 1.3, 0.3, m(TOM), 0.5, 0.1)


@thing
def list_():
    paper = [(-4.4, 0), (4.4, 0), (4.4, 9.0), (2.2, 11.2), (-4.4, 11.2)]
    with group() as g:
        shape(0, 0, 0, paper, 0.4, m(WHITE, 0.55, 0, 0.1), 0.1)
        shape(0, -0.36, 0, [(2.2, 11.1), (2.2, 9.0), (4.3, 9.0)], 0.16, m(LIL), 0.05)
        for i, w in enumerate((3.4, 4.6, 4.6, 3.8)):
            z = 8.3 - i * 2.1
            panel(-3.1, -0.38, z - 0.55, 1.1, 1.1, 0.16, m("#5fd0ac"), 0.28, 0.05)
            tube([(-3.4, -0.6, z), (-3.15, -0.6, z - 0.25), (-2.75, -0.6, z + 0.3)], 0.1, m(WHITE), False)
            panel(-1.9 + w / 2, -0.38, z - 0.32, w, 0.64, 0.12, m(VIO), 0.3, 0.04)
    g.put(move(tip=-8))


def envelope():
    paper = m(WHITE, 0.5, 0, 0.2)
    panel(0, 0, 0, 12.4, 8.4, 0.7, paper, 0.5, 0.14)
    shape(0, -0.62, 0, [(-6.0, 8.1), (0, 3.1), (6.0, 8.1)], 0.18, m("#e6dcff", 0.5, 0, 0.2), 0.06)
    tube([(-5.8, -0.8, 8.0), (0, -0.84, 3.1), (5.8, -0.8, 8.0)], 0.12, m(VIO), False)
    for sx in (-1, 1):
        tube([(sx * 5.8, -0.7, 0.4), (sx * 1.7, -0.7, 4.2)], 0.07, m("#cdbff0"), False)


@thing
def fine():
    envelope()
    disc(5.6, -0.9, 1.7, 2.7, 0.7, m(TEAL), 0.16)
    tube([(4.4, -1.75, 1.7), (5.3, -1.75, 0.8), (6.9, -1.75, 2.8)], 0.36, m(WHITE), False)
    for p in ((4.4, -1.75, 1.7), (5.3, -1.75, 0.8), (6.9, -1.75, 2.8)):
        ball(*p, 0.36, m(WHITE))


@thing
def fishy():
    envelope()
    shape(5.5, -0.9, -0.5, [(-3.1, 0), (3.1, 0), (0, 5.4)], 0.8, m(TOM), 0.35)
    tube([(5.5, -1.8, 1.9), (5.5, -1.8, 3.2)], 0.32, m(WHITE))
    ball(5.5, -1.75, 0.85, 0.38, m(WHITE))


def person(coat, skin, hair, happy=True, hat=False, front=True):
    """Somebody from the waist up."""
    turned(0, 0, 0, [(0, 0), (2.9, 0), (3.2, 0.5), (3.2, 2.4), (2.7, 3.8), (1.5, 4.7), (0.9, 4.9), (0, 4.9)], m(coat, 0.6, 0, 0.1))
    cyl(0, 0, 4.4, 0.85, 1.3, m(skin, 0.6, 0, 0.1), 0.05, 32)
    ball(0, 0, 7.2, 2.05, m(skin, 0.55, 0, 0.1), 0.95, 0.95, 1.08)
    for sx in (-1, 1):
        ball(sx * 1.95, 0, 7.1, 0.42, m(skin, 0.55, 0, 0.1), 0.6)
        ball(sx * 0.72, -1.82, 7.35, 0.21, m("#150c26", 0.2, 0, 1), sy=0.5)
    if happy:
        on = lambda x, z: (x, -1.95 * math.sqrt(1 - (x / 1.95) ** 2 - ((z - 7.2) / 2.214) ** 2) - 0.02, z)
        tube([on(x, z) for x, _, z in arc(0, 0, 6.85, 0.72, 208, 332)], 0.09, m("#7a2f22"), False)
    if hat:
        turned(0, 0.1, 8.0, [(0, 0), (1.95, 0), (1.95, 1.4), (2.0, 1.45), (0, 1.45)], m(WHITE, 0.7, 0, 0))
        blend([ball(0.9 * math.cos(a), 0.1 + 0.9 * math.sin(a), 10.0, 1.35, m(WHITE, 0.7, 0, 0)) for a in (0, 1.26, 2.5, 3.77, 5.0)] + [ball(0, 0.1, 10.4, 1.4, m(WHITE, 0.7, 0, 0))], 0.16)
    else:
        ball(0, 0.35, 7.75, 2.15, m(hair, 0.7, 0, 0.1), 1.0, 0.98, 0.98)
        o = got()[0]
        for v in o.data.vertices:                                     # comb it back off the face
            if v.co.y < -0.5 and v.co.z < 8.45:
                v.co.y = -0.5
            if v.co.z < 6.4:
                v.co.z = 6.4


@thing
def owner():
    person(TOM, SKIN, INK)


@thing
def manager():
    with group() as g:
        person(INK, SKIN2, "#6b3f1e")
        shape(0, -2.55, 2.0, [(-1.0, 2.3), (1.0, 2.3), (0, 0)], 0.5, m(WHITE), 0.05)
        shape(0, -2.95, 2.3, [(-0.28, 1.9), (0.28, 1.9), (0.42, 0.4), (0, -0.2), (-0.42, 0.4)], 0.2, m(TOM), 0.04)
    g.put(move(0, 2.4, 2.6))
    box(0, -1.4, 0, 15, 5, 5.2, m(WOOD, 0.45, 0, 0.3), 0.3)
    box(0, -1.4, 5.0, 16, 5.8, 0.6, m(WOOD2, 0.45, 0, 0.3), 0.2)
    panel(0, -3.88, 1.0, 7, 2.8, 0.14, m(SUN), 0.4, 0.05)
    words("OS", 0, -4.05, 2.4, 2.0, m(INK))
    turned(4.9, -2.2, 5.6, [(0, 0), (1.5, 0), (1.5, 0.22), (1.3, 0.3), (1.2, 0.8), (0.7, 1.35), (0, 1.5)], m("#f2bd3d", 0.2, 1.0))
    ball(4.9, -2.2, 7.25, 0.24, m(INK))


@thing
def cable():
    """The internet: the world, with a cable plugged in."""
    ball(0, 0, 6.2, 5.2, m("#6cc7ea", 0.3, 0, 0.7))
    line = m(WHITE, 0.4)
    for a in (0, 45, 90, 135):
        pts = [(5.24 * math.cos(rad(t)) * math.cos(rad(a)), 5.24 * math.cos(rad(t)) * math.sin(rad(a)), 6.2 + 5.24 * math.sin(rad(t))) for t in range(0, 361, 10)]
        tube(pts, 0.13, line, False)
    for lat in (-38, 0, 38):
        r = 5.24 * math.cos(rad(lat))
        tube([(r * math.cos(rad(t)), r * math.sin(rad(t)), 6.2 + 5.24 * math.sin(rad(lat))) for t in range(0, 361, 10)], 0.13, line, False)
    tube([(-11.5, -3, 0.5), (-9.0, -4.6, 0.5), (-6.5, -3.0, 0.6), (-5.6, -3.0, 2.6), (-5.2, -2.6, 4.0)], 0.45, m(INK))
    with group() as g:
        box(0, 0, 0, 2.2, 1.9, 2.6, m(TOM), 0.4)
        box(0, 0, 2.5, 1.5, 1.2, 0.6, m("#f2bd3d", 0.22, 1.0), 0.1)
    g.put(move(-5.2, -2.6, 3.6, lean=38))


# ---- what a phone replaced
@thing
def camera_():
    box(0, 0, 0, 11, 4.4, 7.4, m(INK, 0.4), 0.7)
    box(-0.4, 0, 7.0, 4.6, 3.4, 1.7, m("#33225a", 0.4), 0.5)
    box(0, 0, 1.4, 11.15, 4.55, 3.6, m(VIO, 0.6), 0.6)
    disc(0, -2.1, 3.6, 3.1, 1.0, m("#e6e1f5", 0.25, 0.7), 0.16)
    disc(0, -3.0, 3.6, 2.6, 1.0, m("#150c26", 0.3), 0.14)
    ball(0, -3.7, 3.6, 2.0, m("#4b8fd0", 0.05, 0.1, 1), sy=0.32)
    ball(-0.7, -4.2, 4.3, 0.42, m(WHITE, 0.2, 0, 1, 0.5), sy=0.3)
    cyl(3.7, 0, 7.3, 0.85, 0.7, m(TOM), 0.12, 32)
    panel(3.7, -2.2, 5.5, 1.9, 1.1, 0.14, m(SUN, 0.2, 0, 1, 0.3), 0.2, 0.04)


@thing
def maps():
    for i, c in enumerate(("#bfeeda", "#e9fbf2", "#bfeeda", "#e9fbf2")):
        with group() as g:
            slab(1.6, 0, 0, 3.2, 8.6, 0.12, m(c, 0.7, 0, 0), 0.06, 0.02)
        a = 12 if i % 2 == 0 else -12
        g.put(Matrix.Translation(((i - 2) * 3.13, 0, 0.1 if i % 2 == 0 else 0.77)) @ Matrix.Rotation(rad(-a), 4, "Y"))
    tube([(-5.6, -3.0, 0.75), (-3.1, -1.4, 1.02), (-0.4, -2.0, 0.42), (1.6, 0.2, 0.8), (3.0, 1.0, 1.0)], 0.2, m(SUN))
    tube([(-5.8, 2.6, 0.7), (-3.1, 1.9, 1.0), (0, 2.8, 0.36)], 0.26, m("#6cc7ea"))
    turned(1.6, 0.2, 0.7, [(0, 0), (0.25, 0.5), (2.0, 4.3), (2.15, 5.2), (1.7, 6.6), (0.9, 7.2), (0, 7.35)], m(TOM, 0.25, 0, 0.8), soft=True)
    ball(1.6, -1.35, 6.0, 1.0, m(WHITE), sy=0.7)


@thing
def clock():
    disc(0, 1.2, 5.0, 4.7, 2.6, m(TOM), 0.35)
    disc(0, -1.3, 5.0, 4.0, 0.2, m(WHITE), 0.05)
    for a in range(0, 360, 30):
        s = 0.22 if a % 90 else 0.36
        ball(3.3 * math.cos(rad(a)), -1.5, 5.0 + 3.3 * math.sin(rad(a)), s, m(VIO), sy=0.4)
    tube([(0, -1.65, 5.0), (0, -1.65, 7.6)], 0.24, m(INK))
    tube([(0, -1.7, 5.0), (1.6, -1.7, 4.1)], 0.28, m(INK))
    ball(0, -1.75, 5.0, 0.42, m(SUN), sy=0.6)
    for sx in (-1, 1):
        with group() as g:
            cyl(0, 0, -0.05, 1.9, 0.1, m("#f2bd3d", 0.22, 0.9), 0)
            turned(0, 0, 0, [(1.9, 0), (1.75, 0.7), (1.1, 1.35), (0, 1.6)], m("#f2bd3d", 0.22, 0.9), soft=True)
        g.put(move(sx * 3.0, -0.1, 8.8, lean=sx * 32))
        tube([(sx * 2.6, 0, 1.3), (sx * 3.6, 0, 0.2)], 0.4, m(INK))
    tube([(-0.9, -0.1, 9.6), (-0.9, -0.1, 11.2), (0.9, -0.1, 11.2), (0.9, -0.1, 9.6)], 0.22, m(INK))


@thing
def torch():
    with group() as g:
        turned(0, 0, 0, [(0, 0), (1.5, 0), (1.6, 0.2), (1.6, 6.6), (2.7, 8.6), (2.8, 8.8), (2.8, 10.0), (2.5, 10.1), (2.4, 9.4), (0, 9.4)], m(VIO, 0.3, 0.1, 0.7))
        for z in (1.0, 1.8, 2.6):
            turned(0, 0, z, [(1.55, 0), (1.72, 0.1), (1.72, 0.35), (1.55, 0.45)], m(INK))
        cyl(0, 0, 9.35, 2.4, 0.2, m("#fff3c4", 0.2, 0, 1, 2.2), 0.02)
        box(0, -1.65, 4.6, 0.9, 0.35, 1.3, m(TOM), 0.15)
        turned(0, 0, 10.3, [(2.4, 0), (4.6, 5.2), (0, 5.2), (0, 0)], beam())
    g.put(move(2.6, 0, 1.6, lean=-66))


def beam():
    b = mat("#ffe37a", 0.9, 0.0, 0.0, 0.7)
    b.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.35
    return b


@thing
def messages():
    shape(0, 0, 4.9, rounded(11.5, 7.4, 2.0), 1.6, m(TOM), 0.4)
    shape(0, 0, 0, [(-3.6, 2.2), (-0.6, 2.2), (-4.1, -0.6)], 1.6, m(TOM), 0.3)
    for i, w in enumerate((7.2, 7.2, 4.4)):
        panel(-3.6 + w / 2, -1.52, 6.25 - i * 1.6, w, 0.8, 0.2, m(WHITE), 0.38, 0.07)


@thing
def calculator():
    with group() as g:
        panel(0, 0, 0, 7.6, 11, 1.2, m(INK, 0.35), 0.9, 0.2)
        panel(0, -1.12, 8.0, 6.3, 2.1, 0.14, m("#cfeee0", 0.3, 0, 0.6, 0.2), 0.3, 0.04)
        words("42", 1.9, -1.3, 9.05, 1.6, m(INK))
        for r in range(4):
            for c in range(4):
                k = m(TOM if c == 3 and r == 3 else SUN if c == 3 else LIL if r == 0 else WHITE)
                panel(-2.42 + c * 1.62, -1.12, 5.95 - r * 1.75, 1.3, 1.4, 0.35, k, 0.35, 0.1)
    g.put(move(tip=-13))


# ---- the pointer games
@thing
def star():
    pts = []
    for i in range(10):
        r = 5.6 if i % 2 == 0 else 2.75
        pts.append((r * math.sin(rad(36 * i)), r * math.cos(rad(36 * i))))
    o = blend([shape(0, 1.0, 5.2, pts, 2.1, m(SUN, 0.25, 0, 0.8, 0.12), 0)], 0.13)
    o.modifiers["s"].iterations = 34
    for sx in (-1, 1):
        ball(sx * 1.05, -1.02, 5.6, 0.36, m(INK, 0.15, 0, 1), sy=0.5)
    tube(arc(0, -1.05, 5.0, 0.85, 205, 335), 0.13, m(INK))


def balloon(c):
    ball(0, 0, 11.6, 4.3, m(c, 0.14, 0, 1), 0.98, 0.98, 1.16)
    o = got()[0]
    for v in o.data.vertices:                                          # narrower towards the knot
        if v.co.z < 11.6:
            k = 1 - 0.32 * ((11.6 - v.co.z) / 5.0) ** 2
            v.co.x, v.co.y = v.co.x * k, v.co.y * k
    turned(0, 0, 5.75, [(0, 1.0), (0.3, 0.9), (0.35, 0.5), (0.75, 0), (0, 0.1)], m(c, 0.14, 0, 1), 32)
    tube([(0, 0, 5.8), (0.5, 0, 4.2), (-0.5, 0, 2.4), (0.3, 0, 0.4)], 0.09, m(WHITE))
    ball(-1.7, -3.2, 13.6, 0.75, m(WHITE, 0.2, 0, 1, 0.4), 0.7, 0.3, 1.2)


for _n, _c in (("balloon0", TOM), ("balloon1", "#5fd0ac"), ("balloon2", SUN), ("balloon3", "#b79cff")):
    THINGS[_n] = lambda c=_c: balloon(c)


@thing
def giftbox():
    box(0, 0, 0, 9, 9, 6.6, m(TOM, 0.35), 0.25)
    o, inside = got()[0], box(0, 0, 0.6, 8.2, 8.2, 8, m("#a83a26", 0.7), 0)
    cut(o, inside)
    box(0, -4.45, 0.02, 1.7, 0.25, 6.5, m(WHITE, 0.4), 0.05)
    for sx in (-1, 1):
        box(sx * 4.45, 0, 0.02, 0.25, 1.7, 6.5, m(WHITE, 0.4), 0.05)


@thing
def giftlid():
    box(0, 0, 6.2, 9.8, 9.8, 1.8, m(SUN, 0.3), 0.25)
    box(0, 0, 6.24, 1.7, 9.95, 1.85, m(WHITE, 0.4), 0.08)
    box(0, 0, 6.24, 9.95, 1.7, 1.85, m(WHITE, 0.4), 0.08)
    for sx in (-1, 1):
        tube([(0, 0, 8.2), (sx * 1.7, 0, 10.1), (sx * 3.6, 0, 10.3), (sx * 3.7, 0, 8.9), (sx * 1.6, 0, 8.3), (0, 0, 8.2)], 0.42, m(WHITE, 0.4))
    ball(0, 0, 8.4, 0.75, m(WHITE, 0.4))


@thing
def treat0():
    ball(0, 0, 6.0, 3.5, m("#38b6a6", 0.2, 0, 0.9))
    for lat in (-24, 0, 24):
        r = 3.53 * math.cos(rad(lat))
        tube([(r * math.cos(rad(t)), r * math.sin(rad(t)), 6.0 + 3.53 * math.sin(rad(lat))) for t in range(0, 361, 8)], 0.24 if lat else 0.4, m(WHITE, 0.3), False)


@thing
def treat1():
    turned(0, 0, 2.6, [(0, 0), (2.2, 0), (3.0, 3.0), (0, 3.0)], m("#b98a5e", 0.6))
    turned(0, 0, 5.5, [(3.2, 0), (3.5, 0.7), (2.9, 1.5), (2.75, 2.0), (2.3, 2.7), (1.7, 3.05), (1.2, 3.6), (0, 3.95)], m("#ffb3a3", 0.35), soft=True)
    cyl(0, 0, 9.2, 0.24, 2.0, m(VIO), 0.03, 24)
    turned(0, 0, 11.3, [(0, 0), (0.36, 0.3), (0.3, 0.8), (0, 1.5)], m(SUN, glow=2), 24)
    for i in range(9):
        a, z = i * 2.4, 6.6 + (i % 3) * 0.9
        r = 3.1 - (z - 6.2) * 0.72
        ball(r * math.cos(a), r * math.sin(a), z, 0.2, m((VIO, SUN, "#5fd0ac")[i % 3]))


@thing
def treat2():
    y = m(SUN, 0.3)
    blend([ball(0.6, 0, 5.2, 3.0, y, 1.2, 0.95, 0.8), ball(-1.8, -0.6, 8.3, 1.9, y), ball(3.6, 0.2, 6.6, 0.9, y, 1.2)], 0.14)
    o = turned(0, 0, 0, [(0, 0), (0.85, 0.1), (0.55, 0.9), (0, 1.35)], m(TOM), 24)
    o.matrix_world = move(-2.35, -2.2, 8.1, turn=12, tip=90) @ Matrix.Diagonal((1.2, 0.55, 1, 1))
    for sx in (-1, 1):
        ball(-1.95 + sx * 0.85, -2.2, 8.95, 0.25, m("#150c26", 0.1, 0, 1), sy=0.5)


@thing
def apple():
    ball(0, 0, 4.0, 4.0, m(TOM, 0.18, 0, 1), 1.06, 1.06, 0.98)
    for v in got()[0].data.vertices:                                   # dimples at the top and the bottom
        r = math.hypot(v.co.x, v.co.y)
        v.co.z -= math.copysign(1.25 * math.exp(-(r / 1.35) ** 2), v.co.z - 4.0)
        if v.co.z < 4:
            v.co.x, v.co.y = v.co.x * (1 - 0.05 * (4 - v.co.z)), v.co.y * (1 - 0.05 * (4 - v.co.z))
    tube([(0, 0, 6.6), (0.1, 0, 7.8), (0.6, 0, 9.0)], 0.24, m(WOOD2))
    leaf(0.25, 0, 7.9, 3.0, 20)


def leaf(x, y, z, n, tilt, c=GREEN):
    pts = [(n * t / 12, 0.3 * n * math.sin(math.pi * t / 12)) for t in range(13)] + [(n * t / 12, -0.3 * n * math.sin(math.pi * t / 12)) for t in range(11, 0, -1)]
    o = poly(0, 0, 0, pts if area(pts) > 0 else pts[::-1], 0.18, m(c, 0.4), 0.06)
    o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(-tilt), 4, "Y") @ Matrix.Rotation(rad(35), 4, "X")


@thing
def basket():
    straw, dark = m("#d08a4c", 0.6, 0, 0.1), m(WOOD2, 0.6, 0, 0.1)
    turned(0, 0, 0, [(0, 0), (5.4, 0), (7.0, 6.0), (6.5, 6.0), (5.1, 0.6), (0, 0.6)], straw)
    for k in range(5):
        z = 0.5 + k * 1.15
        r = 5.5 + 1.55 * z / 6
        tube([(r * math.cos(rad(t)), r * math.sin(rad(t)), z + 0.14 * math.sin(rad(t * 12 + 180 * (k % 2)))) for t in range(0, 361, 5)], 0.32, dark if k % 2 else straw, False)
    tube([(7.0 * math.cos(rad(t)), 7.0 * math.sin(rad(t)), 6.0) for t in range(0, 361, 6)], 0.55, dark, False)
    tube([(-6.7, 0, 5.8), (-6.0, 0, 10.2), (0, 0, 13.4), (6.0, 0, 10.2), (6.7, 0, 5.8)], 0.5, dark)


@thing
def flower():
    turned(0, 0, 0, [(0, 0), (2.4, 0), (3.2, 4.0), (3.6, 4.0), (3.6, 5.0), (3.1, 5.0), (3.0, 4.5), (0, 4.5)], m(VIO, 0.35))
    tube([(0, 0, 4.4), (0.4, 0, 8.0), (0, 0, 12.6)], 0.36, m("#4fbf9a"))
    leaf(0.3, 0, 7.4, 4.4, 28, "#4fbf9a")
    leaf(-0.1, 0, 6.4, 4.2, 152, "#4fbf9a")
    for a in range(0, 360, 60):
        o = ball(0, 0, 0, 1, m("#ff9c86", 0.4), 1.55, 0.6, 2.5)
        o.matrix_world = Matrix.Translation((0, -0.2, 13.6)) @ Matrix.Rotation(rad(a), 4, "Y") @ Matrix.Translation((0, 0, 2.6))
    ball(0, -0.6, 13.6, 1.75, m(SUN, 0.4), sy=0.7)
    for sx in (-1, 1):
        ball(sx * 0.6, -1.8, 13.95, 0.2, m(INK, 0.15, 0, 1), sy=0.5)
    tube(arc(0, -1.86, 13.5, 0.5, 205, 335), 0.08, m(INK))


# ---- bigger scenes
def sign(lit):
    cyl(0, 0.6, 0, 0.75, 9, m(INK, 0.4, 0.3), 0.05)
    turned(0, 0.6, 0, [(0, 0), (2.6, 0), (2.4, 0.5), (0.9, 0.9), (0, 0.9)], m(INK))
    panel(0, 0.9, 8.2, 14, 12.4, 1.5, m(INK, 0.35, 0.1), 1.5, 0.25)
    panel(0, -0.55, 9.2, 12, 10.4, 0.16, m(SUN, 0.35, 0, 0.6, 0.55) if lit else m("#3a2a5c", 0.3), 0.8, 0.04)
    face(0, -0.72, 14.6, 2.0, m(INK) if lit else m("#7f6fa8"), lit)


def robot(mood):
    slab(0, 0, 0, 26, 11, 1.1, m(WOOD, 0.45, 0, 0.3), 1.0, 0.2)
    body, head = m(VIO, 0.3, 0.05, 0.7), m("#cdbcff", 0.3, 0.05, 0.7)
    x, z = -5.2, 1.1
    box(x, 0.6, z, 9.2, 7.4, 9.6, body, 1.3)
    panel(x, -3.05, z + 4.2, 5.6, 3.6, 0.2, m(WHITE), 0.5, 0.05)
    for i, c in enumerate((TOM, SUN, "#5fd0ac")):
        disc(x - 1.6 + i * 1.6, -3.22, z + 6.0, 0.52, 0.25, m(c, 0.25, 0, 0.8, 0.2), 0.08, 32)
    cyl(x, 0.6, z + 9.3, 1.5, 1.2, m(INK), 0.1, 40)
    box(x, 0.6, z + 10.2, 9.6, 7.2, 7.0, head, 1.6)
    panel(x, -2.9, z + 11.4, 7.6, 4.7, 0.2, m("#150c26", 0.15, 0, 1), 1.2, 0.05)
    eye = m(SUN, 0.3, 0, 0.5, 1.4)
    for sx in (-1, 1):
        ball(x + sx * 1.7, -3.15, z + 14.3, 0.72, eye, 1, 0.35, 1.15 if mood != "flood" else 1.45)
        o = cyl(0, 0, 0, 1.2, 0.9, m(TOM), 0.15, 40)
        o.matrix_world = Matrix.Translation((x + sx * 5.0, 0.6, z + 13.6)) @ Matrix.Rotation(rad(90), 4, "Y")
    if mood == "good":
        tube(arc(x, -3.2, z + 13.4, 1.5, 208, 332), 0.2, eye)
    elif mood == "flood":
        turned(x, -3.2, z + 12.4, [(0, 0), (0.7, 0), (0.7, 0.05), (0, 0.05)], eye, 32)
        got()[0].matrix_world = Matrix.Translation((x, -3.15, z + 12.5)) @ Matrix.Rotation(rad(90), 4, "X")
    else:
        tube([(x - 1.2, -3.2, z + 12.5), (x + 1.2, -3.2, z + 12.5)], 0.2, eye)
    cyl(x, 0.6, z + 17.0, 0.18, 2.2, m(INK), 0, 20)
    ball(x, 0.6, z + 19.5, 0.8, m(TOM, 0.2, 0, 0.9, 0.3))
    # its arm, and what it is holding over the cup
    tube([(x + 4.4, 0.2, z + 6.6), (x + 7.0, -0.4, z + 8.6), (x + 10.2, -0.8, z + 8.2 if mood != "good" else z + 5.4)], 0.95, body)
    ball(x + 10.4, -0.8, z + 8.1 if mood != "good" else z + 5.3, 1.25, head)
    cx = 7.6
    tea = m("#c07a35", 0.12, 0, 1)
    turned(cx, -0.6, z, [(0, 0), (2.1, 0), (2.5, 0.4), (2.8, 4.6), (2.5, 4.6), (2.2, 0.7), (0, 0.7)], m(WHITE, 0.25, 0, 0.8))
    tube([(cx + 2.6, -0.6, z + 3.8), (cx + 4.6, -0.6, z + 3.4), (cx + 4.2, -0.6, z + 1.5), (cx + 2.4, -0.6, z + 1.0)], 0.38, m(WHITE, 0.25, 0, 0.8))
    if mood == "good":
        cyl(cx, -0.6, z + 3.7, 2.5, 0.3, tea, 0)
        tube([(cx - 0.6, -2.6, z + 4.4), (cx - 0.9, -3.45, z + 4.3), (cx - 1.0, -3.6, z + 3.0)], 0.05, m(WHITE))
        panel(cx - 1.0, -3.5, z + 1.7, 1.2, 1.4, 0.12, m(TOM), 0.2, 0.03)
        for sx in (-0.9, 0.9):
            tube([(cx + sx, -0.6, z + 5.6), (cx + sx - 0.5, -0.6, z + 6.7), (cx + sx + 0.5, -0.6, z + 7.8), (cx + sx, -0.6, z + 9.0)], 0.22, steam())
    if mood == "flood":
        cyl(cx, -0.6, z + 4.5, 2.75, 0.25, tea, 0.08)
        tube([(cx - 0.6, -0.7, z + 7.6), (cx - 0.3, -0.7, z + 6.0), (cx, -0.6, z + 4.5)], 0.42, tea)
        blend([ball(cx + 2.2 * math.cos(a), -0.6 + 2.0 * math.sin(a), z + 2.4, 1.0, tea, 0.8, 0.8, 2.6, z) for a in (0.4, 2.2, 3.6, 4.6, 5.6)]
              + [ball(cx - 0.6, -1.4, z, 3.2, tea, 1.7, 1.15, 0.16, z - 0.05), ball(cx + 2.6, -0.8, z, 2.4, tea, 1.2, 1.4, 0.18, z - 0.05), ball(cx - 4.2, -2.6, z, 1.5, tea, 1.3, 0.9, 0.2, z - 0.05)], 0.16)
        for sx, yy, r in ((-7.2, -3.6, 0.5), (4.7, -3.8, 0.6)):
            ball(cx + sx, yy, z, r, tea, 1.2, 1, 0.3, z)


def steam():
    s = mat("#ffffff", 0.9, 0.0, 0.0, 0.3)
    s.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.6
    return s


def house(state):
    """A house with its front off. state: ok, cable (pulled out) or box (switched off)."""
    slab(4, 0, -0.7, 66, 24, 0.7, m("#8be3c0", 0.8, 0, 0), 3, 0.2)
    inside, outside, roof = m("#f6f1ff", 0.7, 0, 0), m("#cdbcff", 0.5), m(TOM, 0.4)
    x, w, h = -10.5, 32, 15
    slab(x, 0, 0, w, 15, 0.5, m(WOOD, 0.5, 0, 0.3), 0.2, 0.08)
    gable = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + 8.6), (-w / 2, h)]
    shape(x, 7.6, 0.4, gable, 0.7, inside, 0.05)
    for sx in (-1, 1):
        box(x + sx * (w / 2 - 0.1), 0, 0.4, 0.8, 15, h + 0.2, outside, 0.08)
        o = box(0, 0, 0, math.hypot(w / 2, 8.6) + 2.2, 16.6, 0.9, roof, 0.25)
        a = math.degrees(math.atan2(8.6, w / 2))
        o.matrix_world = Matrix.Translation((x + sx * (w / 4 + 0.7), 0, h + 4.75)) @ Matrix.Rotation(rad(sx * a), 4, "Y")
    ridge = cyl(0, 0, 0, 0.55, 16.5, roof, 0.05, 32)
    ridge.matrix_world = Matrix.Translation((x, 0, h + 9.55)) @ Matrix.Rotation(rad(90), 4, "X")
    box(x + 9, 3.6, h + 5.0, 2.6, 2.6, 6.4, m("#b9a9dc"), 0.15)
    panel(x, 6.95, 9.6, 6.4, 5.2, 0.3, m(WHITE), 0.3, 0.08)
    panel(x, 6.7, 10.0, 5.6, 4.4, 0.1, m(SKY, 0.2, 0, 0.6, 0.4), 0.2, 0.02)
    box(x, 6.55, 10.0, 0.28, 0.1, 4.4, m(WHITE), 0.02)
    box(x, 6.5, 12.0, 5.6, 0.1, 0.28, m(WHITE), 0.02)
    # the desk with the laptop, the printer and the box
    for dx, ww in ((-9.3, 10.5), (1.2, 7.8), (10.4, 7.6)):
        box(x + dx, 1.5, 5.0, ww, 7.0, 0.6, m(WOOD2, 0.45, 0, 0.3), 0.15)
        for sx in (-1, 1):
            box(x + dx + sx * (ww / 2 - 0.5), 1.5, 0.4, 0.6, 5.6, 4.8, m(WOOD, 0.45, 0, 0.3), 0.1)
    for f, dx, s, y in ((laptop, -9.3, 0.62, 0.6), (printer, 1.2, 0.56, 1.8)):
        with group() as g:
            f()
        g.put(move(x + dx, y, 5.6, s=s))
    dead = "#5a4a80"
    with group() as g:
        router_body((TEAL, TEAL, TEAL) if state == "ok" else (TEAL, TOM, TEAL) if state == "cable" else (dead, dead, dead))
    g.put(move(x + 10.4, 1.2, 5.6, s=0.62))
    # out to the street
    wire, px = m(INK, 0.5), 22.5
    if state == "cable":
        tube([(x + 13.4, 1.2, 6.2), (x + 17.6, 0.8, 5.9), (x + 19.4, 0.2, 4.4)], 0.28, wire)
        with group() as g:
            box(0, 0, 0, 1.5, 1.3, 1.7, m(TOM), 0.25)
            box(0, 0, 1.6, 0.9, 0.7, 0.5, m("#f2bd3d", 0.22, 1.0), 0.06)
        g.put(move(x + 19.5, 0.1, 4.6, lean=160))
        tube([(px - 5.4, 0.4, 0.6), (px - 3.4, 0.8, 1.4), (px - 1.0, 1.2, 5.0), (px, 1.2, 8.2)], 0.28, wire)
        box(px - 6.2, 0.4, -0.02, 2.0, 1.6, 1.3, m(LIL), 0.25)
    else:
        tube([(x + 13.4, 1.2, 6.2), (x + 18.4, 1.2, 5.2), (px - 5.5, 1.2, 5.6), (px, 1.2, 8.6)], 0.28, wire)
    white = m(WHITE, 0.8, 0, 0)
    blend([ball(px + a, 1.6, b, r, white) for a, b, r in ((-4.6, 10.6, 3.2), (0, 12.4, 4.6), (4.6, 10.8, 3.5), (0, 9.4, 3.4), (-2.4, 9.2, 2.9), (2.6, 9.2, 3.0))], 0.3)
    leafy = m("#4fbf9a", 0.7, 0, 0)
    for tx, ty, s in ((32.0, 4.5, 1.0), (-30.6, 3.0, 0.8)):
        cyl(tx, ty, -0.1, 0.5 * s, 4.2 * s, m(WOOD2), 0.05, 24)
        ball(tx, ty, 6.2 * s, 2.7 * s, leafy, 1, 1, 1.15)


HOUSE_POINTS = {"laptop": (-19.8, -1, 11.0), "printer": (-9.3, -1, 10.0), "router": (-0.1, 0, 10.4), "cloud": (22.5, -3, 11.2)}


def kitchen():
    slab(0, 0, -0.6, 62, 20, 0.6, m("#efe6ff", 0.6, 0, 0.1), 2, 0.2)
    slab(18.5, 0, 0, 24, 19, 0.12, m("#d9cbfa", 0.5), 1.5, 0.03)
    for x, c, s, h in ((-26, TOM, SKIN3, INK), (-15.5, SUN, SKIN2, "#6b3f1e")):
        with group() as g:
            person(c, s, h)
        g.put(move(x, 2.6, 4.2, turn=22 if x < -20 else -22))
        box(x, 4.2, 0, 5, 1.0, 9.4, m(WOOD2), 0.3)
    turned(-20.8, -2.4, 0, [(0, 0), (2.6, 0), (2.4, 0.4), (0.6, 0.8), (0.6, 5.2), (6.4, 5.4), (6.6, 5.7), (6.6, 6.2), (0, 6.2)], m(WOOD, 0.45, 0, 0.3))
    for x, c in ((-23.4, "#5fd0ac"), (-18.2, TOM)):
        turned(x, -3.6, 6.2, [(0, 0), (1.2, 0), (2.0, 0.35), (1.9, 0.4), (0, 0.2)], m(WHITE, 0.25))
        ball(x, -3.6, 6.5, 0.95, m(c), sz=0.7)
    with group() as g:                                                 # the waiter, with a tray
        person(INK, SKIN2, "#3b2412")
        shape(0, -2.55, 2.0, [(-1.1, 2.4), (1.1, 2.4), (0, -0.4)], 0.5, m(WHITE), 0.05)
        tube([(2.7, -0.4, 3.2), (4.4, -1.8, 2.6), (5.4, -2.6, 4.2)], 0.72, m(INK, 0.6, 0, 0.1))
        ball(5.4, -2.6, 4.5, 0.75, m(SKIN2, 0.6, 0, 0.1))
        turned(5.6, -2.8, 5.0, [(0, 0), (3.1, 0), (3.3, 0.3), (0, 0.25)], m("#e6e1f5", 0.25, 0.7))
        turned(5.6, -2.8, 5.3, [(2.2, 0), (2.1, 0.9), (1.2, 1.9), (0, 2.2)], m("#f1edfb", 0.2, 0.6))
        ball(5.6, -2.8, 7.75, 0.32, m("#f2bd3d", 0.2, 1))
        cyl(0, 0, -4.4, 2.4, 4.6, m(INK, 0.6, 0, 0.1), 0.2)
    g.put(move(-1.5, 0, 4.4))
    box(7.4, 3.4, 0, 1.1, 11, 13.4, m("#cdbcff"), 0.3)
    with group() as g:                                                 # the chef
        person(WHITE, SKIN, INK, hat=True)
        for k in range(3):
            for sx in (-1, 1):
                ball(sx * 0.8, -3.0 + 0.12 * k, 1.2 + k, 0.2, m(INK))
        tube([(2.7, -0.4, 3.2), (4.6, -1.6, 2.6), (6.6, -2.0, 3.6)], 0.72, m(WHITE, 0.6, 0, 0.1))
        ball(6.8, -2.0, 3.7, 0.72, m(SKIN, 0.6, 0, 0.1))
        cyl(0, 0, -4.4, 2.4, 4.6, m("#e6dcff", 0.6, 0, 0.1), 0.2)
    g.put(move(13.8, 0.4, 4.4))
    box(23.4, -0.4, 0, 9.4, 7.4, 7.2, m(INK, 0.35, 0.2), 0.4)
    panel(23.4, -4.05, 1.2, 7.4, 4.0, 0.15, m("#ffb35a", 0.3, 0, 0.6, 0.7), 0.4, 0.04)
    for k in range(4):
        disc(20.4 + k * 2.0, -4.1, 6.3, 0.4, 0.3, m(TOM if k == 1 else LIL), 0.08, 28)
    turned(23.0, -0.6, 7.2, [(0, 0), (2.9, 0), (3.1, 0.3), (3.1, 2.8), (2.9, 2.8), (2.8, 2.2), (0, 2.2)], m(TOM, 0.25, 0.1, 0.8))
    tube([(20.0, -0.6, 9.4), (18.9, -0.6, 9.9)], 0.35, m(INK))
    for sx in (-1, 0.6):
        tube([(23 + sx, -0.6, 10.6), (22.6 + sx, -0.6, 11.6), (23.4 + sx, -0.6, 12.6), (23 + sx, -0.6, 13.6)], 0.24, steam())


KITCHEN_POINTS = {"apps": (-20.8, -10, 0), "os": (0, -10, 0), "kernel": (18.5, -10, 0)}


# ---- the living room
ROOM = {  # where each thing goes: across, back, up, size, turned
    "car": (-22.2, 15.0, 12.3, 0.62, 0), "phone": (-25.4, 1.0, 5.55, 0.40, 14), "card": (-19.6, 0.4, 5.55, 0.42, -10), "lamp": (-12.2, 3.4, 0.3, 0.98, 0),
    "cat": (-4.4, -0.4, 5.75, 0.72, 8), "tv": (10.8, 1.4, 6.55, 0.70, 0), "book": (20.2, 3.6, 17.9, 0.62, 0), "microwave": (20.6, 1.0, 9.6, 0.52, 0),
    "kettle": (27.9, 0.6, 9.6, 0.50, -28), "washer": (20.6, 0.4, 0.3, 0.655, 0)}


def room_shell():
    plank = ("#e8a26c", "#e39a62", "#ecaa77", "#e59d68")
    slab(0, 0, -1.2, 66, 17, 1.0, m("#8f5a34", 0.6, 0, 0.1), 0.8, 0.12)
    for i in range(8):
        box(0, -7.3 + i * 2.08, -0.25, 65.4, 2.02, 0.5, m(plank[i % 4], 0.42, 0, 0.35), 0.05)
    paint = m("#eee7fd", 0.8, 0, 0)
    back = panel(0, 8.6, -0.8, 66, 28.6, 1.0, paint, 0.8, 0)
    hole = panel(-21.4, 9.6, 11.4, 14.6, 10.4, 4, paint, 0.3, 0)
    cut(back, hole)
    for f in back.data.polygons:
        f.use_smooth = False
    box(0, 7.5, 0.2, 65.4, 0.35, 1.1, m(WHITE, 0.5), 0.08)
    # the window, and the street outside
    frame = m(WHITE, 0.45)
    for z, h in ((11.0, 0.8), (21.4, 0.8)):
        box(-21.4, 7.6, z, 16.2, 1.0, h, frame, 0.12)
    box(-21.4, 7.0, 10.7, 17.4, 2.4, 0.6, frame, 0.15)
    for x in (-28.9, -13.9):
        box(x, 7.6, 11.2, 0.86, 0.9, 10.6, frame, 0.12)
    box(-21.4, 7.7, 11.4, 0.5, 0.6, 10.2, frame, 0.08)
    panel(-22.9, 24, 7.6, 20.5, 14.6, 0.2, m("#a9e2f5", 0.9, 0, 0, 0.75), 0.1, 0)
    ball(-17.4, 23, 18.6, 1.3, m("#fff6cf", glow=2))
    for x, r in ((-29, 4.2), (-23, 5.2), (-17.2, 4.4)):
        ball(x, 21, 9.6, r, m("#7fd8b0", 0.9, 0, 0, 0.15), 0.95, 0.2, 1.0)
    box(-22.3, 15.5, 11.4, 18.4, 9, 0.6, m("#8a80a6", 0.9, 0, 0), 0)
    blend([ball(-27.4 + a, 22, 18.4 + b, r, m(WHITE, 0.9, 0, 0, 0.5)) for a, b, r in ((-1.4, 0, 1.0), (0, 0.5, 1.35), (1.5, 0, 1.0))], 0.16)
    # the side table
    box(-22.4, 0.8, 4.9, 13.2, 6.0, 0.65, m(WOOD, 0.4, 0, 0.35), 0.18)
    for x in (-28.1, -16.7):
        for y in (-1.6, 3.2):
            cyl(x, y, 0.2, 0.36, 4.8, m(WOOD2), 0.05, 24)
    # the rug and the sofa
    slab(-2.6, -2.6, 0.22, 25, 8.6, 0.22, m("#ffd9cf", 0.95, 0, 0), 3.4, 0.08)
    slab(-2.6, -2.6, 0.3, 22.6, 6.6, 0.2, m("#ffb3a3", 0.95, 0, 0), 2.6, 0.05)
    seat, dark, soft = m("#36b899", 0.7, 0, 0.05), m("#27a386", 0.7, 0, 0.05), m("#6fd6b8", 0.75, 0, 0.05)
    x = -3.0
    box(x, 4.6, 1.2, 13.8, 2.6, 9.4, dark, 0.9)
    box(x, 1.2, 1.2, 13.0, 6.6, 2.8, seat, 0.6)
    for sx in (-1, 1):
        box(x + sx * 2.7, 0.9, 3.8, 5.3, 6.0, 1.9, soft, 0.7)
        box(x + sx * 2.7, 3.4, 5.2, 5.2, 1.8, 4.6, soft, 0.8)
        box(x + sx * 6.7, 1.4, 1.2, 2.2, 7.4, 6.4, seat, 0.95)
        for y in (-1.4, 4.6):
            cyl(x + sx * 6.2, y, 0.2, 0.42, 1.2, m(INK), 0.05, 24)
    box(x + 4.0, 1.7, 5.6, 3.2, 1.4, 3.4, m(SUN, 0.8, 0, 0), 0.6)
    # the cabinet under the TV
    x = 10.8
    box(x, 1.4, 1.0, 11.4, 6.0, 5.2, m(WOOD, 0.42, 0, 0.35), 0.2)
    box(x, 1.4, 6.0, 12.2, 6.6, 0.6, m(WOOD2, 0.42, 0, 0.35), 0.18)
    for sx in (-1, 1):
        panel(x + sx * 2.8, -1.55, 1.4, 5.2, 4.3, 0.2, m("#d98a50", 0.42, 0, 0.35), 0.2, 0.06)
        ball(x + sx * 0.6, -1.95, 3.7, 0.28, m(SUN, 0.25, 0.4))
        for y in (-1, 3.8):
            cyl(x + sx * 5.0, y, 0.2, 0.34, 0.9, m(WOOD2), 0.03, 20)
    # the kitchen corner
    box(24.4, 1.0, 9.0, 15.4, 7.0, 0.65, m(INK, 0.3, 0.1, 0.6), 0.18)
    box(28.2, 1.2, 0.3, 7.0, 6.2, 8.7, m(LIL, 0.5), 0.2)
    panel(28.2, -1.85, 0.9, 6.0, 7.6, 0.2, m("#dccfff", 0.5), 0.3, 0.06)
    box(26.0, -2.3, 4.0, 0.3, 0.4, 1.8, m(INK), 0.1)
    # the shelf, with a plant on it
    box(24.4, 5.2, 17.3, 15.4, 4.8, 0.6, m(WOOD, 0.42, 0, 0.35), 0.16)
    for x in (19.4, 29.4):
        box(x, 6.6, 15.8, 0.5, 1.6, 1.6, m(WOOD2), 0.1)
    turned(28.4, 4.6, 17.9, [(0, 0), (1.0, 0), (1.5, 2.2), (1.2, 2.2), (0, 1.9)], m(TOM, 0.4))
    for a, t, n in ((0, 50, 3.2), (75, 68, 3.6), (150, 48, 3.0), (215, 62, 3.3), (290, 44, 2.9), (330, 80, 3.4)):
        o = None
        leaf(0, 0, 0, n, t, "#2f9f7d")
        o = got()[0]
        o.matrix_world = Matrix.Translation((28.4, 4.6, 19.7)) @ Matrix.Rotation(rad(a), 4, "Z") @ o.matrix_world


SCENES = {"sign-off": lambda: sign(False), "sign-on": lambda: sign(True), "robot-flat": lambda: robot("flat"), "robot-flood": lambda: robot("flood"), "robot-good": lambda: robot("good"),
          "house-ok": lambda: house("ok"), "house-cable": lambda: house("cable"), "house-box": lambda: house("box"), "kitchen": kitchen}


# ---- pictures
def fresh():
    global FONT
    bpy.ops.wm.read_factory_settings(use_empty=True)
    L.MADE.clear()
    L._mats.clear()
    f = OUT / "font.ttf"
    FONT = bpy.data.fonts.load(str(f)) if f.exists() else None


def make(name, f):
    L.into = name
    L.MADE[name] = []
    f()


def bounds(*names):
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for n in names for o in L.MADE[n] for c in o.bound_box]
    return pts, *(Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max))


def catcher(z=-0.02):
    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, z))
    bpy.context.object.is_shadow_catcher = True


def aim(pts, way, lens, size, room=1.12):
    """Stands the camera back along `way` until every point fits."""
    s = bpy.context.scene
    lo, hi = (Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max))
    mid, way = (lo + hi) / 2, Vector(way).normalized()
    cam = camera(mid + way * 40, mid, lens)
    for _ in range(6):
        bpy.context.view_layer.update()
        v = [world_to_camera_view(s, cam, p) for p in pts]
        x0, x1, y0, y1 = min(a.x for a in v), max(a.x for a in v), min(a.y for a in v), max(a.y for a in v)
        far = (cam.location - mid).length * max(x1 - x0, y1 - y0) * room
        right, up = cam.matrix_world.to_3x3() @ Vector((1, 0, 0)), cam.matrix_world.to_3x3() @ Vector((0, 1, 0))
        wide = 2 * (cam.location - mid).length * math.tan(cam.data.angle / 2)
        mid = mid + right * ((x0 + x1) / 2 - 0.5) * wide + up * ((y0 + y1) / 2 - 0.5) * wide * size[1] / size[0]
        cam.location = mid + way * far
    return cam, mid


def lights(mid, k):
    lamp(mid + Vector((-7, -5, 11)) * k, mid, 6 * k, 760 * k * k)
    lamp(mid + Vector((9, -7, 5)) * k, mid, 7 * k, 330 * k * k, "#fff1e4")
    lamp(mid + Vector((2, 9, 6)) * k, mid, 5 * k, 260 * k * k, "#e6dcff")


def icon(name, size, samples, way=(-0.42, -1, 0.42), shadow=True, wide=1.0, where=None):
    fresh()
    make(name, THINGS.get(name) or SCENES[name])
    dims = (size, round(size * wide))
    studio(dims, samples)
    if shadow:
        catcher()
    pts, lo, hi = bounds(name)
    if name in ("giftbox", "giftlid", "treat0", "treat1", "treat2"):      # these are laid over one another, so all from one place
        pts = [Vector((x, y, z)) for x in (-5, 5) for y in (-5, 5) for z in (0, 12.8)]
        lo, hi = Vector((-5, -5, 0)), Vector((5, 5, 12.8))
    cam, mid = aim(pts, way, 85, dims, 1.16 if shadow else 1.06)
    lights((lo + hi) / 2, (hi - lo).length / 10)
    if name.startswith("house"):
        lamp((-10.5, -5.5, 13.5), (-10.5, 5, 6), 16, 5200, "#fff6ea")
    shoot(OUT / f"{name}.png")
    if name == "giftbox":
        where = {"back": (-4.5, 4.5, 6.6), "left": (-4.5, -4.5, 6.6), "right": (4.5, -4.5, 6.6)}
    if where:
        s = bpy.context.scene
        bpy.context.view_layer.update()
        spots = {k: world_to_camera_view(s, cam, Vector(p)) for k, p in where.items()}
        (OUT / f"{name}.json").write_text(json.dumps({k: [round(v.x * dims[0], 1), round((1 - v.y) * dims[1], 1)] for k, v in spots.items()}))


def living_room(size, samples):
    fresh()
    make("shell", room_shell)
    for k, (x, y, z, s, turn) in ROOM.items():
        make(k, THINGS[k])
        put(L.MADE[k], move(x, y, z, turn, s=s))
    dims = (size, round(size * 0.5))
    studio(dims, samples)
    lamp((-26, -34, 46), (0, 0, 8), 26, 26000)
    lamp((40, -40, 26), (6, 0, 8), 30, 12000, "#fff1e4")
    lamp((-20.6, 17, 34), (-20.6, 16, 12), 14, 2600)
    pts, *_ = bounds("shell")
    pts = [p for p in pts if p.y < 10 and abs(p.x) < 34]
    aim(pts, (0.0, -1, 0.17), 70, dims, 1.035)
    floor = None
    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, -1.22))
    floor = bpy.context.object
    floor.is_shadow_catcher = True
    L.show("shell", *ROOM)
    shoot(OUT / "room.png")
    floor.hide_render = True
    s = bpy.context.scene
    for k in ROOM:                                                     # the same picture with a hole for everything else
        for n in L.MADE:
            for o in L.MADE[n]:
                o.is_holdout = n != k
        v = [world_to_camera_view(s, s.camera, p) for p in bounds(k)[0]]    # only render the corner of the picture that it is in
        s.render.use_border = True
        s.render.border_min_x, s.render.border_max_x = max(0, min(a.x for a in v) - 0.01), min(1, max(a.x for a in v) + 0.01)
        s.render.border_min_y, s.render.border_max_y = max(0, min(a.y for a in v) - 0.02), min(1, max(a.y for a in v) + 0.02)
        shoot(OUT / f"room-{k}.png")


def main():
    global OUT
    OUT = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    todo = sys.argv[2].split(",")
    size, samples = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (0, 0)
    for job in todo:
        kind, _, name = job.partition(":")
        if kind == "list":
            print(*THINGS, *SCENES)
        elif kind == "icon":
            floats = name.startswith(("hint", "star", "balloon", "gift", "treat", "apple", "basket", "flower"))
            icon(name, size or 460, samples or 40, (0, -0.45, 1) if name.startswith("hint") else (-0.16, -1, 0.3) if floats else (0.25, -1, 0.95) if name == "mouse" else (-0.42, -1, 0.42), not floats)
        elif kind == "scene":
            way, wide = {"kitchen": ((-0.08, -1, 0.34), 0.5), "house": ((-0.12, -1, 0.26), 0.52), "robot": ((-0.3, -1, 0.3), 1.0), "sign": ((-0.36, -1, 0.14), 1.2)}[name.split("-")[0]]
            icon(name, size or 1300, samples or 40, way, True, wide, HOUSE_POINTS if name.startswith("house") else KITCHEN_POINTS if name == "kitchen" else None)
        elif kind == "room":
            living_room(size or 2400, samples or 48)
        elif kind == "spin":
            fresh()
            make(name, THINGS[name])
            L.turntable(name, size or 480, samples or 24, OUT)
        print("done", job, flush=True)


if __name__ == "__main__":
    main()
