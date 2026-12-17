"""Tempe mendoan: a thin, limp slab of tempe in pale batter with scallion, about 11 x 8 cm.
The soybeans show as soft bumps through the batter."""
import math

import bmesh
from mathutils import Vector, noise

from lib.common import flat_material, mesh_object, seed, shade_smooth, tube
from lib.fried import batter, crust_material, finish, high_object, outline_noise, rounded_box, surface_hit

NAME = "mendoan"
BUDGET = {"tris": 4000, "kb": 200}
SEED = 53
A, B, C = 0.055, 0.040, 0.0042


def scallion(high):
    rnd = seed(SEED)
    bm = bmesh.new()
    for _ in range(24):
        x, y = rnd.uniform(-A * 0.75, A * 0.75), rnd.uniform(-B * 0.7, B * 0.7)
        hit = surface_hit(high, x, y)
        if not hit:
            continue
        loc, nrm = hit
        a = rnd.uniform(0, 2 * math.pi)
        d = Vector((math.cos(a), math.sin(a), 0))
        d = (d - nrm * d.dot(nrm)).normalized()
        ln = rnd.uniform(0.006, 0.011)
        s = loc - d * ln / 2 - nrm * 0.0007
        tube(bm, [s, s + d * ln], 0.0013, 5)
    ob = mesh_object(NAME + "-scallion", bm)
    ob.data.materials.append(flat_material(NAME + "-scallion", "#3C7421", 0.4))
    shade_smooth(ob)
    return [ob]


def build():
    bm, p = rounded_box(90, n=5.0)
    noise.seed_set(SEED)
    for v in bm.verts:
        q = p[v.index]
        x, y = q.x * A, q.y * B
        # limp: the whole slab sags and wrinkles, both faces together
        wav = 0.0035 * noise.fractal(Vector((x, y, 0)) * 28 + Vector((2, 5, 1)), 1.0, 2.0, 3)
        sag = -0.004 * (q.x * q.x)
        z = q.z * C + wav + sag
        bean, _ = noise.voronoi(Vector((x, y, 0)) * 150, distance_metric="DISTANCE", exponent=2.0)
        if q.z > 0:
            z += 0.0011 * max(0.0, 0.5 - bean[0]) / 0.5
        v.co = Vector((x, y, z))
    outline_noise(bm, p, SEED, amount=0.09, freq=3.5)
    batter(bm, SEED, lumps=0.0006, crisp=0.0003, blister=0.0004, scale=1.2)
    high = high_object(NAME, bm)
    mat = crust_material(NAME + "-batter", "#D9AE4A", "#A9762A", "#7A4A16", rough=(0.38, 0.6),
                         noise_scale=50, bump=0.45, ramp=(0.45, 0.72), edge_ramp=(0.52, 0.57))
    return [finish(NAME, high, mat, 3600, extras=scallion(high), coat=(0.15, 0.25))], BUDGET
