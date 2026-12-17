"""Turntable sheet: the exported .glb loaded back in, rendered from 8 angles and one close-up.

Rendering the re-imported file, not the working scene, is the round-trip check: what is on the
sheet is what the web gets (before mesh compression, which only quantises positions).
"""
import os

import bpy
from PIL import Image, ImageDraw, ImageFont

from . import studio
from .common import BUILD, SHEETS, reset


def load(glb):
    bpy.ops.import_scene.gltf(filepath=glb)
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def turntable(name, glb, tile=480, samples=64, elev=24, closeup_elev=40, quick=False):
    reset()
    objs = load(glb)
    lo, hi = studio.bounds(objs)
    size = max(hi - lo)
    studio.build(scale=size * 2.2, floor_z=lo.z)
    center = (lo + hi) / 2
    radius = max(hi - lo) / 2 * 1.08
    tiles = []
    if quick:
        studio.camera(center, radius, elev_deg=elev, azim_deg=-35, fill=0.82)
        p = os.path.join(BUILD, f"{name}-quick.png")
        studio.render(p, samples=samples, res=(720, 720))
        studio.camera(center, radius * 0.45, elev_deg=closeup_elev, azim_deg=-20, lens=100, fill=0.9)
        studio.render(p.replace("quick", "quick-close"), samples=samples, res=(720, 720))
        return p
    for i in range(8):
        studio.camera(center, radius, elev_deg=elev, azim_deg=-35 + i * 45, fill=0.82)
        p = os.path.join(BUILD, f"{name}-tt{i}.png")
        studio.render(p, samples=samples, res=(tile, tile))
        tiles.append((p, f"{-35 + i * 45:+d}°"))
    studio.camera(center, radius * 0.45, elev_deg=closeup_elev, azim_deg=-20, lens=100, fill=0.9)
    p = os.path.join(BUILD, f"{name}-close.png")
    studio.render(p, samples=samples * 2, res=(tile, tile))
    tiles.append((p, "close-up"))

    sheet = Image.new("RGB", (tile * 3, tile * 3 + 40), (244, 241, 234))
    d = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("DejaVuSans.ttf", 18)
    except OSError:
        font = ImageFont.load_default()
    for i, (p, label) in enumerate(tiles):
        im = Image.open(p).convert("RGB")
        x, y = (i % 3) * tile, (i // 3) * tile + 40
        sheet.paste(im, (x, y))
        d.text((x + 10, y + 8), label, fill=(90, 84, 76), font=font)
    d.text((10, 10), f"{name}  (re-imported .glb, studio light)", fill=(28, 26, 23), font=font)
    out = os.path.join(SHEETS, f"{name}.webp")
    sheet.save(out, quality=88)
    return out
