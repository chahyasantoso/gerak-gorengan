"""The shared studio: off-white sweep, soft key, fill and rim, and a camera framed on a bounding box.

The same light is used for every sheet and still, so assets are judged side by side.
"""
import math
import os

import bpy  # noqa: F401
import bmesh
import bpy
from mathutils import Vector

from .common import mesh_object, srgb

PAGE = "#F4F1EA"  # the site's page colour


def _setup_render(samples, res, transparent=False):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.02
    s.cycles.max_bounces = 12
    s.cycles.transparent_max_bounces = 12
    try:
        s.cycles.use_denoising = True
        s.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    s.render.resolution_x, s.render.resolution_y = res
    s.render.resolution_percentage = 100
    s.render.film_transparent = transparent
    s.view_settings.view_transform = "AgX"
    try:
        s.view_settings.look = "AgX - Punchy"
    except Exception:
        pass
    s.view_settings.exposure = 0.35
    s.render.image_settings.file_format = "PNG"


def _area(name, loc, target, size, energy, color="#FFF7EC", shape="DISK"):
    d = bpy.data.lights.new(name, "AREA")
    d.shape = shape
    d.size = size
    d.energy = energy
    d.color = srgb(color)[:3]
    ob = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    return ob


def build(scale=1.0, floor_z=0.0):
    """Sweep + lights sized for an object roughly `scale` metres across."""
    s = bpy.context.scene
    world = bpy.data.worlds.new("studio")
    s.world = world
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = srgb(PAGE)
    bg.inputs["Strength"].default_value = 0.35

    # Sweep: a floor that curves up into a wall behind, so there is no horizon line.
    bm = bmesh.new()
    w = 12 * scale
    prof = []
    depth, height, r = 6 * scale, 6 * scale, 2.0 * scale
    for i in range(12):
        prof.append(Vector((0, -depth + i * (depth / 11), 0)))
    for i in range(1, 17):
        a = (math.pi / 2) * i / 16
        prof.append(Vector((0, r * math.sin(a), r - r * math.cos(a))))
    prof.append(Vector((0, r, height)))
    left = [bm.verts.new(Vector((-w, p.y, p.z))) for p in prof]
    right = [bm.verts.new(Vector((w, p.y, p.z))) for p in prof]
    for i in range(len(prof) - 1):
        bm.faces.new((left[i], right[i], right[i + 1], left[i + 1]))
    sweep = mesh_object("sweep", bm)
    sweep.location = (0, 1.2 * scale, floor_z)
    for p in sweep.data.polygons:
        p.use_smooth = True
    mat = bpy.data.materials.new("sweep")
    b = mat.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = srgb(PAGE)
    b.inputs["Roughness"].default_value = 0.95
    sweep.data.materials.append(mat)

    t = (0, 0, floor_z + 0.25 * scale)
    k = scale
    _area("key", (-2.2 * k, -2.6 * k, 3.2 * k), t, 2.6 * k, 380 * k * k)
    _area("fill", (3.0 * k, -1.6 * k, 1.4 * k), t, 3.5 * k, 90 * k * k, "#F3F6FF")
    _area("rim", (1.0 * k, 3.0 * k, 2.6 * k), t, 1.8 * k, 220 * k * k)
    _area("top", (0, 0, 4.0 * k), t, 4.0 * k, 120 * k * k)
    return sweep


def camera(center, radius, elev_deg=22, azim_deg=-35, lens=85, aspect=1.0, fill=0.78):
    """A camera looking at `center`, far enough that a sphere of `radius` fills `fill` of the frame."""
    s = bpy.context.scene
    cam = s.camera
    if cam is None:
        cd = bpy.data.cameras.new("cam")
        cam = bpy.data.objects.new("cam", cd)
        s.collection.objects.link(cam)
        s.camera = cam
    cam.data.lens = lens
    cam.data.sensor_width = 36
    fov = 2 * math.atan(18 / lens)
    if aspect < 1:
        fov = 2 * math.atan(math.tan(fov / 2) * aspect)
    dist = radius / math.sin(fov / 2 * fill)
    e, a = math.radians(elev_deg), math.radians(azim_deg)
    off = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * dist
    cam.location = Vector(center) + off
    cam.rotation_euler = (Vector(center) - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_start = dist / 100
    cam.data.clip_end = dist * 50
    return cam


def bounds(objs):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        if o.type != "MESH":
            continue
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    return lo, hi


def render(path, samples=96, res=(800, 800)):
    _setup_render(samples, res)
    s = bpy.context.scene
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    return path
