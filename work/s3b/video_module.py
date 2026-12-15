# Puts the growing heaps from key_video.py on the site: copies each kind's step stills to
# <site img>/video/<kind>/ and writes the ES module the page imports.
#
#   python -I video_module.py <site/img/heaps> <site/heaps-video.js> <steps folder> [<steps folder> ...]
#
# A steps folder is key_video.py's <out>/<kind>/steps (steps.json, s-K.webp). In the module, per kind:
# the stills (paths from img/heaps/), and per step its time in the clip and where its drops land, as
# shares of the heap box (the same box as heap-<kind>.webp). A patch of more than about one piece
# gets up to three drops, spread across it.
import json
import os
import shutil
import sys

img_dir, module, folders = sys.argv[1], sys.argv[2], sys.argv[3:]
data = {}
total = 0
for folder in folders:
    meta = json.load(open(os.path.join(folder, "steps.json")))
    kind = meta["kind"]
    dest = os.path.join(img_dir, "video", kind)
    os.makedirs(dest, exist_ok=True)
    for f in os.listdir(dest):
        os.remove(os.path.join(dest, f))
    names = [meta["start"]] + [s["state"] for s in meta["steps"]]
    for n in names:
        shutil.copy(os.path.join(folder, n), os.path.join(dest, n))
        total += os.path.getsize(os.path.join(dest, n))
    steps = []
    for s in meta["steps"]:
        drops = []
        for d in s["drops"]:
            c = max(1, min(3, round(d["area"])))
            for i in range(c):
                drops.append({"x": round(d["x"] + (i - (c - 1) / 2) * d["w"] / (c + 1), 4), "y": round(d["y"], 4)})
        steps.append({"ms": s["ms"], "drops": drops})
    data[kind] = {"states": [f"video/{kind}/{n}" for n in names], "steps": steps}

with open(module, "w", encoding="utf-8", newline="\n") as fh:
    fh.write("// Made by work/s3b/video_module.py from the stop-motion clips (work/s3b/key_video.py). Do not edit.\n")
    fh.write("// Per heap: its step stills, and per step its time in the clip (ms) and its drops' spots\n")
    fh.write("// (shares of the heap box).\n")
    fh.write("export const HEAP_VIDEO = " + json.dumps(data, indent=1) + ";\n")
print(f"{len(data)} kinds, {total / 1e6:.2f} MB of stills:",
      {k: (len(v["states"]), sum(len(s["drops"]) for s in v["steps"])) for k, v in data.items()})
