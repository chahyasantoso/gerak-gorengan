"""Tahu isi: a battered tofu pocket, stuffed with vegetables that show at the cut.

Built at real size (about 7.6 x 5.2 x 3.6 cm). A dense mesh carries the batter lumps, the
crisp bottom skirt and the open mouth; it is baked onto a ~3.9k-triangle copy. The filling
(a vegetable mass, bean sprouts, carrot sticks, scallion bits) is simple low-poly geometry
with flat colours, so it needs no textures.
"""
import math

import bpy  # noqa: F401
import bmesh
import bpy
from mathutils import Matrix, Vector, noise

from lib.bake import bake_maps, unwrap
from lib.common import flat_material, link, mesh_object, new_material, node, seed, select_only, shade_smooth, srgb, tube

NAME = "tahu-isi"
BUDGET = {"tris": 5000, "kb": 250}
SEED = 7

A, B, C = 0.038, 0.026, 0.018  # half extents in metres
MOUTH_Z = 0.22  # mouth centre height, in units of C
MOUTH_RX, MOUTH_RZ = 0.64, 0.46
MOUTH_DEPTH = 0.42  # in units of B


def _smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def body_high(cuts=88):
    noise.seed_set(SEED)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)

    mask = {}
    n = 6.0
    for v in bm.verts:
        d = v.co.normalized()
        t = (abs(d.x) ** n + abs(d.y) ** n + abs(d.z) ** n) ** (-1 / n)
        p = d * t
        x, y, z = p.x * A, p.y * B, p.z * C
        x *= 1 - 0.07 * p.y  # slightly wider at the back: a hand-cut pocket, not a box
        x *= 1 + 0.05 * (1 - p.z * p.z)  # puff at the sides
        if p.z > 0:
            z += 0.22 * C * p.z * (1 - p.x * p.x) * (1 - p.y * p.y)  # domed top
        if p.z < -0.5:
            z = -0.5 * C + (z + 0.5 * C) * 0.3  # sits flat on the plate

        m = 0.0
        if p.y < -0.25:
            u = p.x / MOUTH_RX
            w = (p.z - MOUTH_Z) / MOUTH_RZ
            r = u * u + w * w
            m = _smooth((1 - r) * 1.6)
            y += B * MOUTH_DEPTH * m * min(1.0, (-p.y - 0.25) * 3)
            if 1.0 < r < 1.7:  # a little lip of batter around the cut
                y -= B * 0.09 * (1 - abs(r - 1.3) / 0.4)
        # crisp skirt where batter ran out onto the oil
        sk = max(0.0, 1 - abs(p.z + 0.5) / 0.22)
        if sk > 0:
            h = Vector((x, y, 0))
            if h.length > 0:
                f = 0.5 + 0.5 * noise.noise(Vector((x, y, 0)) * 140)
                h = h.normalized() * (0.0015 + 0.0055 * f * f) * sk
                x, y = x + h.x, y + h.y
                z -= 0.0008 * sk * f
        v.co = Vector((x, y, z))
        mask[v.index] = m

    bm.normal_update()
    off1, off2 = Vector((3.1, 7.7, 1.3)), Vector((11.0, 2.0, 5.5))
    for v in bm.verts:
        p = v.co
        lumps = noise.fractal(p * 58 + off1, 1.0, 2.0, 4)
        crisp = noise.turbulence(p * 190 + off2, 3, True)
        dist, _ = noise.voronoi(p * 260 + off2, distance_metric="DISTANCE", exponent=2.5)
        blister = max(0.0, 0.55 - dist[0]) / 0.55
        amp = 0.0021 * lumps + 0.0006 * crisp + 0.0007 * blister * blister
        amp *= 1 - 0.75 * mask[v.index]
        v.co = p + v.normal * amp

    ob = mesh_object(NAME + "-high", bm)
    attr = ob.data.attributes.new("mask", "FLOAT", "POINT")
    for i in range(len(ob.data.vertices)):
        attr.data[i].value = mask.get(i, 0.0)
    shade_smooth(ob)
    return ob


