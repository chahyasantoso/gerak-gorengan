"""Look test: tahu isi on the enamel plate, in the studio light, from the exported models.

python blender/looks/look_test.py  ->  blender/looks/look-test.png (+ look-test-close.png)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
from PIL import Image  # noqa: E402

from lib import studio  # noqa: E402
from lib.common import BUILD, LOOKS, reset  # noqa: E402


def load(name):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(BUILD, f"{name}.raw.glb"))
    return [o for o in bpy.context.scene.objects if o not in before]


def main():
    reset()
    plate = load("plate")
    tahu = load("tahu-isi")
    plate_top = 0.0040  # the plate's well, from assets/plate.py
    for o in tahu:
        if o.parent is None:
            o.location = Vector((0.004, 0.006, plate_top))
            o.rotation_euler = (0, 0, math.radians(-18))
    studio.build(scale=0.5, floor_z=0.0)
    w, h = 1600, 1000
    studio.camera(Vector((0, 0, 0.02)), 0.112, elev_deg=30, azim_deg=-28, lens=70, fill=0.9)
    studio.render(os.path.join(LOOKS, "look-test.png"), samples=128, res=(w, h))
    studio.camera(Vector((0.004, -0.008, 0.024)), 0.036, elev_deg=16, azim_deg=-12, lens=100, fill=0.9)
    studio.render(os.path.join(LOOKS, "look-test-close.png"), samples=128, res=(w, h))
    for n in ("look-test", "look-test-close"):  # keep the repo light: WebP, the PNG stays in .build
        src = os.path.join(LOOKS, n + ".png")
        Image.open(src).save(os.path.join(LOOKS, n + ".webp"), quality=90)
        os.replace(src, os.path.join(BUILD, n + ".png"))


if __name__ == "__main__":
    main()
