# gorengan.

A website that sells gorengan, built as a showcase for [gerak](https://github.com/chahyasantoso/gerak).

## Layout

- `blender/` builds every 3D model from Python scripts run on Blender (`bpy`). See `blender/README.md`.
- `models/` holds the exported `.glb` files, shared by both website versions.
- `etalase/` is the first website: Etalase 3D, a gerobak in a quiet studio.
- `sore/` is the second website: Sore di gerobak, the day at the cart from 15.00 to 22.00 (planned, later).
- `archive/` holds all earlier work (the `site/` mockup, explorations, Flow assets, checks, docs and the old
  `PRODUCT.md` brief), kept
  as it was. Paths inside it still work relative to each other; open it from `archive/`.

## etalase/, the website

The Etalase 3D site: a three.js canvas fixed under the page with the cart and studio from
`models/`, the six scenes' words over it, and one gerak engine moving both.

- `etalase/index.html`, `styles.css`: the page and its 12-column grid (add `?grid` to the address to see it).
- `etalase/src/content.js`: the words and each scene's camera stop (the same framings as the Blender stills).
- `etalase/src/motion.js`: all motion, as a gerak motion module, with a calm version for people whose system asks
  for reduced motion (still framings with soft cuts, fades in place; add `?calm` to the address to see it). Check both:
  `npx gerak check etalase/src/motion.js etalase/check/motion.json` and
  `npx gerak check etalase/check/motion-calm.js etalase/check/motion-calm.json`.
- `etalase/poster/`: the loading pictures, the opening scene rendered by `blender/looks/poster.py`.
- `etalase/src/page.js`: builds the scene and feeds the module the scroll and the screen's shape.
- `etalase/vendor/`: gerak's browser modules (`node etalase/scripts/vendor.mjs` after `npm install`) and the Draco decoder.
- `node etalase/scripts/testpage.mjs <folder>` makes a copy that carries the models as JSON, for test hosts.

Serve the repo root (for example `npx serve .`) and open `/etalase/`, since the page reads `../models/`.
