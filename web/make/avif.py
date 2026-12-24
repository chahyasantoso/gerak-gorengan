# Writes an AVIF next to every WebP in web/img/, at the same size in pixels. The site shows the AVIF; the WebP stays for
# old browsers. Run after a picture is added or changed: python web/make/avif.py [name ...]   (needs pillow 11.3 or later)
import pathlib
import sys

from PIL import Image

QUALITY = 60
SKIP = {"bakwan-mula"}  # the loading screen's own, no smaller as AVIF

folder = pathlib.Path(__file__).parent.parent / "img"
names = sys.argv[1:] or sorted(p.stem for p in folder.glob("*.webp"))
before = after = 0
for name in names:
    if name in SKIP:
        continue
    source = folder / f"{name}.webp"
    target = source.with_suffix(".avif")
    with Image.open(source) as img:
        img.save(target, quality=QUALITY, speed=4)
    before += source.stat().st_size
    after += target.stat().st_size
print(f"{len(names)} pictures: {before // 1000} kB as WebP, {after // 1000} kB as AVIF")
