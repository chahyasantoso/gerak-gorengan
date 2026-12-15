# Turns a heap's growing-pile clip (on flat green) into transparent frames registered with the heap
# photo the site shows, and measures when the pile reaches each code piece's spot.
#
#   python -I key_video.py <clip.mp4> <s3b folder> <kind> <out folder> <heaps.js> [--fps 15] [--width 800]
#
# The clip's first and last frames were made by video_frames.py: the 2496x1664 Flow canvas scaled to
# 1080 high and centred on 1920x1080 green. So the heap's crop box from build_heaps.py (alpha > 128
# plus MARGIN) maps into the clip exactly, and each keyed frame is cut to that box: frame k lines up
# with img/heaps/heap-<kind>.webp at any size.
#
# Out: <out>/<kind>/f-NNN.webp (RGBA, --width wide, --fps), <out>/<kind>/sheet.jpg (every 4th
# source frame on cream), <out>/<kind>/growth.json: fps, frames, the pile's top edge per frame, and
# per layout piece the ms at which the pile's surface reaches its spot.
import argparse
import json
import os
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw

p = argparse.ArgumentParser()
p.add_argument("clip")
p.add_argument("s3b")
p.add_argument("kind")
p.add_argument("out")
p.add_argument("heaps_js")
p.add_argument("--fps", type=float, default=15)
p.add_argument("--width", type=int, default=800)
# Rest only: a pixel takes a frame's value only where that value then holds for --hold source frames
# (within --tol, on cream); otherwise it keeps the last value that held. So anything passing through
# (a piece in the air, a stream of them, one sliding past) never shows, and each piece appears at the
# moment it comes to rest. --hold 0 keeps the clip as it is.
p.add_argument("--hold", type=int, default=8)
p.add_argument("--tol", type=float, default=14)
a = p.parse_args()

MARGIN = 24  # as build_heaps.py
CANVAS_H = 1664
S = 1080 / CANVAS_H
OX = (1920 - round(2496 * S)) / 2
LO, HI = 18, 70  # greenness (g - max(r, b)): at or below LO the pixel is food, at or above HI it is green
CREAM = (216, 203, 187)

# The heap's crop box, as build_heaps.py cuts it, mapped into the clip's 1920x1080 frame.
heap = Image.open(os.path.join(a.s3b, f"heap-{a.kind}.png")).convert("RGBA")
solid = np.asarray(heap.getchannel("A")) > 128
ys, xs = np.nonzero(solid)
x0, x1 = max(xs.min() - MARGIN, 0), min(xs.max() + MARGIN, heap.width)
y0, y1 = max(ys.min() - MARGIN, 0), min(ys.max() + MARGIN, heap.height)
box = (OX + x0 * S, y0 * S, OX + x1 * S, y1 * S)
out_w = a.width
out_h = round(out_w * (y1 - y0) / (x1 - x0))

# The layout's pieces for this kind (centre x, y as shares of the heap box).
src = open(a.heaps_js, encoding="utf-8").read()
layout = json.loads(src[src.index("{"): src.rindex("}") + 1])
pieces = layout["kinds"][a.kind]["pieces"]

dest = os.path.join(a.out, a.kind)
os.makedirs(dest, exist_ok=True)
for f in os.listdir(dest):
    if f.startswith("f-") and f.endswith(".webp"):
        os.remove(os.path.join(dest, f))

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["ffmpeg", "-v", "error", "-i", a.clip, "-vf", "scale=1920:1080:flags=lanczos",
                    os.path.join(tmp, "s-%04d.png")], check=True)
    probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                            "stream=r_frame_rate", "-of", "csv=p=0", a.clip], capture_output=True, text=True)
    num, den = probe.stdout.strip().split("/")
    src_fps = float(num) / float(den)
    names = sorted(os.listdir(tmp))

    tops = []  # per source frame: the pile's top edge per output column, share of the box height
    keyed = []
    for name in names:
        im = Image.open(os.path.join(tmp, name)).convert("RGB").crop(tuple(round(v) for v in box))
        im = im.resize((out_w, out_h), Image.LANCZOS)
        c = np.asarray(im).astype(np.float32)
        r, g, b = c[..., 0], c[..., 1], c[..., 2]
        greenness = g - np.maximum(r, b)
        alpha = np.clip((HI - greenness) / (HI - LO), 0, 1)
        # The green behind each frame, from its top corners (the clip's own green may drift).
        bg = np.median(np.concatenate([c[:12, :12].reshape(-1, 3), c[:12, -12:].reshape(-1, 3)]), axis=0)
        # Unmix the edge pixels from the green, then take any green spill off what is left.
        safe = np.maximum(alpha, 0.05)[..., None]
        fg = np.clip((c - (1 - alpha[..., None]) * bg) / safe, 0, 255)
        fg[..., 1] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]) + 4)
        rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)
        keyed.append(rgba)

