# Puts the cart from the end picture onto the wider street. The cart's shape is drawn from
# measured boxes (roof, case, body, handle, wheel, leg); its glass shows the new street, carrying
# only the cart picture's soft glow (lamp light, light pool, shadow), never its old market.
# python -I cart-wide.py <cart.jpeg> <old street.jpeg> <new street.jpeg> <out dir> <scratch dir>
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, median_filter

cart_p, old_p, new_p, out_dir, scratch = sys.argv[1:6]


def load(p):
    return np.asarray(Image.open(p).convert("RGB"), float)


cart, old, new = load(cart_p), load(old_p), load(new_p)
H, W = cart.shape[:2]
D = gaussian_filter(np.abs(cart - old).max(axis=2), 2)
soft = np.clip((D - 25) / 35, 0, 1)  # difference alpha, for the fine parts (spokes, side glass)

yy, xx = np.mgrid[0:H, 0:W]
al = np.zeros((H, W))


def box(x0, y0, x1, y1, v=1.0):
    al[y0:y1, x0:x1] = v


box(715, 318, 2022, 408)  # roof
box(888, 400, 1852, 938)  # glass case, its posts and the counter rail
box(888, 936, 1852, 1296)  # slatted body
box(745, 918, 890, 952)  # handle
box(1740, 1290, 1796, 1478)  # right leg

# Glass windows above the piles: the side panes keep the difference alpha, the front pane is clear.
FRONT = (962, 428, 1744, 904)
for x0, x1 in ((900, 962), (1744, 1838)):
    al[428:904, x0:x1] = soft[428:904, x0:x1]
fx0, fy0, fx1, fy1 = FRONT
col = gaussian_filter(D, 6)
top = np.full(fx1 - fx0, fy1)
for i, x in enumerate(range(fx0, fx1)):
    y, quiet = fy1 - 1, 0
    while y > fy0 and quiet < 15:
        quiet = quiet + 1 if col[y, x] < 12 else 0
        y -= 1
    top[i] = y + quiet
top = median_filter(top, 31)
for i, x in enumerate(range(fx0, fx1)):
    al[fy0 : top[i], x] = 0.0
    al[top[i] : fy1, x] = 1.0

al = gaussian_filter(al, 1.4)

# The ground under the cart (wheel, legs, shadow, light pool) comes whole from the cart picture,
# faded into the new street: both are the same dark asphalt.
ground = np.zeros((H, W))
ground[1270:H, 975:1885] = 1.0
ground = gaussian_filter(ground, 28)
al = np.maximum(al, ground)

near = gaussian_filter(((D > 25) | (al > 0.5)).astype(float), 60)
near = np.clip(near * 3, 0, 1)
# The glow is blurred from the see-through parts only, so the cart's own green never spreads.
clear = 1 - al
weight = gaussian_filter(clear, 18) + 1e-3
glow = np.stack(
    [gaussian_filter((cart[..., k] - old[..., k]) * clear, 18) / weight for k in range(3)], axis=2
)
under = np.clip(new + near[..., None] * glow, 0, 255)
out = al[..., None] * cart + (1 - al[..., None]) * under

img = Image.fromarray(np.clip(out, 0, 255).astype("uint8"))
img.save(f"{out_dir}/cart-wide-full.jpg", quality=94)
img.resize((2321, 1306), Image.LANCZOS).save(f"{out_dir}/cart-wide.jpg", quality=92)
img.resize((1600, 900), Image.LANCZOS).save(f"{scratch}/cart-wide-view.jpg", quality=88)
img.crop((650, 250, 2100, 1530)).save(f"{scratch}/cart-wide-crop.jpg", quality=90)
Image.fromarray((al * 255).astype("uint8")).crop((650, 250, 2100, 1530)).resize((725, 640)).save(
    f"{scratch}/cart-wide-alpha.png"
)
print("ok")
