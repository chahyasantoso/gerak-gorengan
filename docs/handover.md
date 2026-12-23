# Handover: gorengan website, 2026-12-16

Read this first, then [scene-plan.md](scene-plan.md) (the plan of record: every section, transition and decision).
Also useful: [web-techniques.md](web-techniques.md) and [gerak-feedback.md](gerak-feedback.md).

**2026-12-22: the site was restarted in `web/`** with a new, approved direction (flat spanduk colors, huge type the
gorengan knock around). Built there so far: the wok opening, the menu of six, the chilli section, the
pile with the paper bag, the zoom out to the cart (`gerobak.js`), and the end with
the order (`bungkus.js`). The shop's WhatsApp number, address and hours are `SHOP` in `web/content.js`: fillers, like the prices and reviews (the user decides them later; the number is null). The layout fits any window from 4:3 to ultrawide; narrower than 0.9 (width / height) it uses the phone layout (`layout.js`). Behind the cart stands BIKIN NAGIH, and filler reviews scroll up past it like a normal page (`reviews.js`, `REVIEWS` in `content.js`). A tap on the bag slides the Bungkus section itself in from the right over the whole screen (`panel.js` opens and closes it, `bungkus.js` moves both ways in). The list has one row for each kind; a tap on a row throws one piece back on its heap. In the Bungkus section the bag opens nothing. The pasar malam photo (`img/market.webp`) is a full-width strip behind the cart, with the page's pink above and below it (`strip` and `market` in `gerobak.js`, its height in `layout.js`). The cart is drawn in two layers with the heaps between them. The page loads `web/vendor/gerak.browser.js`, gerak's own build (since 2026-12-23, gerak PR 45; the patched copy it replaced is in git). To update it, run `npm run build` in gerak and copy `dist/gerak.browser.js` over it. For smoothness on phones, what moves has its own browser layer, shadows and masks are baked into the pictures (`*-lit.webp`, `cart-inside.webp`, `cart-front.webp`), and the cart and market are drawn ahead once the page rests at the pile, too faint to see (`waiting` and `warmUp` in `page.js`). On a phone each stretch has its own scroll length (`travel.js`; `v` in the code stays the same), and in the menu one swipe moves one gorengan: scroll snapping with a stop at each, and one tall stop before and one after the menu so the rest scrolls freely. A swipe over a gorengan always scrolls there; a finger that rests on it for 220 ms picks it up, and the picture follows a finger sooner than a wheel (`touch` in `motion.js`). `?rekam` in the address turns on a recorder of slow frames (`rekam.js`). `site/`, described below, is the round
before it and stays as it was. New gerak findings go in `gerak-feedback.md`, "Round 2".

