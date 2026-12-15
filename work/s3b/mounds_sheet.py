# Checks the low mounds against their full heaps and lays them out on one sheet.
#
#   python -I mounds_sheet.py <flow out folder> <s3b folder> <sheet.jpg>
#
# Per kind: the full heap (work/s3b/heap-<kind>.png) and both variants of its mound scene, on the page
# cream, with the heap's outline drawn over each mound in red. Prints each mound's base line, centre,
# width and height against the heap's, in source px (all are 2496x1664 Flow canvases).
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

flow, s3b, sheet_path = sys.argv[1], sys.argv[2], sys.argv[3]
KINDS = [("pisang", 46), ("bakwan", 47), ("cireng", 48), ("tahu", 57), ("risoles", 58), ("mendoan", 64)]
CREAM = (216, 203, 187)
CELL_W = 640


def stats(alpha):
    m = alpha > 128
    rows = np.nonzero(m.any(axis=1))[0]
    cols = np.nonzero(m.any(axis=0))[0]
    if len(rows) == 0:
        return None
    return {"top": rows.min(), "base": rows.max(), "left": cols.min(), "right": cols.max(),
            "cx": (cols.min() + cols.max()) / 2, "w": cols.max() - cols.min(), "h": rows.max() - rows.min()}


def outline(alpha):
    m = alpha > 128
    edge = m & ~np.roll(m, 1, 0) | m & ~np.roll(m, -1, 0) | m & ~np.roll(m, 1, 1) | m & ~np.roll(m, -1, 1)
    return edge


def cell(im, edge=None, label=""):
    bg = Image.new("RGB", im.size, CREAM)
    bg.paste(im, (0, 0), im)
    if edge is not None:
        a = np.array(bg)
        thick = edge | np.roll(edge, 1, 0) | np.roll(edge, 1, 1) | np.roll(edge, -1, 0) | np.roll(edge, -1, 1)
        a[thick] = (220, 30, 30)
        bg = Image.fromarray(a)
    bg = bg.resize((CELL_W, round(CELL_W * im.height / im.width)), Image.LANCZOS)
    ImageDraw.Draw(bg).text((12, 10), label, fill=(40, 20, 10), font=ImageFont.load_default(size=22))
    return bg


rows = []
for kind, scene in KINDS:
    heap = Image.open(os.path.join(s3b, f"heap-{kind}.png")).convert("RGBA")
    hs = stats(np.array(heap)[:, :, 3])
    edge = outline(np.array(heap)[:, :, 3])
    cells = [cell(heap, label=f"{kind}: full heap")]
    print(f"{kind}: heap base {hs['base']} cx {hs['cx']:.0f} w {hs['w']} h {hs['h']}")
    for v in (1, 2):
        p = os.path.join(flow, f"scene-{scene}-v{v}.png")
        if not os.path.exists(p):
            print(f"  v{v}: missing")
            continue
        im = Image.open(p).convert("RGBA")
        if im.size != heap.size:
            im = im.resize(heap.size, Image.LANCZOS)
        s = stats(np.array(im)[:, :, 3])
        if s is None:
            print(f"  v{v}: no alpha")
            cells.append(cell(im, edge, f"scene-{scene}-v{v}: NO ALPHA"))
            continue
        print(f"  v{v}: base {s['base']} ({s['base'] - hs['base']:+d}) cx {s['cx']:.0f} ({s['cx'] - hs['cx']:+.0f}) "
              f"w {s['w']} ({s['w'] / hs['w']:.2f}x) h {s['h']} ({s['h'] / hs['h']:.2f}x)")
        cells.append(cell(im, edge, f"scene-{scene}-v{v}  h {s['h'] / hs['h']:.2f}x  w {s['w'] / hs['w']:.2f}x"))
    rows.append(cells)

ch = max(c.height for r in rows for c in r)
sheet = Image.new("RGB", (CELL_W * 3 + 16, (ch + 8) * len(rows) + 8), (30, 30, 30))
for i, r in enumerate(rows):
    for j, c in enumerate(r):
        sheet.paste(c, (4 + j * (CELL_W + 4), 8 + i * (ch + 8)))
sheet.save(sheet_path, quality=88)
print("sheet", sheet.size)
