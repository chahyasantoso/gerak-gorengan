# blender/

Every 3D model of the site is a Python script run on Blender, so any model can be changed and
rebuilt with one command, and the same script always gives the same model (fixed seeds).

## Setup

```
uv venv -p 3.13 blender/.venv            # or: python3.13 -m venv blender/.venv
uv pip install -p blender/.venv/bin/python -r blender/requirements.txt
```

Node is used for the last step (Draco mesh compression with glTF Transform, run through `npx`),
because the pip build of Blender ships without the Draco library.

## Build

```
blender/.venv/bin/python blender/build.py              # every asset
blender/.venv/bin/python blender/build.py tahu-isi     # one asset
blender/.venv/bin/python blender/build.py tahu-isi --quick   # 2 quick renders, no full sheet
blender/.venv/bin/python blender/piles.py              # four light pile versions of each piece (after build.py)
blender/.venv/bin/python blender/looks/group.py        # all six side by side
blender/.venv/bin/python blender/piles_drop.py         # drop full piles into the six trays (models/piles.json)
blender/.venv/bin/python blender/looks/gerobak_full.py # the whole gerobak with props and piles (--close: the case)
blender/.venv/bin/python blender/looks/scenes.py       # the six scene stills, 1920x1080 (scene numbers to pick)
blender/.venv/bin/python blender/lightmap.py            # studio light map (models/studio.hdr) for three.js reflections
blender/.venv/bin/python blender/looks/look_test.py    # tahu isi on the plate
```

Each asset build writes:

- `models/<name>.glb`: the web model (WebP textures, Draco meshes).
- `blender/sheets/<name>.webp`: turntable sheet, 8 angles and a close-up, rendered from the
  exported file loaded back in (the round-trip check).
- `blender/sheets/<name>.json`: triangles, textures and file size against the asset's budget.

Scratch files (bake images, raw exports, full-size renders) go to `blender/.build/`, which git ignores.

## Layout

- `lib/common.py` scene reset, colours, mesh and node helpers.
- `lib/bake.py` bakes a detailed procedural mesh onto its low-poly copy (colour, roughness, normal).
- `lib/studio.py` the shared studio light, sweep and camera.
- `lib/export.py` glTF export, compression and the size report.
- `lib/sheet.py` turntable sheets.
- `assets/<name>.py` one script per model, each with `NAME`, `BUDGET` and `build()`.
- `looks/` stills that put several models together.
