"""Export to glTF, compress for the web, and report sizes against the budget.

Blender writes the .glb with WebP textures. The pip build of Blender has no Draco library, so
mesh compression is a second step with glTF Transform (`npx @gltf-transform/cli`), which three.js
reads with its DRACOLoader.
"""
import json
import os
import shutil
import subprocess

import bpy

from .common import BUILD, MODELS, SHEETS, select_only, tri_count

GLTF_TRANSFORM = ["npx", "--yes", "@gltf-transform/cli@4.5.1"]


def export(objs, name, quality=82):
    raw = os.path.join(BUILD, f"{name}.raw.glb")
    select_only(*objs)
    bpy.ops.export_scene.gltf(
        filepath=raw,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=quality,
        export_cameras=False,
        export_lights=False,
    )
    out = os.path.join(MODELS, f"{name}.glb")
    if shutil.which("npx"):
        subprocess.run(GLTF_TRANSFORM + ["draco", raw, out], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        shutil.copy(raw, out)
    return raw, out


def report(name, objs, out, budget):
    tris = sum(tri_count(o) for o in objs if o.type == "MESH")
    images = sorted({(i.name, i.size[0], i.size[1]) for i in bpy.data.images if i.users and i.size[0] > 0
                     and not i.name.endswith("-bakeholder")})
    kb = round(os.path.getsize(out) / 1024, 1)
    ok = tris <= budget["tris"] and kb <= budget["kb"]
    r = {"name": name, "tris": tris, "kb": kb, "budget": budget, "ok": ok,
         "textures": [f"{n} {w}x{h}" for n, w, h in images]}
    with open(os.path.join(SHEETS, f"{name}.json"), "w") as f:
        json.dump(r, f, indent=2)
    return r
