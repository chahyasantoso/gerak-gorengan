"""Cireng: fried tapioca dough, pale and puffy with big blisters, lightly golden at the edges."""
from mathutils import Vector

from lib.fried import batter, crust_material, finish, high_object, outline_noise, rounded_box

NAME = "cireng"
BUDGET = {"tris": 4000, "kb": 200}
SEED = 23
A, B, C = 0.036, 0.027, 0.0125


def build():
    bm, p = rounded_box(80, n=2.4)
    for v in bm.verts:
        q = p[v.index]
        z = q.z * C
        if q.z < -0.45:
            z = -0.45 * C + (z + 0.45 * C) * 0.3
        if q.z > 0:
            z += 0.25 * C * q.z * (1 - q.x * q.x)
        v.co = Vector((q.x * A * (1 + 0.12 * q.y), q.y * B, z))  # a soft teardrop in plan
    outline_noise(bm, p, SEED, amount=0.08)
    batter(bm, SEED, lumps=0.0009, crisp=0.0003, blister=0.0013, blister_scale=140)
    high = high_object(NAME, bm)
    mat = crust_material(NAME + "-crust", "#EAD6A2", "#C9944A", "#A86F28", rough=(0.48, 0.72),
                         noise_scale=55, bump=0.3, ramp=(0.42, 0.62), edge_ramp=(0.515, 0.56))
    return [finish(NAME, high, mat, 3950, coat=(0.06, 0.3))], BUDGET
