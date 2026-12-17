"""Bakwan: a ragged vegetable fritter, about 9 cm across, with cabbage, carrot and scallion
showing on top and poking out of the rim."""
import math

import bmesh
from mathutils import Vector

from lib.common import flat_material, mesh_object, seed, shade_smooth, tube
from lib.fried import batter, crust_material, finish, high_object, outline_noise, rounded_box, skirt, surface_hit

NAME = "bakwan"
BUDGET = {"tris": 6000, "kb": 250}
SEED = 41
R, C = 0.045, 0.0105


def veg(high):
    rnd = seed(SEED)
    groups = {"carrot": ([], "#D9621C", 0.4, 0.0014), "cabbage": ([], "#C2B86E", 0.5, 0.0015),
              "scallion": ([], "#5F8F2E", 0.45, 0.0013)}
    counts = {"carrot": 12, "cabbage": 14, "scallion": 8}
    parts = []
    for kind, (lst, col, rough, rad) in groups.items():
        bm = bmesh.new()
        for i in range(counts[kind]):
            rim = i % 3 == 0 and kind != "scallion"
            ang = rnd.uniform(0, 2 * math.pi)
            dist = rnd.uniform(0.8, 0.98) if rim else rnd.uniform(0.0, 0.7)
            x, y = math.cos(ang) * R * dist, math.sin(ang) * R * dist
            hit = surface_hit(high, x, y)
            if not hit:
                continue
            loc, nrm = hit
            length = rnd.uniform(0.006, 0.009) if kind == "scallion" else rnd.uniform(0.016, 0.026)
            if rim:  # poking out of the edge, about half way up
                d = Vector((math.cos(ang), math.sin(ang), rnd.uniform(-0.05, 0.12))).normalized()
                start = Vector((loc.x, loc.y, loc.z * 0.5)) - d * length * 0.45
                pts = [start + d * length * t for t in (0, 0.5, 1)]
            else:  # lying in the batter, following its bumps, mostly sunk
                a2 = rnd.uniform(0, 2 * math.pi)
                d = Vector((math.cos(a2), math.sin(a2), 0))
                start = Vector((x, y, 0)) - d * length * 0.5
                pts = []
                for t in (0, 0.25, 0.5, 0.75, 1) if kind != "scallion" else (0, 1):
                    q = start + d * length * t
                    h = surface_hit(high, q.x, q.y)
                    if h:
                        pts.append(h[0] - h[1] * rad * 0.7)
                if len(pts) < 2:
                    continue
            tube(bm, pts, rad, 4 if kind == "carrot" else 5)
        ob = mesh_object(f"{NAME}-{kind}", bm)
        ob.data.materials.append(flat_material(f"{NAME}-{kind}", col, rough))
        shade_smooth(ob)
        parts.append(ob)
    return parts


def build():
    bm, p = rounded_box(96, n=3.0)
    for v in bm.verts:
        q = p[v.index]
        z = q.z * C
        if q.z < -0.4:
            z = -0.4 * C + (z + 0.4 * C) * 0.3
        if q.z > 0:
            z += 0.35 * C * q.z * (1 - (q.x * q.x + q.y * q.y))
        v.co = Vector((q.x * R, q.y * R, z))
    outline_noise(bm, p, SEED, amount=0.14, freq=4.0)
    skirt(bm, lambda v: v.co.z / C, (-0.45, 0.25), SEED, out=(0.002, 0.008), drop=0.001)
    batter(bm, SEED, lumps=0.0028, crisp=0.0010, blister=0.0006, scale=1.1)
    high = high_object(NAME, bm)
    mat = crust_material(NAME + "-batter", "#C47C22", "#8A440F", "#552808", noise_scale=60,
                         ramp=(0.38, 0.62))
    extras = veg(high)
    return [finish(NAME, high, mat, 4700, extras=extras)], BUDGET
