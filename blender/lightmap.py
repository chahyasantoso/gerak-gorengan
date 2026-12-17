"""Studio light map: the studio's sweep and softboxes rendered as a 360 panorama from the cart's
middle, saved as Radiance .hdr for three.js (RGBELoader + PMREM) so reflections match the renders.

    .venv/bin/python lightmap.py            ->  models/studio.hdr  and  sheets/studio-lightmap.webp
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402

from lib import studio  # noqa: E402
from lib.common import BLENDER, MODELS, reset  # noqa: E402

RES = (768, 384)
CENTER = (0.1, 0.0, 1.0)  # middle of the gerobak, in Blender space


def main(samples=128):
    reset()
    studio.build(scale=1.6)
    for ob in bpy.data.objects:
        if ob.type == "LIGHT":
            ob.visible_camera = True
    cd = bpy.data.cameras.new("pano")
    cd.type = "PANO"
    cd.panorama_type = "EQUIRECTANGULAR"
    cam = bpy.data.objects.new("pano", cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = CENTER
    cam.rotation_euler = (math.radians(90), 0, math.radians(-90))  # looks along +x, z up
    s = bpy.context.scene
    s.camera = cam
    studio._setup_render(samples, RES)
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.view_settings.exposure = 0.0
    hdr = os.path.join(MODELS, "studio.hdr")
    s.render.image_settings.file_format = "HDR"
    s.render.filepath = hdr
    bpy.ops.render.render(write_still=True)
    # a small tone-mapped preview for the sheet folder
    img = bpy.data.images.load(hdr)
    s.view_settings.view_transform = "AgX"
    s.render.image_settings.file_format = "PNG"
    prev = os.path.join(BLENDER, ".build", "studio-lightmap.png")
    img.save_render(prev, scene=s)
    from PIL import Image
    Image.open(prev).convert("RGB").save(os.path.join(BLENDER, "sheets", "studio-lightmap.webp"), quality=80)
    print("lightmap", hdr, round(os.path.getsize(hdr) / 1024, 1), "KB")


if __name__ == "__main__":
    main()
