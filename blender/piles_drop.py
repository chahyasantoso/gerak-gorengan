"""Piles: drop the light pile pieces into the gerobak's six trays with Blender's rigid-body physics
and save where each one came to rest, so the site draws them as instances.

    .venv/bin/python piles_drop.py [kind ...]   ->  models/piles.json (one kind: .build/piles-test.json)

The sim runs ten times larger than life (Bullet is unsteady with centimetre objects), one tray at a
time side by side, away from the origin, each with invisible walls just outside its rim. Output is in each tray's own
space, already in three.js axes (y up): {"tray-1": {"kind": ..., "pieces": [[v, x, y, z, qx, qy, qz, qw], ...]}}.
"""
import json
import math
import os
import sys
import zlib

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Euler, Matrix, Vector  # noqa: E402

from lib.common import BLENDER, BUILD, MODELS, reset, seed  # noqa: E402

S = 10.0                    # sim scale
FRAMES = 160
KINDS = ["tahu-isi", "pisang-goreng", "bakwan", "cireng", "risoles", "mendoan"]
COUNT = {"tahu-isi": 13, "pisang-goreng": 12, "bakwan": 10, "cireng": 15, "risoles": 12, "mendoan": 11}


def imported(path):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.scene.objects if o not in before]


def rigid(ob, kind, shape, mass=1.0):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.rigidbody.object_add()
    rb = ob.rigid_body
    rb.type = kind
    rb.collision_shape = shape
    rb.mass = mass
    rb.friction = 0.9
    rb.restitution = 0.02
    rb.use_margin = True
    rb.collision_margin = 0.004
    if kind == "ACTIVE":
        rb.linear_damping = 0.35
        rb.angular_damping = 0.6
    ob.select_set(False)


def main():
    reset()
    scene = bpy.context.scene
    bpy.ops.rigidbody.world_add()
    w = scene.rigidbody_world
    w.substeps_per_frame = 30
    w.solver_iterations = 30
    w.point_cache.frame_start, w.point_cache.frame_end = 1, FRAMES
    scene.frame_start, scene.frame_end = 1, FRAMES

    cart = {o.name: o for o in imported(os.path.join(BUILD, "gerobak.raw.glb"))}
    sims = []
    only = sys.argv[1:]
    for i, kind in enumerate(KINDS):
        if only and kind not in only:
            continue
        tray_src = cart[f"tray-{i + 1}"]
        tray = tray_src.copy()
        tray.data = tray_src.data.copy()
        scene.collection.objects.link(tray)
        tray.parent = None
        tray.matrix_world = Matrix.Translation(((i + 1) * 12.0, 0, 0)) @ Matrix.Scale(S, 4)
        bpy.context.view_layer.update()
        # bake the scale into the mesh so the physics sees a plain object
        tray.data.transform(Matrix.Scale(S, 4))
        tray.matrix_world = Matrix.Translation(((i + 1) * 12.0, 0, 0))
        rigid(tray, "PASSIVE", "MESH")
        lo = Vector([min(v.co[k] for v in tray.data.vertices) for k in range(3)])
        hi = Vector([max(v.co[k] for v in tray.data.vertices) for k in range(3)])
        bpy.ops.mesh.primitive_cube_add(size=1, location=((i + 1) * 12.0 + (lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z - 5.0))
        floor = bpy.context.active_object
        floor.scale = (hi.x - lo.x + 8.0, hi.y - lo.y + 8.0, 10.0)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        floor.hide_render = True
        rigid(floor, "PASSIVE", "BOX")
        # thick walls (thin ones let a sliding piece push through), inner faces on the rim
        T = 3.0
        for (cx, cy, sx, sy) in (((lo.x + hi.x) / 2, lo.y - T / 2, hi.x - lo.x + 2 * T, T),
                                 ((lo.x + hi.x) / 2, hi.y + T / 2, hi.x - lo.x + 2 * T, T),
                                 (lo.x - T / 2, (lo.y + hi.y) / 2, T, hi.y - lo.y + 2 * T),
                                 (hi.x + T / 2, (lo.y + hi.y) / 2, T, hi.y - lo.y + 2 * T)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=((i + 1) * 12.0 + cx, cy, 20.0))
            wall = bpy.context.active_object
            wall.scale = (sx, sy, 40.0)
            bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
            wall.hide_render = True
            rigid(wall, "PASSIVE", "BOX")

        versions = sorted((o for o in imported(os.path.join(BUILD, f"{kind}-pile.raw.glb")) if o.type == "MESH"),
                          key=lambda o: o.name)
        centres = []
        for v in versions:
            v.parent = None
            v.data.transform(Matrix.Scale(S, 4))
            # put the origin at the middle of the piece, so Bullet's centre of mass is inside it
            c = Vector([(min(p.co[k] for p in v.data.vertices) + max(p.co[k] for p in v.data.vertices)) / 2 for k in range(3)])
            v.data.transform(Matrix.Translation(-c))
            centres.append(c)
            v.matrix_world = Matrix.Translation((0, -50, 0))
            v.hide_render = True
        rnd = seed(zlib.crc32(kind.encode()))
        size = max(max(max(v.co[k] for v in o.data.vertices) - min(v.co[k] for v in o.data.vertices) for k in range(3))
                   for o in versions)
        n = COUNT[kind]
        pieces = []
        for k in range(n):
            # one piece per height step so nothing starts overlapping; they land in a heap
            x = lo.x + (hi.x - lo.x) * rnd.uniform(0.22, 0.78)
            y = lo.y + (hi.y - lo.y) * rnd.uniform(0.25, 0.75)
            z = hi.z + size * 0.9 + k * size * 1.1
            vi = k % len(versions)
            ob = bpy.data.objects.new(f"{kind}-{k}", versions[vi].data)
            scene.collection.objects.link(ob)
            ob.location = ((i + 1) * 12.0 + x, y, z)
            ob.rotation_euler = Euler((rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25), rnd.uniform(0, 2 * math.pi)))
            rigid(ob, "ACTIVE", "CONVEX_HULL", mass=0.3)
            pieces.append((vi, ob, centres[vi]))
        sims.append((kind, i, tray_src, pieces))

    for f in range(1, FRAMES + 1):
        scene.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()

    out, report = {}, {}
    for kind, i, tray_src, pieces in sims:
        rows_out, dropped = [], 0
        for vi, ob, c in pieces:
            m = ob.evaluated_get(dg).matrix_world @ Matrix.Translation(-c)
            loc, rot, _ = m.decompose()
            local = (loc - Vector(((i + 1) * 12.0, 0, 0))) / S   # tray space, Blender axes
            if local.z < -0.005 or local.z > 0.12:
                dropped += 1
                continue
            # Blender (x, y, z) -> three.js (x, z, -y); same for the quaternion's vector part
            rows_out.append([vi, round(local.x, 4), round(local.z, 4), round(-local.y, 4),
                             round(rot.x, 4), round(rot.z, 4), round(-rot.y, 4), round(rot.w, 4)])
        out[tray_src.name] = {"kind": kind, "pieces": rows_out}
        report[kind] = (len(rows_out), dropped)
    path = os.path.join(MODELS, "piles.json") if not only else os.path.join(BUILD, "piles-test.json")
    with open(path, "w") as fh:
        json.dump(out, fh, separators=(",", ":"))
    print("piles", path, round(os.path.getsize(path) / 1024, 1), "KB", report)


if __name__ == "__main__":
    main()