**The floating bag** (the user chose this version on 2026-12-23). Until the end the bag is an icon at the bottom right (about 70 px wide on a laptop, 65 on a phone) with only the number of pieces on it, 0 when empty, on a white disc that its top pokes out of (`FLOAT` in `content.js`, `bagFloat` in `layout.js`, `disc` in `pile.js`). At Bungkus it grows and the disc closes. On a short phone Bungkus has a tighter list and a lower word, so that the bag fits between them (`tight` in `layout.js`, `--tight` in `styles.css`). The gorengan, the chillies and the bitten bakwan drift softly after the cursor, as the circle in motion5's `yuzu` piece does (same spring), after a swiping finger, and as a phone is tilted or shaken (`lookAt` in `page.js` and `motion.js`, on the `.drift` layers); a tilt only works on https or localhost, and Brave may block it. The menu's price stands above its story at the left, and SATU CABE. ends earlier on a computer, to keep clear of it. A tap on it slides Bungkus in from the right over the whole screen, from anywhere before the end, with an X and AMBIL at its top right (`only` in `bungkus.js`). AMBIL and Tambah lagi go to the pile without a cut: the page jumps there under the lime, which then slides away (`toPile` in `page.js`; at the end of the page the panel first takes that section's place unseen). The page does not scroll while the panel is open (`panel.js`, `.has-panel` in `styles.css`).

## Where it stands

| Part | Status |
|---|---|
| 0 Opening (pasar malam at dusk) and the zoom into the wok | Stills and videos made (`work/s0`); **not to be built** (user, 2026-12-15) |
| 0 to 1 tilt down into the oil | Video made (`work/s0`/`work/s1`), flawed; not to be built |
| 1 Fry, 1 to 2 page slide, 2 Menu | **Built** in `site/` |
| 2 to 3 slide, 3 Heaps (rain, hover nudge, prices, tap to add, order list) | **Built** in `site/`; the heaps grow under the drops (the only version since 2026-12-16) |
| 3 to 4 pull-back to the whole cart | **Built** in `site/` (2026-12-16) as a three-layer parallax pull-back (on trial); the clip version at `?s4=clip` |
| 4 Ending (the cart leaves, where to find us), loop | Not made |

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
npx gerak check motion.js check/motion.json > ../work/s4/check-motion.json
cd ..
npx gerak check . site/index.html site/check/page.json --sheet work/s4/page-sheet.png > work/s4/check-page.json
```

The clip version runs `check/page.json` on `"site/index.html?s4=clip"`. All three were clean on 2026-12-16 with
the parallax pull-back. Their last burst scrolls from the mound straight into the pull-back: probe and frame "held
for the rain" show the camera still at its start, and "caught up" the camera where the scroll is. `check/page.json` scroll steps are in vh:
`{ "scroll": 1350, "of": 1840 }`, where `of` is TOTAL. When the timeline changes, update `of` and each `scroll`, and
in `check/motion.json` the progress shares (v / TOTAL). The motion check also drives the pointer (`point`, `poke`).
Read the sheet as well as the report: both checks were clean while an earlier heap mask was broken (below).
In the motion check, a `probe` step also reports each element's runs (`runs` in the report): lane, move, start and
state.

- **Covered stills:** a still that switches on under a cover is made with the node name `coveredStill` (D2 and D4
  under the film; D4-empty under the piece layers at the swap). The motion check has no page, so it can't see the
  cover; `check/motion.json` gives that name `"limits": { "coveredStill": { "opacity": 1 } }`. D3's golden
  crossfade is visible and stays `still`, so it is still judged. Name section 0's covered stills the same way.
- **Last reverse sweep, 4500 ms:** faster than that, section 1's letters, kicker and body snap, because they follow
  the scroll over 18 vh windows that a fling crosses in about 3 frames. That is expected for copy tied to the scroll,
  and the menu's triggered copy has no such limit.

## Code map (`site/`)

- `content.js`: all data, no browser globals. `T` is the timeline in vh (scroll position v = progress × TOTAL).
  `PIECES` (six pieces in menu order: positions in D4, sizes, hero scale, story, price), `STEPS` (section 1 copy),
  `MENU`, `HEAPS` (each heap's box, peak and outline, its clip's stills and its drops, in camera px), `HEAP_COPY`,
  `rupiah()`, `PULL` (the pull-back: its focus, each layer's end size, the market's, the cart's and the pile
  still's places at the start).
- `heaps.js`: generated by `work/s3b/build_heaps.py`, do not edit. Each heap's photo size, peak, top outline and its
  placed pieces, as shares of the heap's box. `content.js` lays the heaps out from it.
- `motion.js`: the gerak motion module `motion({ engine, node })`. It reads the time with `engine.time().current`
  (there is no `clock` argument). Inputs: `progress`, `jump`, `add` (fly a piece to the pill), `order` (show the
  order list), `point(x, y)` (the pointer over the heaps in camera px; no arguments to clear), `poke(x, y)` (a tap),
  `clip(on)` (the pull-back as the clip).
- `page.js`: builds the DOM from `content.js`, maps node names to elements, fits the 1920×1080 camera box to cover
  the window, draws the scrubbed video frames on the canvas, handles taps, hover, the cart and the order list.
- `cart-pace.js` (`?s4=clip` only): generated by `work/s4/cart_frames.py`, do not edit. For each frame of the clip,
  the share of its picture change reached by then; `motion.js` inverts it so each bit of scroll moves the picture
  about the same amount (the clip itself eases out: most of its change is in its first two seconds).
- `styles.css`, `index.html`, `check/motion.json`, `check/page.json`.
- Assets: `img/` (stills d1, d2, d3, d4, d4-empty; `market.jpg` and `cart.webp`, the pull-back's layers, built by
  `work/s4/layers.py`; `pile.webp`, the still of the full heaps, rendered by `work/s4/pile_still.mjs`; `case-bg.jpg`,
  section 3's background with `?s4=clip`; cut-outs p-*.webp; `heaps/`: 95 cut-outs, which the drops take in turn, and
  `video/`, the clips' stills), `frames/v2`, `frames/v4` (WebP 1280×720, about 32 MB), `frames/cart` (12 MB, loaded only with
  `?s4=clip`), `vendor/`. The six whole-heap photos in `heaps/`, the glass case's e1-case, e2-case and pile-1..6 are
  no longer used; they are kept, not deleted.

## Section 3: the heaps

- **Pipeline (`work/s3b`):** Flow heap photos `heap-<kind>.png` and piece sheets, cut into `pieces/<kind>-NN.png`
  (20 per kind) by a connected-component slicer. `python -I work/s3b/build_heaps.py work/s3b site/img/heaps
  site/heaps.js` trims each heap, scales the pieces to it with a shadow baked in, places 15 or 16 pieces per heap
  (seeded, so a rebuild gives the same layout), writes the WebPs and `heaps.js`, and keeps only the pieces placed.
  Delete the stray `site/img/heaps/layout.json` it also writes. `work/s3b/still.html` is the still prototype, reading
  the site's files (URL params `w`, `back`, `raise`, `sink` try other layouts).
- **Rain:** the heaps come up with the page as low mounds, with their price cards. At `T.dropAt` each heap steps up
  to the full heap while its drops fall onto it (lane `drop`, `flight`: gravity fall, two bounces), all six heaps at
  once (below). Crossing back above `T.dropAt` fades every drop out where it is in 0.3 s (`emptyAll`, `vanish`;
  `VANISH`), and each heap steps back down to its mound in the same 0.3 s. A drop in the air keeps falling as it
  fades; one still in its 80 ms fade-in fades out at the rate it came in (slower is a jump in the motion check); a
  faded drop waits at its start above the screen. Crossing forward again keeps the steps a heap still shows: drops
  still fading come back where they are, and each missing step comes back as its drops land, the first at `LEAD`.
  Each drop keeps its flight as stretches (`fl`, a fall queued after a fade in `next`; `stateAt`, `land`,
  `vanish`). The user rejected the rain played backwards (2026-12-15). Checks: motion probes "vanishing", "back
  mid-fade", "refilled"; page frames of the same names.
- **Tried and set aside (2026-12-15):** the photo growing as a soft dome under the rain, heap by heap. The user found
  it did not look piled up. That version is saved in `work/s3b/dome/` (site files, check scripts, frame sheet).
  Also discussed for later: a pile built from about 50 cut-outs per heap that swaps to the photo at the end (the
  user leaned to it), and Flow-made lower stages of each heap.
- **The growing heap (the user's choice; the earlier rain on whole heap photos was removed on 2026-12-16).** All six
  heaps. The heap comes up as a low
  mound and steps up to the full heap; at each step cut-out pieces drop onto the spot where it grows (`flight`,
  landing as the step comes in) and stay there, so the drops and the growth match. (They first faded into the
  pile; the user wanted them to stay.) The steps come from a Flow
  stop-motion clip (Omni 1.2 Flash, 4 s, 720p, 12 credits): first frame the mound, last frame the heap, both on flat
  green (`work/s3b/video_frames.py`). The first clip, asked for a growing pile with nothing in the air, showed the
  pieces falling in anyway and could not be cleaned up; the prompt that worked asks for stop-motion where each new
  piece is already lying at rest (scene-53 in Flow). `python -I work/s3b/key_video.py <clip> work/s3b <kind>
  work/s3b/video site/heaps.js --hold 0` keys the green, finds the steps and writes the step stills (median of each
  hold) to `work/s3b/video/<kind>/steps/`; `python -I work/s3b/video_module.py site/img/heaps site/heaps-video.js
  <steps folder>...` copies them to `site/img/heaps/video/` and writes `heaps-video.js`. About 0.4 to 0.9 MB a heap.
  The engine writes `step` on the heap box (`heapGrow`, lane `grow`; the checks take it as whole steps); CSS shows
  the still with that index. Checks: see "Checks" above.
  The clips, each from `video_frames.py` (mound, then full heap) and the same prompt with only the food changed:
  pisang `scene-53` (mound `46-v2`), bakwan `scene-54` (mound `47-v1`, 11 steps, 0.89 MB), cireng `scene-56`
  (mound `48-v1`, 7 steps, 0.39 MB), tahu `scene-60` (mound `57-v1`, 11 steps, 0.88 MB), risoles `scene-61`
  (mound `58-v1`, 13 steps, 0.86 MB), mendoan `scene-66` (mound `64-v2`, 8 steps, 0.69 MB); 3.80 MB of stills
  in all. Cireng's first clip, `scene-55` (`cireng-stop-swell.mp4`), swelled smoothly
  after about 1.8 s instead of gaining pieces. The redo's prompt adds that the heap never swells, rises or grows
  smoothly, a step adds one whole piece and changes nothing else, and pieces never merge: use it for the next
  heaps. Its last step put the top piece above the heap's box (cut flat), so the clip is cut at 2.55 s, before
  that step (`ffmpeg -i cireng-stop.mp4 -t 2.55 -an -c:v libx264 -crf 10 -pix_fmt yuv420p cireng-stop-cut.mp4`), and
  `cireng-stop-cut.mp4` is the one keyed. The heap ends on the clip's last still, not on the heap photo, so the two
  need not match. Read each clip's `sheet.jpg` and `steps.jpg` before putting it on, and check that `key_video.py`
  reports almost nothing outside the still. `mounds_sheet.py` lays the six mounds in use beside their heaps; all
  sit on the heap's base line and centre. Tahu (`57-v1`) and risoles (`58-v1`) are 0.55 of the heap's height,
  mendoan (`64-v2`) 0.73. Mendoan's first clip, `scene-62` (`mendoan-stop-jump.mp4`, keyed in
  `video/mendoan-jump/`), started from mound `59-v1` at 0.44 and put the whole middle of the heap in at 458 ms,
  one cut-out as wide as the heap. Mendoan's heap is the tallest, so 0.73 still grows about as many page px as
  cireng. Flow keeps more of the heap than a mendoan mound prompt asks for: "one third" gave 0.41 to 0.52,
  "half" 0.73 to 0.75, "two thirds" 0.79 to 0.83 (`scene-59`, `65`, `64`, `63`).
- **Nudge:** lane `nudge` (add) on each piece. `point` springs pieces within 170 camera px away from the pointer
  (`springTo`, at most 44 px) and back when it leaves; `poke` kicks them upward. Only the drops move, and only on
  heaps whose last step is in; the still under them stays. page.js sends hover only where `(hover: hover) and
  (pointer: fine)`. The checks hover and tap pisang (motion probes "pisang hover" and "pisang poke"; page frames of
  the same name).
- **If a mask comes back, use only %:** Chrome drops a `radial-gradient` whose size mixes % and px in `calc()`,
  and with it the whole `mask-image`, with no error. Both checks stayed clean while that happened.
- **Taps:** each heap is one `button.heap-hit` clipped to its outline polygon; the card is a second target. A
  pointer tap starts the flying piece at the tap point, a keyboard press at the card.
- **Price cards:** one row 32 screen px above the window's bottom (the camera's bottom, where the window shows all
  of it), each under its heap's peak (the user's ask, 2026-12-15; they stood on the peaks before). `fitCards` in
  page.js writes `--below`, `--shift` and `--card-s`: a card moves aside to keep 12 px from its neighbours and the
  window's sides, and when the row is still too wide all six shrink (0.99 at 1024×768, on top of the camera's
  own scale).
- **Phone:** not designed yet, like the rest of the page. The heaps only scale with the camera; on a portrait
  phone the price-card row shrinks to about a quarter, so the phone design must place the cards anew.

## Section 3 to 4: the cart's pull-back

- **On trial (2026-12-16): the parallax pull-back** (the user's idea, built with the method of the project's
  `nano-banana-parallax` skill; no image was generated for it). Section 3's page (`.s3`, it slides up as one) holds
  three layers: the night market (`img/market.jpg`, Flow `scene-74`), the empty cart (`img/cart.webp`, from the
  user's `work/cart_empty.png`), and the heaps. From section 3 on, the cart's case frames the heaps: at rest only its
  back posts and the top of its frame show at the screen's edges; its front posts are just off the screen.
- **The camera move:** each layer scales about `PULL.focus` (the market's horizon), from 1 to its end size (market
  0.85, cart 0.214, heaps 0.228; the user asked for the cart 20% smaller than the first 0.268), 1 / size growing
  linearly with the camera's travel, as a flat layer at its own distance would. The heaps sit a little behind the
  case's front, so they shrink a little less than the cart. The heaps show only through the case's front opening
  (clip insets the engine writes on `.heaps`). The front rail starts on the heaps' lowest edge (1101), so it never
  uncovers the heap stills' cut bottoms. The market can't shrink further without a wider picture.
- **One still for the pull-back:** once the cards have left, `--pile` passes 0.5 (at 1473) and `img/pile.webp`, the
  six full heaps as one picture in the heaps' own px, shows while the live heaps hide, so the camera scales one
  image. It is the page itself, rendered at 1.5× by `work/s4/pile_still.mjs` with all else hidden; against the
  live heaps it differs by under 2 of 255 on average, only in resampling at edges. Rerender it after any change to
  the heaps.
- **The rain comes first:** `rain()` puts a `hold` lane (replace, order 1) on the market, the cart, the heaps and the
  clip, pinning each at its start, until the last drop rests (`holdUntil`); then the hold lets go over 500 ms and
  the camera catches up with the scroll. The let-go is an `engine.cross` on the engine's clock, so scrolling back
  above `T.dropAt` can cancel it and let go at once (`unhold`). Scrolling is never blocked. The heading and cards
  still leave with the scroll.
- **The cart picture:** `work/s4/layers.py` darkens it towards the wheels for the night, warms it a little, and sets
  it in its shadow, on a canvas 256 px wider each side (`PULL.cart.pad`). The shadow is the one Flow's cart casts in
  `scene-71`: that picture's brightness over the same street without the cart (`scene-69`), with their exposure
  difference taken out, scaled and placed by the tyre's and the leg's contact points. The comparison can't see the
  ground right under the cart, so a soft pool under the body and the tyre's and the leg's contacts are drawn in. Its
  edges on the dark market show no fringe.
- **Timeline:** `T.cartIn` [1440, 1480]: "AMBIL SENDIRI." and the price cards fade out over 24 vh; the still takes
  over at 1473. `T.cart` [1480, 1780]: the camera pulls back (sine in and out). 1780 to `T.end` 1840: rest on the
  cart.
- **Input:** past the handoff's middle (1460) the heaps are inert and hover and taps are off (`heapsCovered` in
  page.js). Scrolling back plays it all in reverse.
- **Dots:** a sixth, "Gerobak", from 1460.
- **The clip version, `?s4=clip`** (kept for comparison until the user picks): section 3 keeps the old glass case
  (`case-bg.jpg` on `.heaps`, covering the layers), and the canvas `#clip` fades in over the heaps from 1450 and is
  scrubbed. The clip (V5, `scene-75`): first frame `work/s4/case-piles.jpg` (the growing heaps at rest in the case,
  no copy, cards or chrome, rendered from the page), last frame `work/s4/cart-wide.jpg` (cart v1 plain over the market
  shrunk 15%; composited by `work/s4/cart_wide.py`). Its ends match those stills (corr 0.98), so the handoff shows
  only the copy and cards leaving. Frame 36 redraws the piles' detail; the pacing smooths over it.

## Conventions

- **The rule:** what moves the page or the camera follows the scroll (scrubbed video, page slides);
  what happens inside a section is triggered when the scroll crosses a point (`engine.cross`) and plays on its own
  clock; crossing back reverses it.
- Pictures live in camera px (1920×1080 box). Copy lives in window px and slides by `--page × --cam-s`.
- Lanes: `main` (scroll), `menu` (rolls and menu text), `drop` (the drops' fall), `grow` (a heap's step), `nudge`
  (add lane: hover and tap on the drops), `hold` (the pull-back waiting for the rain), `bump` (add lane, pill).
  Custom pose keys become CSS variables: `turn`, `roll`, `page`, `lift`; `frame` draws the canvas.
- Scroll windows use `ease.sineInOut` (no snap on fast scroll). Page slides are linear (1:1 with the scroll).
- Section copy leaves with a parallax fade (1.3× the page speed) and arrives at 1.15×.

## Flow assets

- Flow output folder: `C:\Users\chahy\flow-mcp-out\gorengan-s0\`. Images are free; videos cost credits (V0 to V4,
  then 12 for each heap clip, 18 for each 6 s pull-back). About 719 credits were left on 2026-12-16. Tell the user the credit cost before any video job.
- Scene map: B market at dusk `scene-05-v2`; D1 `scene-10-v3`, D2 `scene-12-v1`, D3 `scene-13-v2`, D4 `scene-15-v2`,
  D4 empty `scene-18`; cut-outs `scene-19` to `scene-24`; V2 video `scene-14`, V4 video `scene-17`; E1 `scene-25-v1`,
  E2 `scene-26-v1`. Heaps: pisang `scene-34-v1`, bakwan `35-v1`, cireng `36-v1`, tahu `37-v1`, risoles `38-v2`,
  mendoan `39-v2`; piece sheets `scene-40` to `scene-45` (v1 and v2 each, same kind order). Section 0 files (B, C,
  stool, V0 push-in, opening mock) are in `work/s0`; section 1 board in `work/s1`. Section 4 (`work/s4`): glass
  cases `scene-67`, `68` (68-v1 chosen, cropped to `case-bg.jpg`); the market without the case `scene-69` (v1
  chosen); carts `scene-70` (with letters), `71`, `72` (without; 71-v1 chosen); the wider market `scene-74` (the
  parallax pull-back's market layer); pull-back clips `scene-73` (market held still, not used) and `scene-75`
  (`?s4=clip`). The parallax pull-back's cart is the user's own `work/cart_empty.png`.
- For food, pass references as local file paths, never `asset:` titles: Flow then adds a "CHARACTER LOCK" clause.
- If Flow answers "fetch failed", restart its service yourself (`node C:\Users\chahy\flow-mcp\dist\studio.js` in a
  terminal tab), then reopen the project in its Chrome.
- Locked stills: pass the earlier still as `reference_images` with "exact 1-to-1 reference ... do not move,
  re-center, enlarge, rotate or crop ... The only change: ...". Registration has held every time.
- Flow videos have no alpha channel. Frames are cut with ffmpeg to WebP at 1280×720, quality 78.

## Next steps (in the plan's order)

1. **Pick the pull-back:** parallax (default) or the clip (`?s4=clip`); then delete the other, with its assets and
   checks.
2. **Section 4** (next): the cart moves from the centre to the left and is gone (the user's idea), then where to find
   the stall. Its copy is not written. The parallax layers make this a move of the cart layer over the market.
3. **Finish:** reduced motion (stills and crossfades; for the heaps, no rain and no nudge), loading, then the phone
   layout.

The user chose not to build section 0 (the opening) and to go straight to section 4 (2026-12-15). Its stills and
videos stay in `work/s0`; their first and last frames match the stills.

Optional: the fly-to-pill piece is the cut-out of the heap's first drop; a three.js version of the heaps was raised as possible.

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