def batter_material():
    """Procedural fried batter: golden with darker crisp ridges, paler hollows and an oily sheen."""
    m, nt, b = new_material(NAME + "-batter")
    tc = node(nt, "ShaderNodeTexCoord", (-1600, 0))
    geo = node(nt, "ShaderNodeNewGeometry", (-1600, -300))
    attr = node(nt, "ShaderNodeAttribute", (-1600, 300), attribute_name="mask")

    big = node(nt, "ShaderNodeTexNoise", (-1300, 200))
    big.inputs["Scale"].default_value = 70
    big.inputs["Detail"].default_value = 6
    big.inputs["Roughness"].default_value = 0.6
    link(nt, tc, "Object", big, "Vector")

    ramp_big = node(nt, "ShaderNodeValToRGB", (-1050, 200))
    ramp_big.color_ramp.elements[0].position = 0.4
    ramp_big.color_ramp.elements[1].position = 0.62
    link(nt, big, "Fac", ramp_big, "Fac")

    pt = node(nt, "ShaderNodeValToRGB", (-1300, -300))
    pt.color_ramp.elements[0].position = 0.51
    pt.color_ramp.elements[1].position = 0.55
    link(nt, geo, "Pointiness", pt, "Fac")

    c1 = node(nt, "ShaderNodeMix", (-800, 200), data_type="RGBA")
    sock_a = [s for s in c1.inputs if s.identifier == "A_Color"][0]
    sock_b = [s for s in c1.inputs if s.identifier == "B_Color"][0]
    sock_a.default_value = srgb("#C98128")  # golden batter
    sock_b.default_value = srgb("#8A420F")  # deep fried
    link(nt, ramp_big, "Color", c1, "Factor_Float")

    c2 = node(nt, "ShaderNodeMix", (-550, 100), data_type="RGBA")
    [s for s in c2.inputs if s.identifier == "B_Color"][0].default_value = srgb("#5A2A0A")  # crisp edges
    link(nt, c1, "Result_Color", c2, "A_Color")
    link(nt, pt, "Color", c2, "Factor_Float")

    c3 = node(nt, "ShaderNodeMix", (-300, 100), data_type="RGBA")
    [s for s in c3.inputs if s.identifier == "B_Color"][0].default_value = srgb("#E2BE7C")  # thin batter at the cut
    link(nt, c2, "Result_Color", c3, "A_Color")
    link(nt, attr, "Fac", c3, "Factor_Float")
    link(nt, c3, "Result_Color", b, "Base Color")

    rn = node(nt, "ShaderNodeTexNoise", (-800, -200))
    rn.inputs["Scale"].default_value = 160
    link(nt, tc, "Object", rn, "Vector")
    rmap = node(nt, "ShaderNodeMapRange", (-550, -200))
    rmap.inputs["To Min"].default_value = 0.4
    rmap.inputs["To Max"].default_value = 0.66
    link(nt, rn, "Fac", rmap, "Value")
    link(nt, rmap, "Result", b, "Roughness")

    fine = node(nt, "ShaderNodeTexNoise", (-800, -500))
    fine.inputs["Scale"].default_value = 520
    fine.inputs["Detail"].default_value = 4
    link(nt, tc, "Object", fine, "Vector")
    vor = node(nt, "ShaderNodeTexVoronoi", (-800, -750))
    vor.inputs["Scale"].default_value = 300
    link(nt, tc, "Object", vor, "Vector")
    add = node(nt, "ShaderNodeMath", (-550, -600), operation="ADD")
    nt.links.new(fine.outputs["Fac"], add.inputs[0])
    nt.links.new(vor.outputs["Distance"], add.inputs[1])
    bump = node(nt, "ShaderNodeBump", (-300, -500))
    bump.inputs["Strength"].default_value = 0.55
    bump.inputs["Distance"].default_value = 0.0004
    nt.links.new(add.outputs[0], bump.inputs["Height"])
    link(nt, bump, "Normal", b, "Normal")
    return m


