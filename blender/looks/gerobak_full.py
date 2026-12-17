"""Still of the whole gerobak with its props and the pile pieces in its six trays, as the test page
places them.

    .venv/bin/python looks/gerobak_full.py   ->  looks/gerobak-full.webp
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bpy  # noqa: E402

from lib import studio  # noqa: E402
from lib.common import BLENDER, BUILD, reset  # noqa: E402

KINDS = ["tahu-isi", "pisang-goreng", "bakwan", "cireng", "risoles", "mendoan"]
# (x, y, yaw) inside a tray, in the tray's own Blender space; the page uses the same spots
SPOTS = [(-0.058, -0.05, 0.3), (0.058, -0.05, -0.5), (-0.058, 0.05, 2.6), (0.058, 0.05, 1.9)]


def imported(path):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.context.scene.objects if o not in before]


def main(out=os.path.join(BLENDER, "looks", "gerobak-full.webp"), samples=96):
    reset()
    cart = {o.name: o for o in imported(os.path.join(BUILD, "gerobak.raw.glb"))}
    if os.path.exists(os.path.join(BUILD, "props.raw.glb")):
        imported(os.path.join(BUILD, "props.raw.glb"))
    for i, kind in enumerate(KINDS):
        tray = cart[f"tray-{i + 1}"]
        meshes = [o for o in imported(os.path.join(BUILD, f"{kind}-pile.raw.glb")) if o.type == "MESH"]
        for j, m in enumerate(meshes):
            m.parent = None
            x, y, yaw = SPOTS[j % len(SPOTS)]
            m.rotation_mode = "XYZ"
            m.parent = tray
            m.matrix_parent_inverse.identity()
            m.location = (x, y, 0.004)
            m.rotation_euler = (0, 0, yaw)
    studio.build(scale=1.6)
    studio.camera((0.12, 0, 0.92), 1.2, elev_deg=15, azim_deg=-32, lens=60, aspect=1.25, fill=0.84)
    png = out.replace(".webp", ".png")
    studio.render(png, samples=samples, res=(1500, 1200))
    from PIL import Image
    Image.open(png).save(out, quality=86)
    os.remove(png)
    print("still", out)


if __name__ == "__main__":
    main()
