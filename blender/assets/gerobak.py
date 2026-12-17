"""Gerobak gorengan: the street cart. Wood frame with cream plank panels, a glass case with six
trays in two rows, a striped awning on four poles, a sign board, a hanging lamp, two spoked
wheels, a push handle and a front leg. About 1.4 m long; the ground is z = 0, the front faces -y.

Every part the site moves is its own named object, parented to the empty `gerobak`:
wheel-l, wheel-r (origin on the axle), glass-front, glass-left, glass-right, glass-top,
tray-1 .. tray-6 (front row 1-3 left to right, back row 4-6), lamp (the bulb, emissive),
lamp-shade, awning, sign. Everything else is one static mesh, `body`.
"""
import math

import bmesh
import bpy
from mathutils import Vector

from lib.common import flat_material
from lib.hard import (cube_uv, glass_material, glow_material, image_material, join, metal_material,
                      obj, rbox, rod, stripe_image, torus, wood_image)

NAME = "gerobak"
BUDGET = {"tris": 25000, "kb": 1200}

# main dimensions (metres)
L, D = 0.70, 0.30              # cabinet half length (x) and half depth (y)
CAB_LO, CAB_HI = 0.36, 0.86    # cabinet bottom and top
TOP = CAB_HI + 0.03            # counter surface
CASE_X = (-0.20, 0.68)         # glass case from the wok end to the handle end
CASE_Y = (-0.27, 0.27)
CASE_H = 0.40
SLOPE = 0.07                   # the front pane leans back this much at the top
WHEEL_R, WHEEL_X, WHEEL_Y = 0.28, 0.12, 0.385
ROOF_Z = 1.78
SX = 0.24                      # sign centre (above the glass case)
LAMP_X, LAMP_Z = -0.46, 1.32   # the lamp hangs over the wok end
RED, CREAM, WOOD_DARK = "#B23A2C", "#F1E6CF", "#4A2C17"


ROOF = (-0.84, 0.84, -0.46, 0.42)  # awning extent: x from, x to, y front, y back


def roof_z(x, y):
    """Height of the awning canvas at (x, y): sloping down to the front, sagging in the middle."""
    xa, xb, ya, yb = ROOF
    u, v = (x - xa) / (xb - xa), (y - ya) / (yb - ya)
    sag = 0.035 * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 1) ** 2)
    return ROOF_Z + 0.03 * (2 * v - 1) - sag


def materials():
    return {
        "wood": image_material("wood", wood_image("wood-grain", "#8A5A35", WOOD_DARK), rough=0.55, coat=0.15),
        "paint": flat_material("cream-paint", "#EDE0C2", rough=0.5),
        "alu": metal_material("aluminium", "#C9CDD1", rough=0.32),
        "steel": metal_material("steel", "#8E9398", rough=0.38),
        "rubber": flat_material("rubber", "#1E1D1B", rough=0.85),
        "glass": glass_material("glass"),
        "tray": metal_material("tray", "#D6D8DA", rough=0.42),
        "awning": image_material("awning", stripe_image("awning-stripes", CREAM, RED, stripes=7), rough=0.8),
        "sign": flat_material("sign-board", CREAM, rough=0.55),
        "ink": flat_material("sign-red", RED, rough=0.45),
        "shade": flat_material("lamp-enamel", "#2F5D4A", rough=0.25, coat=0.6, coat_rough=0.05),
        "bulb": glow_material("lamp-glow", "#FFC872", 6.0),
        "cord": flat_material("cord", "#1C1A17", rough=0.6),
    }


