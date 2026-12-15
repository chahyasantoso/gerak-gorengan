# Builds the web files for the heaps prototype and decides where each cut-out piece sits.
#
#   python -I build_heaps.py <s3b folder> <out folder> [<module.js>]
#
# In:  <s3b>/heap-<kind>.png (2496 px wide, transparent) and <s3b>/pieces/<kind>-NN.png (same scale).
# Out: <out>/heap-<kind>.webp, trimmed to the heap and HEAP_W wide;
#      <out>/<kind>-NN.webp, each piece at the same scale as its heap, with a soft shadow baked in;
#      <out>/layout.json: per kind, the heap's size, peak and outline, and the pieces placed on its
#      front face; with <module.js>, the same as an ES module (`export const HEAP_LAYOUT`) for the site.
# Placement uses a fixed seed per kind, so the heap is messy but the same on every run.
import glob
import json
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

KINDS = ["pisang", "bakwan", "cireng", "tahu", "risoles", "mendoan"]
HEAP_W = 1100  # web width of a trimmed heap; shown at about 600 css px, so 2x on most screens
MARGIN = 24  # source px kept around the heap when trimming
PIECES = 16  # pieces placed on each heap
SHADOW = 12  # web px of padding around each piece for its baked shadow
ROT = {"pisang": 70}  # max turn in degrees, per kind; others use 35

src, out = sys.argv[1], sys.argv[2]
module = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(out, exist_ok=True)
OUTLINE = 36  # points along the heap's top edge, for the tap target's clip-path


def with_shadow(im):
    """Pads a piece and puts a soft contact shadow under it, so the page needs no filter."""
    w, h = im.size
    canvas = Image.new("RGBA", (w + 2 * SHADOW, h + 2 * SHADOW), (0, 0, 0, 0))
    alpha = im.getchannel("A").point(lambda v: int(v * 0.42))
    shade = Image.new("RGBA", canvas.size, (38, 20, 10, 0))
    shade.putalpha(Image.new("L", canvas.size, 0))
    a = Image.new("L", canvas.size, 0)
    a.paste(alpha, (SHADOW, SHADOW + 5))
    shade.putalpha(a.filter(ImageFilter.GaussianBlur(5)))
    canvas.alpha_composite(shade)
    canvas.alpha_composite(im, (SHADOW, SHADOW))
    return canvas


