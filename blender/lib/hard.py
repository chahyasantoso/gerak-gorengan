"""Helpers for hard-surface assets (the gerobak and props): bevelled boxes, rods, tiling textures
made with numpy, and simple materials that export to glTF as they are."""
import math
import os

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image

from .common import BUILD, link, mesh_object, new_material, node, select_only, srgb


def rbox(bm, lo, hi, bevel=0.0):
    """A box from corner `lo` to corner `hi`, optionally with bevelled edges, added to `bm`."""
    lo, hi = Vector(lo), Vector(hi)
    size = hi - lo
    res = bmesh.ops.create_cube(bm, size=1.0)
    vs = res["verts"]
    m = Matrix.Translation((lo + hi) / 2) @ Matrix.Diagonal((*size, 1.0))
    bmesh.ops.transform(bm, matrix=m, verts=vs)
    if bevel > 0:
        es = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=es, offset=min(bevel, min(size) * 0.45), segments=1,
                        profile=0.5, affect="EDGES", clamp_overlap=True)
    return vs


def rod(bm, a, b, radius, sides=8, caps=True):
    """A cylinder from point a to point b."""
    a, b = Vector(a), Vector(b)
    d = b - a
    res = bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=sides,
                                radius1=radius, radius2=radius, depth=d.length)
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation((a + b) / 2) @ rot, verts=res["verts"])
    return res["verts"]


def torus(bm, center, axis, major, minor, seg=32, ring=8):
    verts = []
    rows = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        row = []
        for j in range(ring):
            t = 2 * math.pi * j / ring
            r = major + minor * math.cos(t)
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), minor * math.sin(t))))
        rows.append(row)
    for i in range(seg):
        for j in range(ring):
            bm.faces.new((rows[i][j], rows[(i + 1) % seg][j], rows[(i + 1) % seg][(j + 1) % ring],
                          rows[i][(j + 1) % ring]))
    verts = [v for r in rows for v in r]
    rot = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=Matrix.Translation(center) @ rot, verts=verts)
    return verts


def obj(name, bm, material=None, smooth=False, origin=None):
    """Turn a bmesh into an object. `origin` moves the object's origin there, mesh unchanged."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ob = mesh_object(name, bm)
    if material:
        ob.data.materials.append(material)
    if smooth:
        for p in ob.data.polygons:
            p.use_smooth = True
    if origin is not None:
        o = Vector(origin)
        ob.data.transform(Matrix.Translation(-o))
        ob.location = o
    return ob


def join(name, objs):
    select_only(*objs, active=objs[0])
    bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = ob.data.name = name
    return ob


def cube_uv(ob, size=0.5):
    select_only(ob)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=size)
    bpy.ops.object.mode_set(mode="OBJECT")


# ---------- textures made with numpy (fast, seeded, tileable) ----------

def _smooth_noise(rng, h, w, cells):
    g = rng.random((cells[0] + 1, cells[1] + 1))
    g[-1, :], g[:, -1] = g[0, :], g[:, 0]  # wrap so the image tiles
    ys, xs = np.linspace(0, cells[0], h, endpoint=False), np.linspace(0, cells[1], w, endpoint=False)
    y0, x0 = ys.astype(int), xs.astype(int)
    fy, fx = ys - y0, xs - x0
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b = g[y0][:, x0], g[y0][:, x0 + 1]
    c, d = g[y0 + 1][:, x0], g[y0 + 1][:, x0 + 1]
    top = a + (b - a) * fx[None, :]
    bot = c + (d - c) * fx[None, :]
    return top + (bot - top) * fy[:, None]


def wood_image(name, light, dark, size=512, seed=7, rings=26):
    """Straight-grain wood running along U, as a tiling PNG in .build."""
    rng = np.random.default_rng(seed)
    n1 = _smooth_noise(rng, size, size, (6, 2))
    n2 = _smooth_noise(rng, size, size, (48, 6))
    v = np.linspace(0, 1, size, endpoint=False)[:, None]
    grain = np.sin((v * rings + n1 * 1.6 + n2 * 0.15) * 2 * np.pi) * 0.5 + 0.5
    grain = grain ** 2.2
    fleck = _smooth_noise(rng, size, size, (160, 12)) > 0.8
    t = np.clip(grain * 0.75 + n2 * 0.25 + fleck * 0.15, 0, 1)[..., None]
    lo, hi = np.array(_hex(light)), np.array(_hex(dark))
    img = (lo * (1 - t) + hi * t).astype(np.uint8)
    path = os.path.join(BUILD, f"{name}.png")
    Image.fromarray(img).save(path)
    return path


def stripe_image(name, a, b, stripes=8, size=512):
    """Vertical stripes across U, alternating two colours, with a soft woven texture."""
    rng = np.random.default_rng(3)
    u = np.linspace(0, 1, size, endpoint=False)
    band = (np.floor(u * stripes) % 2)[None, :].repeat(size, 0)
    weave = (_smooth_noise(rng, size, size, (128, 128)) - 0.5) * 18
    ca, cb = np.array(_hex(a)), np.array(_hex(b))
    img = ca * (1 - band[..., None]) + cb * band[..., None] + weave[..., None]
    path = os.path.join(BUILD, f"{name}.png")
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(path)
    return path


def _hex(h):
    h = h.lstrip("#")
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)]


# ---------- materials ----------

def image_material(name, path, rough=0.6, coat=0.0):
    m, nt, b = new_material(name)
    img = bpy.data.images.load(path)
    t = node(nt, "ShaderNodeTexImage", (-400, 200), image=img)
    link(nt, t, "Color", b, "Base Color")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    return m


def metal_material(name, hexcol, rough=0.3):
    m, nt, b = new_material(name)
    b.inputs["Base Color"].default_value = srgb(hexcol)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = rough
    return m


def glass_material(name):
    m, nt, b = new_material(name)
    b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    b.inputs["Roughness"].default_value = 0.02
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["IOR"].default_value = 1.5
    return m


def glow_material(name, hexcol, strength):
    m, nt, b = new_material(name)
    b.inputs["Base Color"].default_value = srgb(hexcol)
    b.inputs["Emission Color"].default_value = srgb(hexcol)
    b.inputs["Emission Strength"].default_value = strength
    b.inputs["Roughness"].default_value = 0.3
    return m
