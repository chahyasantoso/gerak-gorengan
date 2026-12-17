"""Shared recipe for fried pieces: a dense shaped mesh, batter displacement, a procedural crust
material, then decimate + bake to a light web mesh. Each piece script only shapes its body and
picks its colours; tahu isi set the look (Dec 17) and the others follow it.
"""
import bpy  # noqa: F401
import bmesh
from mathutils import Matrix, Vector, noise

from .bake import bake_maps, unwrap
from .common import link, mesh_object, new_material, node, select_only, shade_smooth, srgb


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def rounded_box(cuts, n=4.0):
    """A subdivided cube pushed onto a superellipsoid |x|^n+|y|^n+|z|^n=1.
    Returns (bm, p) where p[v.index] is the vertex's unit-shape position, for shaping."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bm.verts.index_update()
    p = {}
    for v in bm.verts:
        d = v.co.normalized()
        t = (abs(d.x) ** n + abs(d.y) ** n + abs(d.z) ** n) ** (-1 / n)
        p[v.index] = d * t
        v.co = d * t
    return bm, p


def batter(bm, seed, lumps=0.0018, crisp=0.0006, blister=0.0007, scale=1.0, mask=None,
           blister_scale=260):
    """Lumpy batter along the normals. `mask[i]` in 0..1 weakens it (bare areas)."""
    noise.seed_set(seed)
    bm.normal_update()
    o1, o2 = Vector((3.1, 7.7, 1.3)) * seed, Vector((11.0, 2.0, 5.5)) * seed
    moves = []
    for v in bm.verts:
        q = v.co
        a = lumps * noise.fractal(q * 58 * scale + o1, 1.0, 2.0, 4)
        a += crisp * noise.turbulence(q * 190 * scale + o2, 3, True)
        dist, _ = noise.voronoi(q * blister_scale * scale + o2, distance_metric="DISTANCE", exponent=2.5)
        b = max(0.0, 0.55 - dist[0]) / 0.55
        a += blister * b * b
        if mask:
            a *= 1 - 0.8 * mask.get(v.index, 0.0)
        moves.append((v, v.normal * a))
    for v, m in moves:
        v.co += m


def skirt(bm, z_of, band, seed, out=(0.0015, 0.005), drop=0.0008):
    """Ragged batter flare where it ran onto the oil, around the base. z_of(v) gives the
    normalised height used to find the band (centre, half width)."""
    noise.seed_set(seed + 3)
    c, w = band
    for v in bm.verts:
        sk = max(0.0, 1 - abs(z_of(v) - c) / w)
        if sk <= 0:
            continue
        h = Vector((v.co.x, v.co.y, 0))
        if h.length == 0:
            continue
        f = 0.5 + 0.5 * noise.noise(h * 140)
        v.co += h.normalized() * (out[0] + out[1] * f * f) * sk
        v.co.z -= drop * sk * f


def crust_material(name, gold, deep, edge, bare=None, rough=(0.4, 0.66), noise_scale=70,
                   bump=0.55, bump_scale=520, crumbs=0.0, ramp=(0.4, 0.62), edge_ramp=(0.51, 0.55)):
    """Golden batter with darker crisp ridges (pointiness), optional bare colour on the 'mask'
    attribute, oily roughness and fine crumb bump. All of it is baked to images later."""
    m, nt, b = new_material(name)
    tc = node(nt, "ShaderNodeTexCoord", (-1600, 0))
    geo = node(nt, "ShaderNodeNewGeometry", (-1600, -300))

    big = node(nt, "ShaderNodeTexNoise", (-1300, 200))
    big.inputs["Scale"].default_value = noise_scale
    big.inputs["Detail"].default_value = 6
    big.inputs["Roughness"].default_value = 0.6
    link(nt, tc, "Object", big, "Vector")
    rb = node(nt, "ShaderNodeValToRGB", (-1050, 200))
    rb.color_ramp.elements[0].position, rb.color_ramp.elements[1].position = ramp
    nt.links.new(big.outputs["Fac"], rb.inputs["Fac"])

    pt = node(nt, "ShaderNodeValToRGB", (-1300, -300))
    pt.color_ramp.elements[0].position, pt.color_ramp.elements[1].position = edge_ramp
    nt.links.new(geo.outputs["Pointiness"], pt.inputs["Fac"])

    def mix(loc, a_col=None, b_col=None):
        n = node(nt, "ShaderNodeMix", loc, data_type="RGBA")
        if a_col:
            [s for s in n.inputs if s.identifier == "A_Color"][0].default_value = srgb(a_col)
        if b_col:
            [s for s in n.inputs if s.identifier == "B_Color"][0].default_value = srgb(b_col)
        return n

    c1 = mix((-800, 200), gold, deep)
    link(nt, rb, "Color", c1, "Factor_Float")
    c2 = mix((-550, 100), None, edge)
    link(nt, c1, "Result_Color", c2, "A_Color")
    link(nt, pt, "Color", c2, "Factor_Float")
    last = c2
    if bare:
        attr = node(nt, "ShaderNodeAttribute", (-1600, 300), attribute_name="mask")
        c3 = mix((-300, 100), None, bare)
        link(nt, c2, "Result_Color", c3, "A_Color")
        link(nt, attr, "Fac", c3, "Factor_Float")
        last = c3
    link(nt, last, "Result_Color", b, "Base Color")

    rn = node(nt, "ShaderNodeTexNoise", (-800, -200))
    rn.inputs["Scale"].default_value = 160
    link(nt, tc, "Object", rn, "Vector")
    rmap = node(nt, "ShaderNodeMapRange", (-550, -200))
    rmap.inputs["To Min"].default_value, rmap.inputs["To Max"].default_value = rough
    nt.links.new(rn.outputs["Fac"], rmap.inputs["Value"])
    link(nt, rmap, "Result", b, "Roughness")

    fine = node(nt, "ShaderNodeTexNoise", (-800, -500))
    fine.inputs["Scale"].default_value = bump_scale
    fine.inputs["Detail"].default_value = 4
    link(nt, tc, "Object", fine, "Vector")
    vor = node(nt, "ShaderNodeTexVoronoi", (-800, -750))
    vor.inputs["Scale"].default_value = 300
    link(nt, tc, "Object", vor, "Vector")
    add = node(nt, "ShaderNodeMath", (-550, -600), operation="ADD")
    nt.links.new(fine.outputs["Fac"], add.inputs[0])
    nt.links.new(vor.outputs["Distance"], add.inputs[1])
    h = add.outputs[0]
    if crumbs:
        # breadcrumbs: sharp Voronoi cells, F1 smooth edges reversed
        cr = node(nt, "ShaderNodeTexVoronoi", (-800, -1000), feature="SMOOTH_F1")
        cr.inputs["Scale"].default_value = 420
        link(nt, tc, "Object", cr, "Vector")
        mul = node(nt, "ShaderNodeMath", (-550, -900), operation="MULTIPLY")
        nt.links.new(cr.outputs["Distance"], mul.inputs[0])
        mul.inputs[1].default_value = crumbs
        add2 = node(nt, "ShaderNodeMath", (-400, -700), operation="ADD")
        nt.links.new(h, add2.inputs[0])
        nt.links.new(mul.outputs[0], add2.inputs[1])
        h = add2.outputs[0]
    bmp = node(nt, "ShaderNodeBump", (-300, -500))
    bmp.inputs["Strength"].default_value = bump
    bmp.inputs["Distance"].default_value = 0.0004
    nt.links.new(h, bmp.inputs["Height"])
    link(nt, bmp, "Normal", b, "Normal")
    return m


def high_object(name, bm, mask=None):
    ob = mesh_object(name + "-high", bm)
    if mask is not None:
        attr = ob.data.attributes.new("mask", "FLOAT", "POINT")
        for i in range(len(ob.data.vertices)):
            attr.data[i].value = mask.get(i, 0.0)
    shade_smooth(ob)
    lo_z = min(v.co.z for v in ob.data.vertices)
    ob.data.transform(Matrix.Translation((0, 0, -lo_z)))
    return ob


def finish(name, high, material, target_tris, extras=(), tex=1024, coat=(0.12, 0.25)):
    """Decimate a copy of `high`, bake `material` onto it, join `extras`, delete `high`."""
    high.data.materials.append(material)
    me = high.data.copy()
    low = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(low)
    if "mask" in me.attributes:
        me.attributes.remove(me.attributes["mask"])
    me.calc_loop_triangles()
    mod = low.modifiers.new("dec", "DECIMATE")
    mod.ratio = min(1.0, target_tris / len(me.loop_triangles))
    select_only(low)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth(low)
    unwrap(low)
    mat = bake_maps(high, low, name, size=tex)
    b = mat.node_tree.nodes.get("Principled BSDF")
    b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = coat
    if extras:
        select_only(low, *extras, active=low)
        bpy.ops.object.join()
    bpy.data.objects.remove(high)
    low.name = name
    return low


def surface_hit(ob, x, y):
    """Top surface point and normal of `ob` above (x, y), or None."""
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get()
    tree = BVHTree.FromObject(ob, dg)
    loc, nrm, _, _ = tree.ray_cast(Vector((x, y, 1.0)), Vector((0, 0, -1)))
    return (loc, nrm) if loc else None


def outline_noise(bm, p, seed, amount=0.1, freq=3.0):
    """Wobble the outline in plan view, so a piece is hand-made, not a perfect shape."""
    noise.seed_set(seed + 9)
    for v in bm.verts:
        q = p[v.index]
        h = Vector((q.x, q.y, 0))
        if h.length < 1e-6:
            continue
        f = 1 + amount * noise.noise(h.normalized() * freq + Vector((seed, 0.3, 0.7)))
        v.co.x *= f
        v.co.y *= f