raw = np.stack(keyed)
n_src = len(raw)


def on_cream(st):
    """Brightness of each pixel over cream: one number per pixel, for telling change from noise."""
    al = st[..., 3:4].astype(np.float32) / 255
    rgb = st[..., :3].astype(np.float32) * al + np.array(CREAM, np.float32) * (1 - al)
    return rgb @ np.array([0.3, 0.59, 0.11], np.float32)


lum = np.stack([on_cream(f) for f in raw])
if a.hold > 0:
    from scipy import ndimage

    # held[j]: the value at frame j stays within tol for the next hold frames (or to the clip's end).
    drift = np.zeros_like(lum)
    for o in range(1, a.hold + 1):
        d = np.abs(lum[o:] - lum[:-o])
        drift[:-o] = np.maximum(drift[:-o], d)
    held = drift <= a.tol
    held[0] = True  # the first frame is the mound, at rest
    # A stray held pixel inside a passing piece is noise: keep only held areas a few px across.
    held = np.stack([ndimage.binary_opening(h, iterations=1) for h in held])
    held[0] = True
    # For each frame and pixel, the last frame at or before it whose value held.
    idx = np.where(held, np.arange(n_src)[:, None, None], 0)
    idx = np.maximum.accumulate(idx, axis=0)
    raw = np.take_along_axis(raw, idx[..., None], axis=0)
    lum = np.take_along_axis(lum, idx, axis=0)
keyed = list(raw)
for rgba in keyed:
    m = rgba[..., 3] > 128
    col_has = m.any(axis=0)
    tops.append(np.where(col_has, m.argmax(axis=0), out_h) / out_h)

tops = np.array(tops)
# The pile only grows: a column's top edge is the highest it has reached so far.
mono = np.minimum.accumulate(tops, axis=0)

# When the surface reaches each piece's spot: the first frame where the top edge, over the piece's
# own width, is at or above its centre (a little above, so it lands on the pile, not into it).
land = []
for q in pieces:
    cx = q["x"] * out_w
    half = max(3, q["w"] * out_w * 0.25)
    cols = slice(int(max(0, cx - half)), int(min(out_w, cx + half)) + 1)
    edge = np.median(mono[:, cols], axis=1)
    hit = np.nonzero(edge <= q["y"] - 0.02)[0]
    k = int(hit[0]) if len(hit) else len(mono) - 1
    land.append(round(k / src_fps * 1000))

# The clip's own landings: with only resting pixels left, the pile changes in steps, a piece at a
# time. Each step's changed area, cut into connected patches; a patch of a sizeable share of a piece
# is a piece coming to rest there, at that frame.
from scipy import ndimage as _nd

piece_area = float(np.median([q["w"] * out_w * q["w"] * out_w * 0.45 for q in pieces]))
events = []
for k in range(1, n_src):
    changed = np.abs(lum[k] - lum[k - 1]) > 30
    changed = _nd.binary_opening(changed, iterations=2)
    lab, n = _nd.label(changed)
    for i in range(1, n + 1):
        ys_, xs_ = np.nonzero(lab == i)
        if len(ys_) < 0.15 * piece_area:
            continue
        events.append({"frame": k, "ms": round(k / src_fps * 1000), "x": round(float(xs_.mean()) / out_w, 4),
                       "y": round(float(ys_.mean()) / out_h, 4), "area": round(len(ys_) / piece_area, 2),
                       "box": [int(xs_.min()), int(ys_.min()), int(xs_.max()) + 1, int(ys_.max()) + 1]})

# Stop-motion clips grow in steps and hold still in between. A step is a frame with landings; ones a
# frame or two apart are one step. State k is the pile after step k: the per-pixel median of its
# hold (which also takes out the clip's shimmer). Each step's drops are the pieces it adds: the
# patches where state k differs from state k-1, cut from state k with their place in the heap box.
step_frames = []
for f in sorted({e["frame"] for e in events}):
    if step_frames and f - step_frames[-1][-1] <= 2:
        step_frames[-1].append(f)
    else:
        step_frames.append([f])