def low_from(high, target_tris):
    me = high.data.copy()
    low = bpy.data.objects.new(NAME, me)
    bpy.context.scene.collection.objects.link(low)
    low.data.attributes.remove(low.data.attributes["mask"])
    me.calc_loop_triangles()
    ratio = target_tris / len(me.loop_triangles)
    mod = low.modifiers.new("dec", "DECIMATE")
    mod.ratio = ratio
    select_only(low)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth(low)
    return low


def mouth_center(high):
    pts = [high.matrix_world @ v.co for v, a in zip(high.data.vertices, high.data.attributes["mask"].data) if a.value > 0.85]
    return sum(pts, Vector()) / len(pts)


def filling(center):
    rnd = seed(SEED + 1)
    bm_mass, bm_sprout, bm_carrot, bm_green = bmesh.new(), bmesh.new(), bmesh.new(), bmesh.new()

    # the vegetable mass that fills the pocket
    bmesh.ops.create_icosphere(bm_mass, subdivisions=3, radius=1.0)
    for v in bm_mass.verts:
        q = v.co
        f = 1 + 0.3 * noise.noise(q * 2.3 + Vector((4, 1, 2))) + 0.08 * noise.noise(q * 7 + Vector((1, 9, 3)))
        v.co = Vector((q.x * A * 0.58, q.y * B * 0.36, q.z * C * 0.42)) * f + center + Vector((0, -B * 0.02, 0))

    def strand(bm, length, radius, sides, segs, bend, head=False):
        ang = rnd.uniform(-0.5, 0.5)
        tilt = rnd.uniform(-0.25, 0.35)
        out = rnd.uniform(0.25, 0.8)
        base = center + Vector((rnd.uniform(-A * 0.42, A * 0.42), -B * 0.3, rnd.uniform(-C * 0.15, C * 0.25)))
        dirv = Vector((math.cos(ang), -out, tilt)).normalized()
        side = Vector((0, 0, 1)).cross(dirv).normalized()
        pts = []
        for i in range(segs):
            t = i / (segs - 1) - 0.5
            p = base + dirv * (t * length) + side * (bend * length * (t * t))
            pts.append(p)
        fn = (lambda s: 1.0 + 0.9 * max(0.0, (s - 0.85) / 0.15)) if head else None
        tube(bm, pts, radius, sides, fn)

    for _ in range(11):
        strand(bm_sprout, rnd.uniform(0.020, 0.028), 0.0011, 5, 6, rnd.uniform(-0.25, 0.25), head=False)
    for _ in range(10):
        strand(bm_carrot, rnd.uniform(0.016, 0.024), 0.0014, 4, 2, 0)
    for _ in range(5):
        strand(bm_green, rnd.uniform(0.006, 0.009), 0.0014, 5, 2, 0)

    parts = []
    for bm, nm, mat in (
        (bm_mass, "mass", flat_material(NAME + "-filling", "#A7A65A", 0.7)),
        (bm_sprout, "sprout", flat_material(NAME + "-sprout", "#E9DDB4", 0.4)),
        (bm_carrot, "carrot", flat_material(NAME + "-carrot", "#E06A1B", 0.4)),
        (bm_green, "scallion", flat_material(NAME + "-scallion", "#5F8F2E", 0.45)),
    ):
        ob = mesh_object(NAME + "-" + nm, bm)
        ob.data.materials.append(mat)
        shade_smooth(ob)
        parts.append(ob)
    return parts


def build():
    high = body_high()
    lo_z = min((high.matrix_world @ v.co).z for v in high.data.vertices)
    high.data.transform(Matrix.Translation((0, 0, -lo_z)))
    high.data.materials.append(batter_material())

    low = low_from(high, 3400)
    unwrap(low)
    mat = bake_maps(high, low, NAME, size=1024)
    b = mat.node_tree.nodes.get("Principled BSDF")
    b.inputs["Coat Weight"].default_value = 0.12  # oil film; exported as glTF clearcoat
    b.inputs["Coat Roughness"].default_value = 0.25

    parts = filling(mouth_center(high))
    select_only(low, *parts, active=low)
    bpy.ops.object.join()
    bpy.data.objects.remove(high)
    low.name = NAME
    return [low], BUDGET