def cabinet(M):
    """Dark wood frame, cream plank panels, counter top, step shelf in the case, axle, leg, handle."""
    wood, paint, metal = bmesh.new(), bmesh.new(), bmesh.new()
    p = 0.035  # post size
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (L - p / 2), sy * (D - p / 2)
            rbox(wood, (x - p / 2, y - p / 2, CAB_LO - 0.02), (x + p / 2, y + p / 2, CAB_HI), 0.004)
    for z in (CAB_LO, CAB_HI - 0.03):  # rails round the top and bottom
        for sy in (-1, 1):
            rbox(wood, (-L, sy * D - 0.017, z), (L, sy * D + 0.017, z + 0.03), 0.004)
        for sx in (-1, 1):
            rbox(wood, (sx * L - 0.017, -D, z), (sx * L + 0.017, D, z + 0.03), 0.004)
    # plank panels: four boards a side with thin gaps
    h0, h1 = CAB_LO + 0.03, CAB_HI - 0.03
    n = 4
    step = (h1 - h0) / n
    for i in range(n):
        z0, z1 = h0 + i * step + 0.002, h0 + (i + 1) * step - 0.002
        for sy in (-1, 1):
            rbox(paint, (-L + p, sy * (D - 0.012) - 0.006, z0), (L - p, sy * (D - 0.012) + 0.006, z1), 0.002)
        for sx in (-1, 1):
            rbox(paint, (sx * (L - 0.012) - 0.006, -D + p, z0), (sx * (L - 0.012) + 0.006, D - p, z1), 0.002)
    rbox(paint, (-L + 0.02, -D + 0.02, CAB_LO + 0.005), (L - 0.02, D - 0.02, CAB_LO + 0.02))  # floor
    # counter: a thick dark board with a lip
    rbox(wood, (-L - 0.025, -D - 0.025, CAB_HI), (L + 0.025, D + 0.025, TOP), 0.006)
    # step shelf for the back row of trays, inside the case
    rbox(paint, (CASE_X[0] + 0.02, 0.0, TOP), (CASE_X[1] - 0.02, CASE_Y[1] - 0.01, TOP + 0.10), 0.004)
    # axle and leaf-spring blocks
    rod(metal, (WHEEL_X, -WHEEL_Y + 0.03, WHEEL_R), (WHEEL_X, WHEEL_Y - 0.03, WHEEL_R), 0.012, 8)
    for sy in (-1, 1):
        rbox(wood, (WHEEL_X - 0.05, sy * (D - 0.03) - 0.025, WHEEL_R - 0.02), (WHEEL_X + 0.05, sy * (D - 0.03) + 0.025, CAB_LO), 0.004)
    # front leg (the wok end), a bent rod pair that the cart rests on when parked
    for sy in (-1, 1):
        rod(metal, (-L + 0.06, sy * 0.2, CAB_LO), (-L + 0.03, sy * 0.24, 0.012), 0.011, 8)
        rbox(metal, (-L + 0.0, sy * 0.24 - 0.03, 0.0), (-L + 0.06, sy * 0.24 + 0.03, 0.012), 0.002)
    # push handle (the other end): two bars out and a grip across
    for sy in (-1, 1):
        rod(wood, (L, sy * 0.22, CAB_HI - 0.08), (L + 0.32, sy * 0.24, CAB_HI - 0.02), 0.016, 8)
    rod(wood, (L + 0.32, -0.27, CAB_HI - 0.02), (L + 0.32, 0.27, CAB_HI - 0.02), 0.019, 10)
    # awning poles from the counter corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = sx * (L - 0.01), sy * (D + 0.005)
            rod(metal, (px, py, TOP), (px, py, roof_z(px, py) - 0.008), 0.011, 8)
    # case frame: aluminium angle along every edge of the case
    x0, x1 = CASE_X
    y0, y1 = CASE_Y
    z0, z1 = TOP, TOP + CASE_H
    f = 0.009
    def edge(a, b):
        rod(metal, a, b, f, 4)
    for x in (x0, x1):
        edge((x, y0, z0), (x, y0 + SLOPE, z1))
        edge((x, y1, z0), (x, y1, z1))
        edge((x, y0 + SLOPE, z1), (x, y1, z1))
        edge((x, y0, z0), (x, y1, z0))
    for y, z in ((y0, z0), (y1, z0), (y0 + SLOPE, z1), (y1, z1)):
        edge((x0, y, z), (x1, y, z))
    ob_w = obj("body-wood", wood, M["wood"])
    cube_uv(ob_w, 0.6)
    ob_p = obj("body-paint", paint, M["paint"])
    ob_m = obj("body-metal", metal, M["alu"], smooth=True)
    return [ob_w, ob_p, ob_m]


