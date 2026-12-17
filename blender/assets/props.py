"""Props for the wok end of the gerobak counter: kerosene stove, wok with its oil, serok (wire
strainer), a small bowl of green chilies and a kraft paper bag. They are placed in the cart's own
space (same origin as gerobak.glb), so the site drops props.glb in beside the cart unchanged.

Named parts, children of the empty `props`: stove, wok, wok-oil (the oil surface, for the
shimmer), serok, chilies (bowl and chilies), paper-bag.
"""
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

from assets.gerobak import TOP
from lib.common import flat_material, seed, tube
from lib.hard import metal_material, obj, rbox, rod, torus

NAME = "props"
BUDGET = {"tris": 12000, "kb": 150}

WOK_X, WOK_Y = -0.47, -0.02
STOVE_H = 0.13          # counter to the top of the pot supports
WOK_R, WOK_D = 0.2, 0.072


def lathe(bm, profile, center=(0, 0, 0), seg=32):
    """Spin a list of (radius, z) points around the z axis. Returns the rings of verts."""
    c = Vector(center)
    rings = []
    for r, z in profile:
        if r <= 1e-6:
            rings.append([bm.verts.new(c + Vector((0, 0, z)))])
            continue
        rings.append([bm.verts.new(c + Vector((r * math.cos(2 * math.pi * k / seg),
                                                r * math.sin(2 * math.pi * k / seg), z)))
                      for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        if len(a) == 1:
            for k in range(seg):
                bm.faces.new((a[0], b[k], b[(k + 1) % seg]))
        elif len(b) == 1:
            for k in range(seg):
                bm.faces.new((a[k], b[0], a[(k + 1) % seg]))
        else:
            for k in range(seg):
                bm.faces.new((a[k], a[(k + 1) % seg], b[(k + 1) % seg], b[k]))
    return rings


def materials():
    return {
        "enamel": flat_material("stove-enamel", "#2E6A7A", rough=0.3, coat=0.5, coat_rough=0.08),
        "burner": metal_material("burner", "#5A5752", rough=0.55),
        "iron": metal_material("wok-iron", "#2A2724", rough=0.42),
        "oil": flat_material("wok-oil", "#7A4A12", rough=0.05, coat=1.0, coat_rough=0.02),
        "wire": metal_material("wire", "#B9BDC0", rough=0.35),
        "bamboo": flat_material("bamboo", "#C9A46A", rough=0.6),
        "bowl": flat_material("bowl-enamel", "#F5F2EA", rough=0.3, coat=0.6, coat_rough=0.05),
        "rim": flat_material("bowl-rim", "#2F4E8C", rough=0.3, coat=0.6, coat_rough=0.05),
        "chili": flat_material("chili-green", "#3E8A2A", rough=0.25, coat=0.7, coat_rough=0.08),
        "stem": flat_material("chili-stem", "#6E7A3A", rough=0.6),
        "kraft": flat_material("kraft-paper", "#B98B58", rough=0.92),
    }


def stove(M):
    """Round kerosene stove: enamel tank, burner crown and three pot supports."""
    x, y, z = WOK_X, WOK_Y, TOP
    tank, metal = bmesh.new(), bmesh.new()
    lathe(tank, [(0, 0), (0.12, 0), (0.132, 0.012), (0.135, 0.052), (0.128, 0.071), (0.07, 0.08), (0, 0.08)],
          (x, y, z), seg=32)
    lathe(metal, [(0, 0.079), (0.062, 0.079), (0.066, 0.102), (0.056, 0.108), (0.034, 0.106), (0, 0.106)],
          (x, y, z), seg=24)
    for i in range(3):  # pot supports: bent flat bars from the tank rim up to the wok
        a = 2 * math.pi * i / 3 + 0.3
        u = Vector((math.cos(a), math.sin(a), 0))
        p0 = Vector((x, y, z)) + u * 0.115 + Vector((0, 0, 0.068))
        p1 = Vector((x, y, z)) + u * 0.14 + Vector((0, 0, STOVE_H - 0.008))
        p2 = Vector((x, y, z)) + u * 0.08 + Vector((0, 0, STOVE_H))
        rod(metal, p0, p1, 0.006, 6)
        rod(metal, p1, p2, 0.006, 6)
    for k in range(3):  # little feet
        a = 2 * math.pi * k / 3
        rbox(metal, (x + 0.115 * math.cos(a) - 0.012, y + 0.115 * math.sin(a) - 0.012, z - 0.0),
             (x + 0.115 * math.cos(a) + 0.012, y + 0.115 * math.sin(a) + 0.012, z + 0.006))
    t = obj("stove", tank, M["enamel"], smooth=True)
    m = obj("stove-metal", metal, M["burner"], smooth=True)
    select = [t, m]
    from lib.hard import join
    ob = join("stove", select)
    ob.data.transform(Matrix.Translation((-x, -y, -z)))
    ob.location = (x, y, z)
    return ob


def wok(M):
    """Iron wok resting on the supports, with two loop handles; the oil is its own object."""
    x, y, z0 = WOK_X, WOK_Y, TOP + STOVE_H - 0.004
    bm = bmesh.new()
    prof = []
    n = 10
    for i in range(n + 1):  # outer bowl, a spherical cap
        t = i / n
        r = WOK_R * t
        prof.append((r, WOK_D * t ** 2))
    prof += [(WOK_R + 0.006, WOK_D + 0.002), (WOK_R + 0.006, WOK_D + 0.006), (WOK_R - 0.003, WOK_D + 0.004)]
    for i in range(n, -1, -1):  # inner wall, a hair inside
        t = i / n
        prof.append((max(0.0, (WOK_R - 0.004) * t), WOK_D * t ** 2 + 0.003))
    lathe(bm, prof, (x, y, z0), seg=40)
    for s in (-1, 1):  # loop handles, front and back
        c = Vector((x, y + s * (WOK_R + 0.028), z0 + WOK_D - 0.006))
        torus(bm, c, (0, 0, 1), 0.022, 0.0045, 16, 6)
    w = obj("wok", bm, M["iron"], smooth=True, origin=(x, y, z0))
    # oil: a shallow disc filling the bottom of the bowl
    level = 0.018
    r_oil = WOK_R * math.sqrt(level / WOK_D) - 0.004
    b2 = bmesh.new()
    lathe(b2, [(0, level + 0.003), (r_oil, level + 0.003)], (x, y, z0), seg=40)
    oil = obj("wok-oil", b2, M["oil"], smooth=True, origin=(x, y, z0 + level))
    return [w, oil]


def serok(M):
    """Wire strainer resting in the wok, bamboo handle out to the back left."""
    x, y = WOK_X + 0.03, WOK_Y - 0.02
    z0 = TOP + STOVE_H + 0.05
    R = 0.08
    bm = bmesh.new()
    tilt = Matrix.Rotation(math.radians(9), 4, Vector((1, 1, 0)).normalized())
    base = Matrix.Translation((x, y, z0)) @ tilt
    def P(px, py, pz):
        return base @ Vector((px, py, pz))
    torus(bm, (0, 0, 0), (0, 0, 1), R, 0.0028, 28, 4)
    for r in (0.022, 0.045):
        torus(bm, (0, 0, -0.012 * (1 - r / R) - 0.004), (0, 0, 1), r, 0.0012, 20, 4)
    for k in range(12):
        a = 2 * math.pi * k / 12
        pts = [Vector((math.cos(a) * R * t, math.sin(a) * R * t, -0.016 * (1 - t * t))) for t in (0.0, 0.35, 0.7, 1.0)]
        tube(bm, pts, 0.0011, sides=4)
    bmesh.ops.transform(bm, matrix=base, verts=bm.verts[:])
    wire = obj("serok-wire", bm, M["wire"], smooth=True)
    hb = bmesh.new()
    d = Vector((-0.2, 0.8, 0.5)).normalized()
    start = P(-R * 0.25, R * 0.97, 0.0)
    rod(hb, start, start + d * 0.11, 0.0035, 6)   # wire neck
    bam = bmesh.new()
    rod(bam, start + d * 0.1, start + d * 0.36, 0.0085, 8)
    neck = obj("serok-neck", hb, M["wire"], smooth=True)
    handle = obj("serok-handle", bam, M["bamboo"], smooth=True)
    from lib.hard import join
    ob = join("serok", [wire, neck, handle])
    ob.data.transform(Matrix.Translation((-x, -y, -z0)))
    ob.location = (x, y, z0)
    return ob


def chilies(M):
    """Small enamel bowl, white with a blue rim, holding green cabe rawit."""
    x, y, z = -0.615, -0.245, TOP
    rnd = seed(31)
    bowl = bmesh.new()
    prof = [(0, 0), (0.026, 0), (0.03, 0.004), (0.048, 0.028), (0.052, 0.032), (0.049, 0.032), (0.045, 0.027), (0.027, 0.006), (0, 0.006)]
    lathe(bowl, prof, (x, y, z), seg=28)
    b = obj("chili-bowl", bowl, M["bowl"], smooth=True)
    rim = bmesh.new()
    torus(rim, (x, y, z + 0.032), (0, 0, 1), 0.0505, 0.0024, 28, 6)
    r = obj("chili-rim", rim, M["rim"], smooth=True)
    pods, stems = bmesh.new(), bmesh.new()
    for i in range(9):
        a = rnd.uniform(0, 2 * math.pi)
        rr = rnd.uniform(0.0, 0.026)
        cx, cy = x + rr * math.cos(a), y + rr * math.sin(a)
        cz = z + 0.012 + 0.004 * (i // 4) + rnd.uniform(0, 0.004)
        yaw = rnd.uniform(0, 2 * math.pi)
        L = rnd.uniform(0.032, 0.045)
        bend = rnd.uniform(0.004, 0.009)
        pts = []
        for k in range(7):
            t = k / 6
            px = (t - 0.5) * L
            py = bend * (1 - (2 * t - 1) ** 2)
            pz = 0.004 * math.sin(t * math.pi) if i >= 4 else 0.0
            v = Matrix.Rotation(yaw, 3, "Z") @ Vector((px, py, pz))
            pts.append(Vector((cx, cy, cz)) + v)
        tube(pods, pts, 0.0042, sides=6, radius_fn=lambda t: 0.25 + 0.75 * math.sin(min(1.0, (1 - t) * 1.6 + 0.05) * math.pi / 2))
        tip = pts[0]
        dirv = (pts[0] - pts[1]).normalized()
        rod(stems, tip - dirv * 0.001, tip + dirv * 0.008 + Vector((0, 0, 0.002)), 0.0012, 4)
    p = obj("chili-pods", pods, M["chili"], smooth=True)
    s = obj("chili-stems", stems, M["stem"], smooth=True)
    from lib.hard import join
    ob = join("chilies", [b, r, p, s])
    ob.data.transform(Matrix.Translation((-x, -y, -z)))
    ob.location = (x, y, z)
    return ob


def paper_bag(M):
    """Kraft paper bag, open, its top edge rolled down once, standing by the glass case."""
    x, y, z = -0.30, 0.205, TOP
    w, d, h = 0.095, 0.06, 0.15
    rnd = seed(57)
    bm = bmesh.new()
    nx, ny, nz = 6, 4, 8
    # four walls and a floor as a grid, then crumple
    ring_pts = []
    for i in range(nx):
        ring_pts.append((-w / 2 + w * i / nx, -d / 2))
    for i in range(ny):
        ring_pts.append((w / 2, -d / 2 + d * i / ny))
    for i in range(nx):
        ring_pts.append((w / 2 - w * i / nx, d / 2))
    for i in range(ny):
        ring_pts.append((-w / 2, d / 2 - d * i / ny))
    m = len(ring_pts)
    rings = []
    for j in range(nz + 1):
        t = j / nz
        zz = h * t
        ring = []
        for (px, py) in ring_pts:
            jit = 0.0025 * t
            ring.append(bm.verts.new((x + px + rnd.uniform(-jit, jit), y + py + rnd.uniform(-jit, jit), z + zz)))
        rings.append(ring)
    for j in range(nz):
        for i in range(m):
            bm.faces.new((rings[j][i], rings[j][(i + 1) % m], rings[j + 1][(i + 1) % m], rings[j + 1][i]))
    bm.faces.new(list(reversed(rings[0])))
    for k, v in enumerate(rings[-1]):  # top edge folds out a little, crinkled
        px, py = ring_pts[k]
        v.co += Vector((px, py, 0)).normalized() * 0.003 + Vector((0, 0, rnd.uniform(-0.002, 0.002)))
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.0012)
    ob = obj("paper-bag", bm, M["kraft"], smooth=False, origin=(x, y, z))
    return ob


def build():
    M = materials()
    parts = [stove(M), *wok(M), serok(M), chilies(M), paper_bag(M)]
    root = bpy.data.objects.new(NAME, None)
    bpy.context.scene.collection.objects.link(root)
    for p in parts:
        p.parent = root
    return [root, *parts], BUDGET