starts = [0] + [g[-1] for g in step_frames]
ends = [g[0] for g in step_frames] + [n_src]
states = []
for s0, s1 in zip(starts, ends):
    lo_ = s0 + 1 if s0 > 0 else 0
    lo_ = min(lo_, s1 - 1)
    states.append(np.median(np.stack(keyed[lo_:s1]), axis=0).astype(np.uint8))
state_lum = [on_cream(s) for s in states]
steps = []
for k in range(1, len(states)):
    changed = np.abs(state_lum[k] - state_lum[k - 1]) > 25
    changed = _nd.binary_opening(changed, iterations=2)
    lab, n = _nd.label(changed)
    drops = []
    for i in range(1, n + 1):
        comp = lab == i
        if comp.sum() < 0.15 * piece_area:
            continue
        region = _nd.binary_fill_holes(_nd.binary_closing(_nd.binary_dilation(comp, iterations=4), iterations=4))
        region &= states[k][..., 3] > 0
        ys_, xs_ = np.nonzero(region)
        bx0, by0, bx1, by1 = int(xs_.min()), int(ys_.min()), int(xs_.max()) + 1, int(ys_.max()) + 1
        soft = _nd.gaussian_filter(region.astype(np.float32), 1.2)
        sprite = states[k].copy()
        sprite[..., 3] = (sprite[..., 3].astype(np.float32) * np.clip(soft * 1.6 - 0.3, 0, 1)).astype(np.uint8)
        sprite = sprite[by0:by1, bx0:bx1]
        drops.append({"sprite": sprite, "x": (bx0 + bx1) / 2 / out_w, "y": (by0 + by1) / 2 / out_h,
                      "w": (bx1 - bx0) / out_w, "h": (by1 - by0) / out_h, "area": round(int(comp.sum()) / piece_area, 2)})
    steps.append({"ms": round(starts[k] / src_fps * 1000), "drops": drops})

sdir = os.path.join(dest, "steps")
os.makedirs(sdir, exist_ok=True)
for f in os.listdir(sdir):
    os.remove(os.path.join(sdir, f))
step_json = []
for k, st in enumerate(states):
    Image.fromarray(st, "RGBA").save(os.path.join(sdir, f"s-{k}.webp"), quality=80, method=6)
for k, stp in enumerate(steps, start=1):
    out_d = []
    for i, d in enumerate(stp["drops"]):
        name = f"d-{k}-{i}.webp"
        Image.fromarray(d["sprite"], "RGBA").save(os.path.join(sdir, name), quality=82, method=6)
        out_d.append({"file": name, **{key: round(d[key], 4) for key in ("x", "y", "w", "h")}, "area": d["area"]})
    step_json.append({"ms": stp["ms"], "state": f"s-{k}.webp", "drops": out_d})
step_size = sum(os.path.getsize(os.path.join(sdir, f)) for f in os.listdir(sdir))
with open(os.path.join(sdir, "steps.json"), "w") as fh:
    json.dump({"kind": a.kind, "size": [out_w, out_h], "start": "s-0.webp", "steps": step_json}, fh, indent=1)

