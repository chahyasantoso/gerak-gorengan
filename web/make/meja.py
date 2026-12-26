# The claw machine's deck (capit.js, mesin.js): the gerobak's own body, its rail and the slats below, cut from cart-front so
# that it repeats sideways. Run after the cart's picture has changed: python web/make/meja.py, then avif.py meja
import pathlib

import numpy as np
from PIL import Image, ImageFilter

LEFT, TOP, RIGHT, BOTTOM = 1053, 774, 1424, 1178  # ten slats, clear of the wheel and its shadow; also in styles.css
SLAT = 37
LIGHT = 1.45  # the cart stands in the night market, the pile in daylight

folder = pathlib.Path(__file__).parent.parent / "img"
cart = np.asarray(Image.open(folder / "cart-front.webp").convert("RGB"), dtype=np.float32)
wide = cart[TOP:BOTTOM, LEFT - SLAT : RIGHT]
# The lamp lights one side more than the other: level that out, slat by slat.
glow = np.stack([np.convolve(wide[..., c].mean(0), np.ones(SLAT) / SLAT, "same") for c in range(3)], axis=-1)
x = np.arange(wide.shape[1])
trend = np.stack([np.polyval(np.polyfit(x[SLAT:-SLAT], glow[SLAT:-SLAT, c], 2), x) for c in range(3)], axis=-1)
wide *= trend.mean(0) / trend
# The last slat fades into the one before the first, so that the next tile goes on where this one ends.
tile = wide[:, SLAT:].copy()
fade = np.linspace(0, 1, SLAT)[None, :, None]
tile[:, -SLAT:] = tile[:, -SLAT:] * (1 - fade) + wide[:, :SLAT] * fade
deck = Image.fromarray(np.clip(tile * LIGHT, 0, 255).astype(np.uint8))
# It is seen from close by.
deck = deck.resize((deck.width * 2, deck.height * 2), Image.LANCZOS).filter(ImageFilter.UnsharpMask(2, 90, 1))
deck.save(folder / "meja.webp", quality=90, method=6)