def glass():
    x0, x1 = CASE_X
    y0, y1 = CASE_Y
    z0, z1 = TOP, TOP + CASE_H
    t = 0.0025
    G = glass_material("glass")
    panes = {
        "glass-front": [(x0, y0, z0), (x1, y0, z0), (x1, y0 + SLOPE, z1), (x0, y0 + SLOPE, z1)],
        "glass-top": [(x0, y0 + SLOPE, z1), (x1, y0 + SLOPE, z1), (x1, y1, z1), (x0, y1, z1)],
        "glass-left": [(x0, y0, z0), (x0, y0 + SLOPE, z1), (x0, y1, z1), (x0, y1, z0)],
        "glass-right": [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0 + SLOPE, z1)],
    }
    out = []
    for name, quad in panes.items():
        p0, p1, _, p3 = (Vector(v) for v in quad)
        u, v = p1 - p0, p3 - p0
        n = u.cross(v).normalized() * t
        c = sum((Vector(q) for q in quad), Vector()) / 4
        from mathutils import Matrix
        m = Matrix((
            (u.x, v.x, n.x, c.x),
            (u.y, v.y, n.y, c.y),
            (u.z, v.z, n.z, c.z),
            (0, 0, 0, 1),
        ))
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0, matrix=m)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        out.append(obj(name, bm, G, origin=c))
    return out


def trays(M):
    """Six shallow aluminium trays: front row on the counter, back row on the step shelf."""
    out = []
    x0, x1 = CASE_X[0] + 0.03, CASE_X[1] - 0.03
    w = (x1 - x0) / 3
    rows = [(-0.13, TOP + 0.004), (0.13, TOP + 0.104)]
    k = 1
    for (yc, z) in rows:
        for i in range(3):
            xc = x0 + w * (i + 0.5)
            bm = bmesh.new()
            hw, hd, h = w / 2 - 0.012, 0.105, 0.022
            # floor + four sloped walls as one open box, then a rolled rim
            res = bmesh.ops.create_cube(bm, size=1.0)
            bmesh.ops.scale(bm, vec=(hw * 2, hd * 2, h), verts=res["verts"])
            bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=res["verts"])
            top = [f for f in bm.faces if f.normal.z > 0.9]
            bmesh.ops.delete(bm, geom=top, context="FACES_ONLY")
            for v in bm.verts:
                if v.co.z > h * 0.9:
                    v.co.x *= 1.08
                    v.co.y *= 1.1
            bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.0015)
            rim = []
            for (a, b) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
                rim += rod(bm, (a[0] * hw * 1.08, a[1] * hd * 1.1, h), (b[0] * hw * 1.08, b[1] * hd * 1.1, h), 0.003, 6)
            ob = obj(f"tray-{k}", bm, M["tray"], origin=(0, 0, 0))
            ob.location = (xc, yc, z)
            out.append(ob)
            k += 1
    return out


def awning(M):
    """Striped canvas roof with a slight sag, sloping to the front, and a scalloped valance."""
    bm = bmesh.new()
    nx, ny = 24, 12
    xa, xb, ya, yb = ROOF
    grid = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            u, v = i / nx, j / ny
            x, y = xa + (xb - xa) * u, ya + (yb - ya) * v
            row.append(bm.verts.new((x, y, roof_z(x, y))))
        grid.append(row)
    uv = bm.loops.layers.uv.new("UVMap")
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
            for loop, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                loop[uv].uv = (a / nx, b / ny)
    # valance: a hanging strip along the front edge with scallops
    front = grid[0]
    scal = 14
    seg = 4
    prev = None
    for i in range(nx + 1):
        pass
    vs_top, vs_bot = [], []
    for i in range(scal * seg + 1):
        u = i / (scal * seg)
        x = xa + (xb - xa) * u
        z_top = ROOF_Z - 0.03
        ph = (i % seg) / seg
        drop = 0.07 + 0.025 * math.sin(math.pi * ph)
        vs_top.append(bm.verts.new((x, ya, z_top)))
        vs_bot.append(bm.verts.new((x, ya - 0.002, z_top - drop)))
    for i in range(scal * seg):
        f = bm.faces.new((vs_top[i], vs_top[i + 1], vs_bot[i + 1], vs_bot[i]))
        u0, u1 = i / (scal * seg), (i + 1) / (scal * seg)
        for loop, c in zip(f.loops, ((u0, 0.02), (u1, 0.02), (u1, 0.0), (u0, 0.0))):
            loop[uv].uv = c
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.004)
    ob = obj("awning", bm, M["awning"], smooth=True)
    return ob


