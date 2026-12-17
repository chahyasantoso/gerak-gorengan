"""Shared helpers for the asset scripts: scene reset, colours, mesh building, nodes."""
import math
import os
import random

import bpy  # noqa: F401  (bmesh and mathutils only exist after bpy is imported)
import bmesh
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
BLENDER = os.path.join(ROOT, "blender")
MODELS = os.path.join(ROOT, "models")
SHEETS = os.path.join(BLENDER, "sheets")
LOOKS = os.path.join(BLENDER, "looks")
BUILD = os.path.join(BLENDER, ".build")  # scratch: bake images, raw exports (ignored by git)

for d in (MODELS, SHEETS, LOOKS, BUILD):
    os.makedirs(d, exist_ok=True)


def reset():
    """Start every asset from an empty factory scene, so no build leaks into the next."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = "METRIC"
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    return s


def seed(n):
    random.seed(n)
    return random.Random(n)


def srgb(hexstr):
    """'#C77A2A' -> linear RGBA, the space Blender's colour inputs use."""
    h = hexstr.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, 1.0)


def mesh_object(name, bm, collection=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (collection or bpy.context.scene.collection).objects.link(ob)
    return ob


def shade_smooth(ob):
    for p in ob.data.polygons:
        p.use_smooth = True


def select_only(*obs, active=None):
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active or (obs[0] if obs else None)


def tri_count(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    ob.evaluated_get(dg).to_mesh_clear()
    return n


def tube(bm, points, radius, sides=6, radius_fn=None):
    """A closed tube along points (list of Vector), added to bm. Returns its faces."""
    rings = []
    n = len(points)
    for i, p in enumerate(points):
        t = (points[min(i + 1, n - 1)] - points[max(i - 1, 0)]).normalized()
        a = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        u = t.cross(a).normalized()
        v = t.cross(u).normalized()
        r = radius * (radius_fn(i / (n - 1)) if radius_fn else 1.0)
        ring = []
        for k in range(sides):
            ang = 2 * math.pi * k / sides
            ring.append(bm.verts.new(p + (u * math.cos(ang) + v * math.sin(ang)) * r))
        rings.append(ring)
    faces = []
    for i in range(n - 1):
        for k in range(sides):
            a, b = rings[i][k], rings[i][(k + 1) % sides]
            c, d = rings[i + 1][(k + 1) % sides], rings[i + 1][k]
            faces.append(bm.faces.new((a, b, c, d)))
    faces.append(bm.faces.new(list(reversed(rings[0]))))
    faces.append(bm.faces.new(rings[-1]))
    return faces


# ---------- node helpers ----------

def node(nt, kind, loc=(0, 0), **props):
    n = nt.nodes.new(kind)
    n.location = loc
    for k, v in props.items():
        setattr(n, k, v)
    return n


def sock(n, ident, out=False):
    coll = n.outputs if out else n.inputs
    for s in coll:
        if s.identifier == ident:
            return s
    for s in coll:
        if s.name == ident and s.enabled:
            return s
    return coll[ident]


def link(nt, a, a_out, b, b_in):
    nt.links.new(sock(a, a_out, out=True), sock(b, b_in))


def new_material(name):
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    return m, nt, bsdf


def flat_material(name, hexcol, rough=0.5, coat=0.0, coat_rough=0.1):
    m, nt, b = new_material(name)
    b.inputs["Base Color"].default_value = srgb(hexcol)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = coat_rough
    return m
