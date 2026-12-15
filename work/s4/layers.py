# Builds section 4's parallax layers from their sources.
# python -I work/s4/layers.py <scene-74 market> <cart_empty.png> <scene-71 cart photo> <scene-69 street> <site/img>
# market.jpg: the wide night market (the end of the pull-back fills the camera with it), sized so it
#   stays sharp at its start size, 1/0.85 of the camera.
# cart.webp: the empty cart on a canvas PAD px wider on each side than cart_empty.png (2560 x 2048),
#   darkened towards its wheels for the night, a little warmer, standing in its shadow: the shadow Flow's
#   cart (scene-71) casts on the street, measured against the same street without it (scene-69) and
#   fitted to this cart's wheel and leg, with the parts that comparison cannot see drawn in (the
#   ground under the body, the tyre's and the leg's contact).
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

market_src, cart_src, photo_src, street_src, out_dir = sys.argv[1:6]
out = Path(out_dir)
PAD = 256

market = Image.open(market_src).convert("RGB")
market.resize((2264, 1274), Image.LANCZOS).save(out / "market.jpg", quality=82, optimize=True)

# --- The cart, graded: 0.9 down to the case's floor (y 1028), then down to 0.6 at the wheel's bottom.
cart = np.asarray(Image.open(cart_src).convert("RGBA")).astype(float)
size = cart.shape[0]
y = np.arange(size)[:, None]
light = np.where(y <= 1028, 0.9, 0.9 - 0.3 * np.clip((y - 1028) / (1945 - 1028), 0, 1))
cart[..., :3] *= light[..., None] * np.array([1.0, 0.97, 0.92])
W, H = size + 2 * PAD, size
canvas = np.zeros((H, W, 4))
canvas[:, PAD : PAD + size] = cart
cart_img = Image.fromarray(np.clip(canvas, 0, 255).astype(np.uint8), "RGBA")

# Contact points, cart_empty px: the tyre's lowest point and the leg's foot; the ground line between.
WHEEL, LEG = (746, 1945), (1731, 1902)
ground_y = lambda x: WHEEL[1] + (x - WHEEL[0]) * (LEG[1] - WHEEL[1]) / (LEG[0] - WHEEL[0])

# --- The reference shadow. In the photo: the tyre's lowest point and the leg's foot, and the cart's own
# pixels (body, wheel, leg), left out of the comparison.
P_WHEEL, P_LEG = (1205, 1510), (1826, 1472)
photo = np.asarray(Image.open(photo_src).convert("L")).astype(float)
street = np.asarray(Image.open(street_src).convert("L")).astype(float)
ph, pw = photo.shape
m = Image.new("L", (pw, ph), 0)
dr = ImageDraw.Draw(m)
dr.rectangle((880, 300, 1860, 1300), fill=255)
dr.ellipse((P_WHEEL[0] - 192, P_WHEEL[1] - 384, P_WHEEL[0] + 192, P_WHEEL[1] + 2), fill=255)
dr.rectangle((1805, 1280, 1850, 1478), fill=255)
dr.polygon([(1760, 1290), (1800, 1290), (1830, 1420), (1810, 1430)], fill=255)
ground = np.asarray(m) == 0
sig = 22
lit = gaussian_filter(photo * ground, sig) / np.maximum(gaussian_filter(ground.astype(float), sig), 1e-3)
ratio = lit / np.maximum(gaussian_filter(street, sig), 1)
# The two pictures differ in exposure too: per row, the ratio far left and far right of the cart,
# interpolated across, is what the shadow darkens from.
left = gaussian_filter(photo[:, 100:500].mean(1) / np.maximum(street[:, 100:500].mean(1), 1), 30)
right = gaussian_filter(photo[:, 2200:2600].mean(1) / np.maximum(street[:, 2200:2600].mean(1), 1), 30)
xs = np.clip((np.arange(pw) - 300) / 2100, 0, 1)
base = left[:, None] * (1 - xs[None, :]) + right[:, None] * xs[None, :]
ref = np.clip(1 - ratio / base, 0, 1)
win = np.zeros_like(ref)
win[1200:1530, 650:2150] = 1
ref = gaussian_filter(ref * gaussian_filter(win, 40), 12)

# Into the cart canvas: same scale as the tyre-to-leg distance, the tyres' lowest points matched.
k = (LEG[0] - WHEEL[0]) / (P_LEG[0] - P_WHEEL[0])
ox, oy = WHEEL[0] + PAD - P_WHEEL[0] * k, WHEEL[1] - P_WHEEL[1] * k
ref_img = Image.fromarray((ref * 255).astype(np.uint8)).transform(
    (W, H), Image.AFFINE, (1 / k, 0, -ox / k, 0, 1 / k, -oy / k), resample=Image.BILINEAR
)
shade_ref = np.asarray(ref_img, float) / 255


def blot(draw_fn, alpha, blur):
    layer = Image.new("L", (W, H), 0)
    draw_fn(ImageDraw.Draw(layer))
    return gaussian_filter(np.asarray(layer, float) / 255 * alpha, blur)


# The ground under the body, seen between the body's lower edge (y 1620) and the ground line.
x0, x1 = 420, 1720
pool = blot(
    lambda d: d.polygon(
        [(x0 + PAD, 1680), (x1 + PAD, 1680), (x1 + PAD, ground_y(x1) + 4), (x0 + PAD, ground_y(x0) + 4)], fill=255
    ),
    0.55,
    45,
)
tyre = blot(lambda d: d.ellipse((WHEEL[0] + PAD - 150, WHEEL[1] - 16, WHEEL[0] + PAD + 150, WHEEL[1] + 16), fill=255), 0.92, 6)
foot = blot(lambda d: d.ellipse((LEG[0] + PAD - 45, LEG[1] - 10, LEG[0] + PAD + 45, LEG[1] + 10), fill=255), 0.9, 5)
alpha = 1 - (1 - shade_ref) * (1 - pool) * (1 - tyre) * (1 - foot)

shadow = np.zeros((H, W, 4), np.uint8)
shadow[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
Image.alpha_composite(Image.fromarray(shadow, "RGBA"), cart_img).save(out / "cart.webp", quality=86, method=6)
print("cart.webp", W, "x", H, "scale from the photo", round(k, 3))
