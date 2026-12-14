# Handover: gorengan website, 2026-12-14

Read this first, then [scene-plan.md](scene-plan.md) (the plan of record: every section, transition and decision).
Also useful: [web-techniques.md](web-techniques.md) and [gerak-feedback.md](gerak-feedback.md).

## Where it stands

| Part | Status |
|---|---|
| 0 Opening (pasar malam at dusk) and the zoom into the wok | Stills and videos made (`work/s0`), **not on the page** |
| 0 to 1 tilt down into the oil | Video made (`work/s0`/`work/s1`), flawed, not on the page |
| 1 Fry, 1 to 2 page slide, 2 Menu | **Built** in `site/` |
| 2 to 3 slide, 3 Glass case (drop, pan, prices, tap to add, order list) | **Built** in `site/` |
| 3 to 4 zoom out, 4 Ending (night), loop | Planned; stills F and G and video V5 not made |

The user approved every built part. All copy and prices are draft Bahasa Indonesia.

## Run it

- Preview server: launch config **"site"** in `.claude/launch.json` (python http.server on port 8777, serving the
  repo root). Page: **http://localhost:8777/site/**. Port 8765 ("static") belongs to another session.
- View at 1280×800 or 1440×900 (16:10). Narrow, tall windows are not designed yet.
- **Stale scripts:** the server sends no cache header, so a normal reload can run old modules. Hard reload, or in the
  page: `await fetch('motion.js', {cache: 'reload'})` for each changed file, then reload.
- **Hidden browser pane:** animation frames slow down, so triggered motion looks late. Show the pane before judging
  timing.

## Checks (gerak)

gerak is the user's own library at `C:\Data\dev\gerak`. It is installed from its folder (`npm install
C:/Data/dev/gerak`, so `package.json` has `"gerak": "file:../gerak"` and `"type": "module"`); npm links the folder, so
`npx gerak` runs and the check resolves `gerak/moves`. After gerak changes, run `npm run build` in gerak, then copy
`C:\Data\dev\gerak\dist\gerak.browser.js` over `site/vendor/gerak.browser.js` (the page loads the vendored copy
through its importmap). `npx gerak docs <name>` prints the entry for an export or a method (`lane`, `cross`, `runs`).

```
cd site
npx gerak check motion.js check/motion.json > ../work/check-motion.json
cd ..
npx gerak check . site/index.html site/check/page.json --sheet work/s3/page-sheet.png > work/check-page.json
```

Both were clean on 2026-12-15 (gerak with the gorengan fixes). `check/page.json` scroll steps are in vh:
`{ "scroll": 1350, "of": 1660 }`, where `of` is TOTAL. When the timeline changes, update `of` and each `scroll`.
In the motion check, a `probe` step also reports each element's runs (`runs` in the report): lane, move, start and
state.

## Code map (`site/`)

- `content.js`: all data, no browser globals. `T` is the timeline in vh (scroll position v = progress × TOTAL).
  `PIECES` (six pieces in menu order: positions in D4, sizes, hero scale, story, price), `STEPS` (section 1 copy),
  `MENU`, `CASE`, `TRAYS`, `LAND`, `DROP`, `fillAt(j)`, `CASE_COPY`, `rupiah()`.
- `motion.js`: the gerak motion module `motion({ engine, node })`. It reads the time with `engine.time().current`
  (there is no `clock` argument). Inputs: `progress`, `jump`, `add` (fly a piece to the pill), `order` (show the
  order list).
- `page.js`: builds the DOM from `content.js`, maps node names to elements, fits the 1920×1080 camera box to cover
  the window, draws the scrubbed video frames on the canvas, handles taps, the cart and the order list.
- `styles.css`, `index.html`, `check/motion.json`, `check/page.json`.
- Assets: `img/` (stills d1, d2, d3, d4, d4-empty; cut-outs p-*.webp; e1-case, e2-case; pile-1..6 tiles),
  `frames/v2`, `frames/v4` (WebP 1280×720, about 32 MB), `vendor/`.

## Conventions

- **The rule:** what moves the page or the camera follows the scroll (scrubbed video, page slides, the pan);
  what happens inside a section is triggered when the scroll crosses a point (`engine.cross`) and plays on its own
  clock; crossing back reverses it.
- Pictures live in camera px (1920×1080 box). Copy lives in window px and slides by `--page × --cam-s`.
- Lanes: `main` (scroll), `menu` (rolls and menu text), `drop` (drop and pile tiles), `bump` (add lane, pill).
  Custom pose keys become CSS variables: `turn`, `roll`, `page`, `lift`; `frame` draws the canvas.
- Scroll windows use `ease.sineInOut` (no snap on fast scroll). Page slides are linear (1:1 with the scroll).
- Section copy leaves with a parallax fade (1.3× the page speed) and arrives at 1.15×.

## Flow assets

- Flow output folder: `C:\Users\chahy\flow-mcp-out\gorengan-s0\`. Images are free; videos cost credits (93 used:
  V0, V1, V2, V3, V4). Tell the user the credit cost before any video job.
- Scene map: B market at dusk `scene-05-v2`; D1 `scene-10-v3`, D2 `scene-12-v1`, D3 `scene-13-v2`, D4 `scene-15-v2`,
  D4 empty `scene-18`; cut-outs `scene-19` to `scene-24`; V2 video `scene-14`, V4 video `scene-17`; E1 `scene-25-v1`,
  E2 `scene-26-v1`. Section 0 files (B, C, stool, V0 push-in, opening mock) are in `work/s0`; section 1 board in
  `work/s1`.
- Locked stills: pass the earlier still as `reference_images` with "exact 1-to-1 reference ... do not move,
  re-center, enlarge, rotate or crop ... The only change: ...". Registration has held every time.
- Flow videos have no alpha channel. Frames are cut with ffmpeg to WebP at 1280×720, quality 78.

## Next steps (in the plan's order)

1. **Section 0 on the page:** the market still B with the stool and the title, V0 frames scrubbed into C, V1 tilt
   into D1. This goes before section 1, so every value in `T` shifts (and the check shares). V1's dissolve and
   the other video flaws are accepted for now.
2. **F, G, V5,** then transition 3 to 4 (the case shrinks into the night cart, the camera pulls back) and section 4.
3. **Finish:** reduced motion (stills and crossfades), loading, then the phone layout.

Optional: side-view cut-outs per kind for the falling pieces in section 3 (they are top-down now).

## Open questions

- Site name ("gorengan." is a working name).
- The display font is a DEMO copy of Integral CF (its hyphen draws "DEMO"; the hyphen falls back): licensed copy
  or another chunky face.
- The storyboard from the Google tool was never received.

## How the user works

- Show a short plan and wait for an OK before editing files or generating images; fold new asks into a revised plan.
- Work in small steps with a progress line each.
- Stills first: every frame must look good as a still before it moves.
- Write and edit files with the Write and Edit tools, not shell heredocs.
- Do not commit or push unless asked. Old `explore/` and `bold/` work is rejected: parts bin only.
