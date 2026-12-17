"""The loading poster: the opening scene as a still, shown until the 3D is ready, then faded out.

    .venv/bin/python looks/poster.py   ->  ../etalase/poster/poster-wide.webp, poster-tall.webp

The camera is the page's opening framing (content.js `stage` for scene 1) at 16:9 and at 9:16,
with the lamp off as the page starts. The sweep only catches the shadow and the film is clear,
so the still lays over the page's own colour and the canvas takes over with no change of ground.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
from PIL import Image  # noqa: E402

from lib import studio  # noqa: E402
from lib.common import BUILD  # noqa: E402
from looks.scenes import CART, cart_scene, lamp, shifted  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "etalase", "poster")
PAGE = (0xF4, 0xF1, 0xEA)
# scene 1's camera in content.js
RADIUS, ELEV, AZIM, LENS, FILL, SIDE = 1.0, 12, -32, 50, 0.4, -1.2


def frame(aspect):
    """The page's `stage` for scene 1: off to the side on a wide screen; centred and raised on a tall one."""
    if aspect >= 1:
        return shifted(CART, AZIM, SIDE), FILL
    half = math.atan(18 / LENS)
    across = math.atan(math.tan(half) * aspect)
    fill = min(0.88, FILL * 2)
    dist = RADIUS / math.sin(across * fill)
    lift = 0.3 * dist * math.tan(half)
    return CART - Vector((0, 0, lift)), fill


def poster(name, res, samples):
    cart_scene()
    lamp(False)
    sweep = bpy.data.objects.get("sweep")
    sweep.is_shadow_catcher = True
    aspect = res[0] / res[1]
    center, fill = frame(aspect)
    studio.camera(center, RADIUS, elev_deg=ELEV, azim_deg=AZIM, lens=LENS, aspect=aspect, fill=fill)
    studio._setup_render(samples, res, transparent=True)
    png = os.path.join(BUILD, f"poster-{name}.png")
    bpy.context.scene.render.filepath = png
    bpy.ops.render.render(write_still=True)
    shot = Image.open(png).convert("RGBA")
    ground = Image.new("RGBA", shot.size, PAGE + (255,))
    os.makedirs(OUT, exist_ok=True)
    out = os.path.join(OUT, f"poster-{name}.webp")
    Image.alpha_composite(ground, shot).convert("RGB").save(out, quality=78, method=6)
    print("poster", out, round(os.path.getsize(out) / 1024), "KB")


if __name__ == "__main__":
    quick = "--quick" in sys.argv
    poster("wide", (1920, 1080), 12 if quick else 48)
    poster("tall", (1080, 1920), 12 if quick else 48)
