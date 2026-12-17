"""Pisang goreng: a whole banana in thick, ruffled batter, gently curved, about 12 cm long."""
import math

from mathutils import Vector

from lib.fried import batter, crust_material, finish, high_object, rounded_box, skirt

NAME = "pisang-goreng"
BUDGET = {"tris": 5000, "kb": 250}
SEED = 11
A, B, C = 0.060, 0.018, 0.0145
BEND = 0.085  # radius of the banana's curve, metres


def build():
    bm, p = rounded_box(90, n=2.3)
    for v in bm.verts:
        q = p[v.index]
        taper = 1 - 0.42 * abs(q.x) ** 2.6
        x, y, z = q.x * A, q.y * B * taper, q.z * C * taper
        if q.z < -0.55:
            z = -0.55 * C * taper + (z + 0.55 * C * taper) * 0.3
        t, r = x / BEND, BEND + y  # bend around a centre BEND behind the piece; thickness stays
        v.co = Vector((r * math.sin(t), r * math.cos(t) - BEND, z))
    skirt(bm, lambda v: v.co.z / C, (-0.55, 0.2), SEED, out=(0.0018, 0.007))
    batter(bm, SEED, lumps=0.0024, crisp=0.0009, blister=0.0008, blister_scale=230)
    high = high_object(NAME, bm)
    mat = crust_material(NAME + "-batter", "#C7801F", "#8A440F", "#56290A")
    return [finish(NAME, high, mat, 4900)], BUDGET
