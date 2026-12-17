"""The six scene stills of Etalase 3D, rendered in Cycles: the look check before the website, then the
loading poster and the reduced-motion version of each scene.

    .venv/bin/python looks/scenes.py [n ...]   ->  looks/scene-1-pembuka.webp .. scene-6-tutup.webp

Text and buttons are the website's job, so each still leaves room where the scene puts its words.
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
from looks.gerobak_full import build_cart, imported  # noqa: E402

RES = (1920, 1080)
ASPECT = RES[0] / RES[1]
CART = Vector((0.0, 0.0, 0.9))       # middle of the cart, awning included
CASE = Vector((0.24, 0.0, 1.02))     # middle of the glass case


def shifted(center, azim_deg, sideways):
    """`center` moved along the camera's right-hand direction, so the subject sits off to one side."""
    a = math.radians(azim_deg)
    return center + Vector((math.cos(a), math.sin(a), 0)) * sideways


def lamp(on):
    for m in bpy.data.materials:
        if m.name.startswith("lamp-glow") and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == "BSDF_PRINCIPLED":
                    n.inputs["Emission Strength"].default_value = 6.0 if on else 0.0


def dim(k):
    for o in bpy.context.scene.objects:
        if o.type == "LIGHT":
            o.data.energy *= k
    bg = bpy.context.scene.world.node_tree.nodes.get("Background")
    bg.inputs["Strength"].default_value *= k


def glass_front(visible):
    for o in bpy.context.scene.objects:
        if o.name.startswith("glass-front"):
            o.hide_render = not visible


def cart_scene():
    build_cart()
    studio.build(scale=1.6)


def pembuka():
    # three-quarter view, the cart small on the right; the big word "Gorengan." sits on the left
    cart_scene()
    studio.camera(shifted(CART, -32, -1.2), 1.0, elev_deg=12, azim_deg=-32, lens=50, aspect=ASPECT, fill=0.4)


def putar():
    # turned straight on, the camera closing in on the case
    cart_scene()
    studio.camera(CASE + Vector((-0.12, 0, 0.0)), 0.72, elev_deg=8, azim_deg=0, lens=60, aspect=ASPECT, fill=0.9)


def masuk():
    # through the glass: the front pane gone, the six trays in two rows; names run down the left
    cart_scene()
    glass_front(False)
    studio.camera(shifted(CASE + Vector((0, 0, -0.06)), 0, -0.07), 0.42, elev_deg=30, azim_deg=0, lens=40,
                  aspect=ASPECT, fill=0.9)


def satu():
    # one piece on the enamel plate, the studio washed in its tint; name and price on the left
    reset()
    imported(os.path.join(BUILD, "plate.raw.glb"))
    for o in imported(os.path.join(BUILD, "tahu-isi.raw.glb")):
        if o.parent is None:
            o.location = Vector((0.004, 0.006, 0.004))
            o.rotation_euler = (0, 0, math.radians(-18))
    studio.build(scale=0.5)
    bpy.data.materials["sweep"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (
        0.93, 0.80, 0.62, 1.0)   # tahu's tint
    studio.camera(shifted(Vector((0, 0, 0.02)), -22, -0.08), 0.15, elev_deg=24, azim_deg=-22, lens=70,
                  aspect=ASPECT, fill=0.7)


def ambil():
    # the case full of piles, close; the bag pill sits top right
    cart_scene()
    studio.camera((0.24, 0, 1.0), 0.45, elev_deg=24, azim_deg=-18, lens=60, aspect=ASPECT, fill=0.95)


def tutup():
    # closing time: pulled back, lamp out, the cart side on, heading off to the right; "Sampai besok." on the left
    cart_scene()
    lamp(False)
    dim(0.45)
    studio.camera(shifted(CART, 0, -1.1), 1.0, elev_deg=4, azim_deg=0, lens=50, aspect=ASPECT, fill=0.42)


SCENES = [("1-pembuka", pembuka), ("2-putar", putar), ("3-masuk", masuk), ("4-satu", satu),
          ("5-ambil", ambil), ("6-tutup", tutup)]


def main(which, samples=96):
    for name, fn in SCENES:
        if which and name[0] not in which:
            continue
        fn()
        png = os.path.join(BUILD, f"scene-{name}.png")
        studio.render(png, samples=samples, res=RES)
        out = os.path.join(LOOKS, f"scene-{name}.webp")
        Image.open(png).save(out, quality=86)
        print("scene", out, round(os.path.getsize(out) / 1024), "KB")


if __name__ == "__main__":
    main([a for a in sys.argv[1:] if not a.startswith("-")], samples=24 if "--quick" in sys.argv else 64)
