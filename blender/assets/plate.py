"""Enamel plate (piring seng): white enamel with a blue rolled rim, 22 cm across.

A profile spun around the centre. Two flat materials, so no textures.
"""
import math

import bpy  # noqa: F401
import bmesh
import bpy
from mathutils import Matrix, Vector

from lib.common import flat_material, mesh_object, shade_smooth

NAME = "plate"
BUDGET = {"tris": 3000, "kb": 100}
STEPS = 48


def profile():
    top = []
    # flat well, then a soft curve up to the rim
    for r in (0.0, 0.025, 0.05, 0.066):
        top.append((r, 0.0040))
    for i in range(1, 9):
        t = i / 8
        r = 0.066 + 0.038 * t
        z = 0.0040 + 0.0155 * (t * t * (3 - 2 * t))
        top.append((r, z))
    # rolled bead at the edge
    cr, cz, br = 0.1062, 0.0198, 0.0023
    bead = []
    for i in range(7):
        a = math.radians(150 - i * 50)
        bead.append((cr + br * math.cos(a), cz + br * math.sin(a)))
    # underside, offset by the sheet thickness, back to the centre
    under = []
    for r, z in reversed(top[1:]):
        under.append((r - 0.0004, z - 0.0016))
    under.append((0.0, 0.0024))
    return top + bead + under


def build():
    pts = profile()
    bm = bmesh.new()
    verts = [bm.verts.new(Vector((r, 0, z))) for r, z in pts]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1),
                   angle=2 * math.pi, steps=STEPS, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = mesh_object(NAME, bm)
    ob.data.transform(Matrix.Translation((0, 0, -0.0024)))  # underside rests on z=0
    white = flat_material("enamel-white", "#F3F1EB", rough=0.16, coat=0.6, coat_rough=0.06)
    blue = flat_material("enamel-blue", "#23479A", rough=0.18, coat=0.6, coat_rough=0.06)
    ob.data.materials.append(white)
    ob.data.materials.append(blue)
    for p in ob.data.polygons:
        c = p.center
        if math.hypot(c.x, c.y) > 0.0985:
            p.material_index = 1
    shade_smooth(ob)
    return [ob], BUDGET