layout = {"heapW": HEAP_W, "kinds": {}}
total = 0
for kind in KINDS:
    heap = Image.open(os.path.join(src, f"heap-{kind}.png")).convert("RGBA")
    solid = np.asarray(heap.getchannel("A")) > 128
    ys, xs = np.nonzero(solid)
    x0, x1 = max(xs.min() - MARGIN, 0), min(xs.max() + MARGIN, heap.width)
    y0, y1 = max(ys.min() - MARGIN, 0), min(ys.max() + MARGIN, heap.height)
    heap = heap.crop((x0, y0, x1, y1))
    mask = solid[y0:y1, x0:x1]
    f = HEAP_W / heap.width  # source px -> web px, for this kind's heap and pieces alike
    web = heap.resize((HEAP_W, round(heap.height * f)), Image.LANCZOS)
    web.save(os.path.join(out, f"heap-{kind}.webp"), quality=82, method=6)
    total += os.path.getsize(os.path.join(out, f"heap-{kind}.webp"))
    hw, hh = web.size

    # The heap's top outline, its peak and its base, in trimmed source px.
    cols = np.where(mask.any(axis=0))[0]
    top = np.full(mask.shape[1], mask.shape[0])
    top[cols] = mask[:, cols].argmax(axis=0)
    base = np.nonzero(mask.any(axis=1))[0].max()
    peak_y = top.min()
    peak_x = float(np.nonzero(top <= peak_y + 6)[0].mean())
    inside = ndimage.distance_transform_edt(mask)

    # Every sliced piece of this kind, scaled to the heap, shadow baked in.
    pieces = []
    for path in sorted(glob.glob(os.path.join(src, "pieces", f"{kind}-*.png"))):
        im = Image.open(path).convert("RGBA")
        im = im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)
        name = os.path.splitext(os.path.basename(path))[0] + ".webp"
        with_shadow(im).save(os.path.join(out, name), quality=80, method=6)
        total += os.path.getsize(os.path.join(out, name))
        pieces.append({"file": name, "w": im.width, "h": im.height})

    # Place pieces on the front face: inside the outline, spread apart, denser toward the base.
    rng = random.Random(f"gunungan-{kind}")
    order = pieces[:]
    rng.shuffle(order)
    # Sizes are the square root of the area, so long pieces (pisang, risoles) space like round ones.
    size = lambda p: math.sqrt(p["w"] * p["h"]) / f  # source px
    avg_w = sum(size(p) for p in pieces) / len(pieces)
    placed = []
    tries = 0
    while len(placed) < PIECES and tries < 20000:
        tries += 1
        p = order[len(placed) % len(order)]
        s = rng.uniform(0.86, 1.08)
        pw = size(p) * s
        x = rng.uniform(cols.min(), cols.max())
        y = rng.uniform(peak_y, base)
        xi, yi = int(x), int(y)
        if not mask[yi, xi] or inside[yi, xi] < 0.16 * pw:
            continue
        depth = (y - top[xi]) / max(1, base - top[xi])  # 0 at the surface, 1 at the base
        if rng.random() > 0.45 + 0.55 * depth:
            continue
        if any(math.hypot(x - q["sx"], y - q["sy"]) < 0.62 * avg_w * s for q in placed):
            continue
        turn = ROT.get(kind, 35)
        placed.append(
            {
                "file": p["file"],
                "sx": x,
                "sy": y,
                "x": round(x * f / hw, 4),  # centre, share of the heap's web width
                "y": round(y * f / hh, 4),  # centre, share of the heap's web height
                "w": round((p["w"] + 2 * SHADOW) * s / hw, 4),  # file width incl. shadow pad
                "rot": round(rng.uniform(-turn, turn), 1),
                "flip": rng.random() < 0.5,
                "dim": round(1 - 0.2 * depth, 3),
            }
        )
    placed.sort(key=lambda q: q["sy"])  # lower pieces are nearer, so they draw last
    # Only the pieces placed ship; the rest are deleted again.
    used = {q["file"] for q in placed}
    for p in pieces:
        if p["file"] not in used:
            total -= os.path.getsize(os.path.join(out, p["file"]))
            os.remove(os.path.join(out, p["file"]))
    for q in placed:
        del q["sx"], q["sy"]
    # The top edge as a polygon (shares of the heap box), closed along the bottom: the tap target.
    xs_out = np.linspace(cols.min(), cols.max(), OUTLINE)
    outline = [[round(cols.min() * f / hw, 4), 1.0]]
    for x in xs_out:
        xi = int(round(x))
        outline.append([round(x * f / hw, 4), round(top[xi] * f / hh, 4)])
    outline.append([round(cols.max() * f / hw, 4), 1.0])
    layout["kinds"][kind] = {
        "heap": f"heap-{kind}.webp",
        "w": hw,
        "h": hh,
        "peak": [round(peak_x * f / hw, 4), round(peak_y * f / hh, 4)],
        "base": round(base * f / hh, 4),
        "outline": outline,
        "pieces": placed,
    }
    print(f"{kind}: heap {hw}x{hh}, {len(pieces)} pieces made, {len(placed)} placed ({tries} tries)")

with open(os.path.join(out, "layout.json"), "w") as fh:
    json.dump(layout, fh, indent=1)
if module:
    with open(module, "w", newline="\n") as fh:
        fh.write("// Generated by work/s3b/build_heaps.py from the heap and piece cut-outs: do not edit by hand.\n")
        fh.write("// Per kind: the heap photo's web size, its peak and top outline (shares of its box), and the\n")
        fh.write("// cut-out pieces placed on its front face (centre and width as shares of the box, turn, flip,\n")
        fh.write("// brightness). Lower pieces come later in each list, so they draw in front.\n")
        fh.write("export const HEAP_LAYOUT = ")
        fh.write(json.dumps(layout, separators=(",", ":")))
        fh.write(";\n")
print(f"all files: {total / 1e6:.2f} MB")
