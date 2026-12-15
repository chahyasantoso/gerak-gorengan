# First and last frames for a heap's growing video: the low mound and the full heap on flat green.
#
#   python -I video_frames.py <mound.png> <heap.png> <out folder> <kind>
#
# Both inputs are 2496x1664 Flow canvases in the same registration (the mound was made from the heap
# as a locked reference). Each is scaled to 1620x1080 and centred on a 1920x1080 green frame, so the
# two frames stay registered: <out>/<kind>-first.png and <out>/<kind>-last.png.
import os
import sys

from PIL import Image

mound_path, heap_path, out, kind = sys.argv[1:5]
GREEN = (0, 177, 64)  # a plain chroma green, far from the golden and cream food
W, H = 1920, 1080
os.makedirs(out, exist_ok=True)


def frame(path):
    im = Image.open(path).convert("RGBA")
    s = H / im.height
    im = im.resize((round(im.width * s), H), Image.LANCZOS)
    bg = Image.new("RGB", (W, H), GREEN)
    bg.paste(im, ((W - im.width) // 2, 0), im)
    return bg


frame(mound_path).save(os.path.join(out, f"{kind}-first.png"))
frame(heap_path).save(os.path.join(out, f"{kind}-last.png"))
print("wrote", kind)