def sign(M):
    """Cream board with red letters, hung from the front poles just under the awning."""
    bm = bmesh.new()
    y = -D - 0.03
    rbox(bm, (SX - 0.38, y - 0.012, 1.47), (SX + 0.38, y + 0.0, 1.60), 0.006)
    for hx in (SX - 0.3, SX + 0.3):  # two hangers up to the awning frame
        rod(bm, (hx, y - 0.006, 1.60), (hx, y - 0.006, ROOF_Z - 0.035), 0.0035, 6)
    board = obj("sign", bm, M["sign"], origin=(SX, y, 1.535))
    cu = bpy.data.curves.new("sign-text", "FONT")
    cu.body = "GORENGAN"
    cu.align_x, cu.align_y = "CENTER", "CENTER"
    cu.size = 0.085
    cu.extrude = 0.0015
    cu.space_character = 1.15
    t = bpy.data.objects.new("sign-text", cu)
    bpy.context.scene.collection.objects.link(t)
    t.rotation_euler = (math.pi / 2, 0, 0)
    t.location = (SX, y - 0.0135, 1.535)
    bpy.context.view_layer.update()
    t.select_set(True)
    from lib.common import select_only
    select_only(t)
    bpy.ops.object.convert(target="MESH")
    t = bpy.context.view_layer.objects.active
    t.data.materials.append(M["ink"])
    t.data.transform(t.matrix_world)
    t.matrix_world.identity()
    board.data.transform(board.matrix_world)
    board.matrix_world.identity()
    ob = join("sign", [board, t])
    ob.data.transform(__import__("mathutils").Matrix.Translation((-SX, -y, -1.535)))
    ob.location = (SX, y, 1.535)
    return ob


def lamp(M):
    x, y = LAMP_X, -0.08
    zc = ROOF_Z - 0.02
    bm = bmesh.new()
    rod(bm, (x, y, zc), (x, y, LAMP_Z + 0.065), 0.003, 6)
    # shade: an open cone, solidified
    res = bmesh.ops.create_cone(bm, cap_ends=False, segments=24, radius1=0.075, radius2=0.018, depth=0.07)
    bmesh.ops.translate(bm, vec=(x, y, LAMP_Z + 0.03), verts=res["verts"])
    shade = obj("lamp-shade", bm, M["shade"], smooth=True, origin=(x, y, LAMP_Z + 0.03))
    cord = None
    b2 = bmesh.new()
    res = bmesh.ops.create_uvsphere(b2, u_segments=16, v_segments=10, radius=0.026)
    bmesh.ops.translate(b2, vec=(x, y, LAMP_Z), verts=res["verts"])
    bulb = obj("lamp", b2, M["bulb"], smooth=True, origin=(x, y, LAMP_Z))
    return [shade, bulb]


def wheel(M, side):
    sy = -1 if side == "l" else 1
    c = Vector((WHEEL_X, sy * WHEEL_Y, WHEEL_R))
    axis = (0, 1, 0)
    bm = bmesh.new()
    torus(bm, c, axis, WHEEL_R - 0.018, 0.018, 40, 8)  # tyre
    tyre_n = len(bm.verts)
    b_rim = bmesh.new()
    torus(b_rim, c, axis, WHEEL_R - 0.04, 0.008, 40, 6)  # rim
    rod(b_rim, c - Vector((0, 0.03, 0)), c + Vector((0, 0.03, 0)), 0.022, 12)  # hub
    for i in range(18):
        a = 2 * math.pi * i / 18
        off = 0.02 if i % 2 else -0.02  # spokes cross from each side of the hub
        r = WHEEL_R - 0.045
        rod(b_rim, c + Vector((0, off, 0)), c + Vector((math.cos(a) * r, 0, math.sin(a) * r)), 0.0022, 4, caps=False)
    t = obj(f"wheel-{side}-tyre", bm, M["rubber"], smooth=True)
    r = obj(f"wheel-{side}", b_rim, M["steel"], smooth=True)
    ob = join(f"wheel-{side}", [r, t])
    ob.data.transform(__import__("mathutils").Matrix.Translation(-c))
    ob.location = c
    return ob


def build():
    M = materials()
    body = join("body", cabinet(M))
    parts = [body, *glass(), *trays(M), awning(M), sign(M), *lamp(M), wheel(M, "l"), wheel(M, "r")]
    root = bpy.data.objects.new(NAME, None)
    bpy.context.scene.collection.objects.link(root)
    for p in parts:
        p.parent = root
    return [root, *parts], BUDGET
