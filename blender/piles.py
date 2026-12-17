"""Pile pieces: four light versions of each gorengan for the piles in the glass case.

python blender/piles.py [name ...]   (no names: all six)

Each version is the hero model (blender/.build/<name>.raw.glb, so build.py runs first) cut down to
about 800 triangles and bent, squashed and warped a little, so a pile never shows the same piece
twice. The hero is cut down once, re-baked onto fresh UVs at 512 px, then copied four times, so all four
share one small texture set.
Writes models/<name>-pile.glb (four meshes, one material), blender/sheets/<name>-pile.json and
blender/sheets/piles.webp (all six kinds, four versions each, side by side).
"""
import json
import zlib
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector, noise  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

from lib import export, studio  # noqa: E402
from lib.bake import bake_maps, unwrap  # noqa: E402
from lib.common import BUILD, SHEETS, reset, seed, select_only, shade_smooth, tri_count  # noqa: E402

KINDS = ["tahu-isi", "pisang-goreng", "bakwan", "cireng", "risoles", "mendoan"]
VERSIONS = 4
TRIS = 800
TEX = 512
BUDGET = {"tris": VERSIONS * TRIS, "kb": 100}


def load(name):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(BUILD, f"{name}.raw.glb"))
    objs = [o for o in bpy.context.scene.objects if o not in before]
    meshes = [o for o in objs if o.type == "MESH"]
    for o in meshes:  # drop any glTF empties, keep world placement
        m = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = m
    for o in objs:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    select_only(*meshes)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return hero


def welded(hero, name):
    """glTF splits vertices along UV seams; weld them so the cut-down copy has no cracks."""
    import bmesh
    me = hero.data.copy()
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me)
    bm.free()
    if me.has_custom_normals:
        me.free_normals_split() if hasattr(me, "free_normals_split") else None
    ob = bpy.data.objects.new(f"{name}-pile", me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def bounds(ob):
    vs = [v.co for v in ob.data.vertices]
    lo = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    hi = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    return lo, hi


def light_copy(hero, name):
    """Cut the hero down once, give it fresh UVs and bake the hero's look onto it at TEX size."""
    ob = welded(hero, name)
    me = ob.data
    if me.has_custom_normals:
        select_only(ob)
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    me.calc_loop_triangles()
    mod = ob.modifiers.new("dec", "DECIMATE")
    mod.ratio = min(1.0, (TRIS - 20) / len(me.loop_triangles))
    select_only(ob)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    shade_smooth(ob)
    while len(me.uv_layers):
        me.uv_layers.remove(me.uv_layers[0])
    me.uv_layers.new(name="UVMap")
    unwrap(ob)
    coat = (0.0, 0.3)
    for m in hero.data.materials:
        b = m and m.node_tree and m.node_tree.nodes.get("Principled BSDF")
        if b and b.inputs["Coat Weight"].default_value > 0:
            coat = (b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value)
            break
    me.materials.clear()
    me.materials.append(bpy.data.materials.new(name + "-pile-tmp"))
    mat = bake_maps(hero, ob, f"{name}-pile", size=TEX, extrusion=0.0015, ray=0.004)
    b = mat.node_tree.nodes.get("Principled BSDF")
    b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = coat
    return ob


def version(base, name, i, rnd):
    """A bent, squashed and warped copy of `base`, sharing its UVs and material."""
    me = base.data.copy()
    ob = bpy.data.objects.new(f"{name}-pile-{i + 1}", me)
    bpy.context.scene.collection.objects.link(ob)
    lo, hi = bounds(ob)
    size = hi - lo
    mid = (lo + hi) / 2
    sx, sy, sz = rnd.uniform(0.84, 1.12), rnd.uniform(0.86, 1.12), rnd.uniform(0.8, 1.1)
    bend = rnd.choice((-1, 1)) * rnd.uniform(0.15, 0.45)  # radians across the length
    warp = 0.045 * max(size.x, size.y)
    off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), rnd.uniform(0, 50)))
    freq = 2.2 / max(size.x, size.y)
    for v in me.vertices:
        p = v.co - Vector((mid.x, mid.y, lo.z))
        p = Vector((p.x * sx, p.y * sy, p.z * sz))
        t = p.x / max(size.x, 1e-6)  # -0.5 .. 0.5 along the length
        a = bend * t
        p = Vector((p.x * math.cos(a) - p.y * math.sin(a), p.x * math.sin(a) + p.y * math.cos(a), p.z))
        p.z += abs(t) * abs(bend) * 0.15 * size.x  # ends lift a little as it bends
        p += noise.noise_vector(p * freq + off) * warp
        v.co = p
    lo2, _ = bounds(ob)
    for v in me.vertices:  # rest on z = 0
        v.co.z -= lo2.z
    me.update()
    return ob


def build(name):
    reset()
    rnd = seed(zlib.crc32(name.encode()) % 1000)
    hero = load(name)
    base = light_copy(hero, name)
    bpy.data.objects.remove(hero)
    vs = [version(base, name, i, rnd) for i in range(VERSIONS)]
    bpy.data.objects.remove(base)
    gap = 0
    for o in vs:  # lay them out in a row for the export preview; the site places them itself
        lo, hi = bounds(o)
        gap = max(gap, (hi - lo).x)
    for i, o in enumerate(vs):
        o.location.x = (i - (VERSIONS - 1) / 2) * gap * 1.15
    raw, out = export.export(vs, f"{name}-pile", quality=70)
    r = export.report(f"{name}-pile", vs, out, BUDGET)
    r["per_version"] = [tri_count(o) for o in vs]
    with open(os.path.join(SHEETS, f"{name}-pile.json"), "w") as f:
        json.dump(r, f, indent=2)
    print(json.dumps(r))
    # one render of the row
    studio.build(scale=gap * VERSIONS * 1.4, floor_z=0.0)
    radius = gap * VERSIONS * 1.15 / 2
    studio.camera(Vector((0, 0, gap * 0.12)), radius, elev_deg=30, azim_deg=-8, lens=70,
                  aspect=3.0, fill=0.95)
    p = os.path.join(BUILD, f"{name}-pile.png")
    studio.render(p, samples=48, res=(1200, 400))
    return p, r


def sheet(rows):
    w, h = 1200, 400
    out = Image.new("RGB", (w, h * len(rows) + 40), (244, 241, 234))
    d = ImageDraw.Draw(out)
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 18)
    except OSError:
        font = ImageFont.load_default()
    d.text((10, 10), "pile pieces: four versions of each, about 800 triangles", fill=(28, 26, 23), font=font)
    for i, (name, p, r) in enumerate(rows):
        out.paste(Image.open(p).convert("RGB"), (0, 40 + i * h))
        d.text((10, 48 + i * h), f"{name}  {r['tris']} tris, {r['kb']} KB", fill=(90, 84, 76), font=font)
    path = os.path.join(SHEETS, "piles.webp")
    out.save(path, quality=86)
    return path


if __name__ == "__main__":
    names = [a for a in sys.argv[1:] if not a.startswith("--")] or KINDS
    rows = []
    for n in names:
        p, r = build(n)
        rows.append((n, p, r))
    if not sys.argv[1:]:
        print("sheet", sheet(rows))
