# Asset manifest: dual-track prototype stills (Stage 1)

Made 13 Dec 2026 with Nano Banana 3 in Google Flow: images only, **0 credits**, every scene `max_credits: 0`.
Raw 2K PNGs are in `C:\Users\chahy\flow-mcp-out\gorengan-pool-sprites\` and `...\gorengan-pour-raw\`.
All files are RGBA WebP. QA (Python/PIL): mode RGBA, all four corners alpha = 0, no stray pixels with alpha 1-10 (those were zeroed).

## Set A: `explore/proto-pool/img/`

| File | Size (px) | KB | Alpha check | Notes |
|---|---|---|---|---|
| `sprite-bakwan.webp` | 1600×400 | 85 | RGBA, corners 0 | 4 cells, see below |
| `sprite-tahu-isi.webp` | 1600×400 | 83 | RGBA, corners 0 | |
| `sprite-mendoan.webp` | 1600×400 | 78 | RGBA, corners 0 | pose 4 is a floppy belly-flop arch (as briefed) |
| `sprite-pisang-goreng.webp` | 1600×400 | 85 | RGBA, corners 0 | |
| `sprite-cireng.webp` | 1600×400 | 55 | RGBA, corners 0 | drawn smaller than the others (oval is wide) |
| `sprite-risoles.webp` | 1600×400 | 78 | RGBA, corners 0 | |
| `splash-gold.webp` | 960×540 | 42 | RGBA, corners 0 | crown + droplets, includes a small oil puddle base; subject bbox x 131-813, y 86-464 |
| `float-ring.webp` | 512×512 | 18 | RGBA, corners 0, **centre hole alpha 0** | bbox x 33-479, y 69-443; small clear valve nub on top |
| `pool-umbrella.webp` | 512×512 | 19 | RGBA, corners 0 | fringed striped canopy, pole tilts down-right; bbox x 47-472, y 54-461 |

### Sprite cell spec (all six)

- Canvas exactly **1600×400**, 4 cells of **400×400**: x [0-400], [400-800], [800-1200], [1200-1600]. Use `steps(4)` / `drawImage(sx = frame*400, 0, 400, 400, ...)`.
- Frame order: **0** run stride A, **1** run stride B, **2** airborne leap (arms up, diving-board stub drawn at the bottom-left in the bakwan strip), **3** cannonball tuck (mendoan: belly-flop arch).
- All poses face **right**.
- Each pose was found by alpha clustering on the 4096×1024 source, then centred on its cell's horizontal middle. All four poses of a strip share one scale factor and the **original vertical positions** (one shared ground/height frame). Nothing touches a cell edge: the closest ink is 14 px from the cell edge (that is the margin used).
- Because vertical placement is shared, a pose that is airborne sits higher in the cell than a running pose; the code should not re-ground each frame.
- Scale differs per strip (0.395–0.459 from the 4096 source), so each character's body is about 130–220 px tall in its cell. Cireng is the smallest. If you need equal on-screen size, set a per-kind `scale` in the sprite config.
- Look: kopi-ink `#3B2A20` outline, cream paper wash, stick limbs, no faces, speed lines and sweat drops. Bakwan strip also has ground-scratch strokes under poses 1, 2, 4; other strips have none.

## Set B: `explore/proto-pour/img/`

| File | Size (px) | KB | Alpha check | Notes |
|---|---|---|---|---|
| `raw-bakwan.webp` | 512×512 | 25 | RGBA, corners 0 | bbox (80,98)-(407,356), identical to cooked |
| `raw-tahu-isi.webp` | 512×512 | 17 | RGBA, corners 0 | bbox (86,98)-(388,351) vs cooked (84,98)-(389,351) |
| `raw-mendoan.webp` | 512×512 | 19 | RGBA, corners 0 | identical bbox to cooked |
| `raw-pisang-goreng.webp` | 512×512 | 16 | RGBA, corners 0 | scaled ×1.0255 and re-centred; final (83,98)-(391,348) vs cooked (82,98)-(392,348) |
| `raw-cireng.webp` | 512×512 | 20 | RGBA, corners 0 | scaled ×1.0244 and re-centred; final (90,101)-(422,337) vs cooked (91,101)-(422,339) |
| `raw-risoles.webp` | 512×512 | 21 | RGBA, corners 0 | identical bbox to cooked |
| `oil-pour-stream.webp` | 512×2048 | 58 | RGBA, corners 0; opaque at top and bottom edges (intended) | twisting ribbon spanning x 142-387 overall; opaque x 142-387 on the top row and x 208-316 on the bottom row, so anchor on the canvas centre (x 256) |
| `oil-splash.webp` | 960×540 | 98 | RGBA, corners 0 | wide crown fanning outward, many fine droplets |

### Raw → cooked alignment

Compared with `explore/img/g/<kind>-1.webp` (512×512), alpha > 24 bounding box. Raw pieces were generated with the cooked cutout as reference, and four of six came out bounding-box-identical. Two (pisang goreng, cireng) were off by 2-3% in size and were scaled and re-centred. Residual centre offset is ≤ 1 px on every piece. Stack raw and cooked at the same `left/top/width/height` and cross-fade or `clip-path` wipe between them; no extra offset is needed.

Raw look: pale wet ivory batter with the real vegetables, tofu, tempeh and banana visible (not plain white). Risoles shows pale crumbs with the filling end intact.

## Caveats for Stage 2

- `flow_agent_images` could not switch Flow to 4:1 (it stayed at 16:9) and failed; all 17 stills were made with `flow_generate` instead. Nothing was spent.
- Native Flow sizes: sprites 4096×1024, props 2048², pour 1024×4096, splashes 2720×1530. WebP files are downscaled from these.
- Pisang goreng sprite is more yellow than cream-wash (banana colour). Risoles sprite limbs are tan, not ink-black, unlike the other five. Both read fine but are slightly off the "all ink limbs" brief.
- The poolside splash (`splash-gold`) is a symmetric crown meant to sit at the wok's oil surface; `oil-splash` is an asymmetric sizzle fan for the wipe. Both are warm gold and clean (no brown murk).
- No existing file in `explore/` was modified by this step.
