"""Group still: all six pieces side by side in the studio light, from the exported models.

python blender/looks/group.py  ->  blender/looks/group.webp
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

# name, (x, y), turn in degrees: back row then front row
LAYOUT = [
    ("pisang-goreng", (-0.125, 0.06), 20),
    ("bakwan", (0.0, 0.065), 0),
    ("mendoan", (0.13, 0.06), -12),
    ("tahu-isi", (-0.12, -0.06), -18),
    ("risoles", (0.0, -0.065), 8),
    ("cireng", (0.115, -0.06), 30),
]


def load(name):
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(BUILD, f"{name}.raw.glb"))
    return [o for o in bpy.context.scene.objects if o not in before]


def main():
    reset()
    for name, (x, y), turn in LAYOUT:
        for o in load(name):
            if o.parent is None:
                o.location = Vector((x, y, 0.0))
                o.rotation_euler = (0, 0, math.radians(turn))
    studio.build(scale=1.0, floor_z=0.0)
    w, h = 1800, 1100
    studio.camera(Vector((0, -0.005, 0.0)), 0.2, elev_deg=34, azim_deg=-14, lens=70, fill=0.92)
    src = os.path.join(LOOKS, "group.png")
    studio.render(src, samples=128, res=(w, h))
    Image.open(src).save(os.path.join(LOOKS, "group.webp"), quality=90)
    os.replace(src, os.path.join(BUILD, "group.png"))


if __name__ == "__main__":
    main()