# A sheet of the steps: each state on cream, then its drops on grey with their boxes.
cw, ch = out_w // 2, out_h // 2
rows = []
for k, st in enumerate(states):
    row = Image.new("RGB", (cw * 4 + 12, ch), (30, 30, 30))
    bgc = Image.new("RGB", (out_w, out_h), CREAM)
    im_ = Image.fromarray(st, "RGBA")
    bgc.paste(im_, (0, 0), im_)
    dd = ImageDraw.Draw(bgc)
    if k > 0:
        for d in steps[k - 1]["drops"]:
            bx = (d["x"] - d["w"] / 2) * out_w, (d["y"] - d["h"] / 2) * out_h
            dd.rectangle((bx[0], bx[1], bx[0] + d["w"] * out_w, bx[1] + d["h"] * out_h), outline=(20, 60, 220), width=3)
        dd.text((10, 8), f"step {k} at {steps[k - 1]['ms']} ms", fill=(40, 20, 10))
    else:
        dd.text((10, 8), "start", fill=(40, 20, 10))
    row.paste(bgc.resize((cw, ch), Image.LANCZOS), (0, 0))
    x_ = cw + 4
    if k > 0:
        for d in steps[k - 1]["drops"][:3]:
            sp = Image.fromarray(d["sprite"], "RGBA")
            cell = Image.new("RGB", (cw, ch), (120, 120, 120))
            sc = min(cw / sp.width, ch / sp.height, 1.5)
            sp2 = sp.resize((max(1, int(sp.width * sc)), max(1, int(sp.height * sc))), Image.LANCZOS)
            cell.paste(sp2, ((cw - sp2.width) // 2, (ch - sp2.height) // 2), sp2)
            row.paste(cell, (x_, 0))
            x_ += cw + 4
    rows.append(row)
ssheet = Image.new("RGB", (rows[0].width, len(rows) * (ch + 4)), (30, 30, 30))
for i, r in enumerate(rows):
    ssheet.paste(r, (0, i * (ch + 4)))
ssheet.save(os.path.join(dest, "steps.jpg"), quality=85)
print(f"{len(states)} states, {sum(len(s['drops']) for s in steps)} drops, {step_size / 1e6:.2f} MB:",
      [(s["ms"], len(s["drops"])) for s in steps])

# How close the last frame comes to the still: the share of the still's heap the last frame covers,
# and the share of the last frame's pile outside the still.
still = heap.crop((x0, y0, x1, y1)).resize((out_w, out_h), Image.LANCZOS)
sa = np.asarray(still.getchannel("A")) > 128
la = keyed[-1][..., 3] > 128
covered = float((sa & la).sum() / max(1, sa.sum()))
extra = float((la & ~sa).sum() / max(1, la.sum()))

# Frames for the site at --fps, through the whole clip.
n_out = int(len(keyed) / src_fps * a.fps)
for k in range(n_out):
    s = min(len(keyed) - 1, round(k / a.fps * src_fps))
    Image.fromarray(keyed[s], "RGBA").save(os.path.join(dest, f"f-{k:03d}.webp"), quality=78, method=6)
size = sum(os.path.getsize(os.path.join(dest, f)) for f in os.listdir(dest) if f.endswith(".webp"))

# A sheet: every 4th source frame on cream, with the layout's spots marked once landed.
step = 4
cells = []
for s in range(0, len(keyed), step):
    bgc = Image.new("RGB", (out_w, out_h), CREAM)
    bgc.paste(Image.fromarray(keyed[s], "RGBA"), (0, 0), Image.fromarray(keyed[s], "RGBA"))
    d = ImageDraw.Draw(bgc)
    t = s / src_fps * 1000
    for q, ms in zip(pieces, land):
        if ms <= t:
            x, y = q["x"] * out_w, q["y"] * out_h
            d.ellipse((x - 6, y - 6, x + 6, y + 6), outline=(200, 20, 20), width=3)
    for e in events:
        if t - 250 <= e["ms"] <= t:  # a drop landing now: blue
            x, y = e["x"] * out_w, e["y"] * out_h
            d.ellipse((x - 10, y - 10, x + 10, y + 10), outline=(20, 60, 220), width=4)
    d.text((10, 8), f"{t:.0f} ms", fill=(40, 20, 10))
    cells.append(bgc.resize((out_w // 2, out_h // 2), Image.LANCZOS))
cols_n = 4
rows_n = (len(cells) + cols_n - 1) // cols_n
sheet = Image.new("RGB", (cols_n * (out_w // 2 + 4), rows_n * (out_h // 2 + 4)), (30, 30, 30))
for i, cimg in enumerate(cells):
    sheet.paste(cimg, ((i % cols_n) * (out_w // 2 + 4), (i // cols_n) * (out_h // 2 + 4)))
sheet.save(os.path.join(dest, "sheet.jpg"), quality=85)

growth = {
    "kind": a.kind,
    "srcFps": src_fps,
    "srcFrames": len(keyed),
    "fps": a.fps,
    "frames": n_out,
    "size": [out_w, out_h],
    "land": land,
    "events": events,
    "lastCovers": round(covered, 3),
    "lastExtra": round(extra, 3),
    "topMean": [round(float(v), 4) for v in mono.mean(axis=1)],
}
with open(os.path.join(dest, "growth.json"), "w") as fh:
    json.dump(growth, fh)
print(f"{a.kind}: {len(keyed)} source frames at {src_fps:.2f} fps -> {n_out} frames at {a.fps} fps, "
      f"{out_w}x{out_h}, {size / 1e6:.2f} MB")
print("last frame covers", round(covered, 3), "of the still; outside it", round(extra, 3))
print("landings ms:", sorted(land))
print(f"{len(events)} clip landings:", [(e["ms"], e["area"]) for e in events])
