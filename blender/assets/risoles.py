"""Risoles: a crepe roll, egg-washed and coated in breadcrumbs, about 10 cm long."""
from mathutils import Vector

from lib.fried import batter, crust_material, finish, high_object, rounded_box

NAME = "risoles"
BUDGET = {"tris": 4000, "kb": 200}
SEED = 31
A, B, C = 0.050, 0.0185, 0.0155


def build():
    bm, p = rounded_box(80, n=2.7)
    for v in bm.verts:
        q = p[v.index]
        pinch = 1 - 0.18 * max(0.0, abs(q.x) - 0.75) / 0.25
        z = q.z * C * pinch
        if q.z < -0.5:
            z = -0.5 * C + (z + 0.5 * C) * 0.35
        v.co = Vector((q.x * A, q.y * B * pinch, z))
    batter(bm, SEED, lumps=0.0007, crisp=0.0017, blister=0.0006, blister_scale=520)
    high = high_object(NAME, bm)
    mat = crust_material(NAME + "-crumb", "#C47D1F", "#8C4710", "#552808", rough=(0.58, 0.82),
                         noise_scale=90, bump=1.0, crumbs=0.9, bump_scale=700, ramp=(0.36, 0.64))
    return [finish(NAME, high, mat, 3950, tex=768, coat=(0.04, 0.3))], BUDGET
