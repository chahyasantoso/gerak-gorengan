# gerak feedback from the gorengan site

Written 2026-12-14 while building `site/` (sections 1 to 3) with gerak from `C:\Data\dev\gerak`. Each item: what
happened, then a suggestion. Ordered by how much time it cost.

**Status 2026-12-15:** gerak fixed every item except 4d. 4d was flagged by the motion check, which has no page, so
gerak keeps it as a documented limit (backlog D60, option A's pixel test kept as the design if it is ever built).
The site names its covered stills `coveredStill` with an opacity limit and runs the last sweep at 4500 ms instead of
9000. See `C:\Data\dev\gerak\plan\gorengan-plan.md`. The site now uses those fixes and both checks are clean:

- 1: the module takes `{ engine, node }` and reads `engine.time().current`. The check fails a module that asks for
  `clock`.
- 2: gerak is installed with `npm install C:/Data/dev/gerak`; `npx gerak` works and the junction is gone.
- 3: page check scroll steps take `of`: `{ "scroll": 1350, "of": 1660 }`.
- 4a and 5: a key missing from the rest pose starts at its neutral value, and `kick` in an add lane settles at
  neutral. The pill's `scale: 1` rest key and the kick's `rest` are gone.
- 4b: the live region is back to a 1 px box with `clip-path: inset(50%)`.
- 4c: the motion check ignores opacity steps under 0.01. The `limits` in `check/motion.json` are gone.
- 6: `npx gerak docs <method>` works.
- 7: `element.runs()`, and `runs` per probe in the motion check's report.

## 1. The motion module can run without `clock`, and the check does not notice

- **What happened:** `motion.js` used `clock.now()` to schedule triggered runs (menu rolls, the drop). `page.js`
  called `motion({ engine, node })` without `clock`. `gerak check motion.js` passed, because the check supplies its
  own clock. The page crashed only in the browser, at the first triggered roll: `Cannot read properties of
  undefined (reading 'now')`.
- **Suggestion:** expose the clock on the engine (`engine.now()` or `engine.clock`), so a module never needs a
  separate `clock` argument. Or: the page writer could throw at once when the module's inputs ask for a missing
  argument.

## 2. Running gerak from a sibling project

- **What happened:** `npx gerak` was not found in this repo. The workaround was `node
  C:/Data/dev/gerak/dist/tools/bin.js check ...`, plus a directory junction `node_modules/gerak` pointing at the
  gerak repo so `check` could resolve `gerak/moves` imports in the module.
- **Suggestion:** document a `file:` dependency or `npm link` setup, or make the bin resolve gerak's own exports
  when the project has none installed.

## 3. Page check scroll steps only take a 0 to 1 share

- **What happened:** the page's timeline is in vh (0 to 1660). Every `{ "scroll": share }` step in
  `site/check/page.json` had to be computed by hand as `v / TOTAL`, and every timeline change broke all of them.
- **Suggestion:** accept a scroll position in other units, for example `{ "scrollVh": 1350 }`, `{ "scrollPx": n }`,
  or a unit the page declares (`{ "scroll": 1350, "of": 1660 }`).

## 4. Check false positives

- **A key missing from the rest pose reads as a jump.** The Pesan pill's rest pose had no `scale`. Its first `kick`
  in an add lane was reported as `pesan scale jumps 1 time, the largest 1`. Fix used: add `scale: 1` to the rest
  pose. Suggestion: treat a missing key as its neutral value (1 for scale keys and opacity, 0 otherwise), or report
  "scale is not in the rest pose" instead of a jump.
- **Screen-reader text counts as text held over.** A visually hidden live region (1 px, `clip-path: inset(50%)`)
  was reported as `heldOverText` under the plate and film. Fix used: move it to `left: -10000px`. Suggestion: skip
  text whose box is 1 px or less, or that a `clip-path`/`clip` hides.
- **Tiny opacity changes are reported, including "the largest 0".** Triggered text fades (`easeTo` restarting on
  menu letters) gave `mletter#33 opacity jumps 1 time, the largest 0`. Fix used: `limits` of `{ "opacity": 0.02 }`
  per name. Suggestion: never report a jump whose size rounds to 0, and give opacity a small absolute floor by
  default.
- **A layer hidden under another layer is still judged.** The D4 still fades in over 8 vh while the video canvas
  covers it at full opacity, so the fade is never seen. A fast reverse sweep flagged it. Fix used: a slower sweep.
  Suggestion (lower priority): a way to say "covered by X in this range", or a per-element `limits` example for it
  in the docs.

## 5. `kick` in an add lane settles off neutral when kicked twice

- **What happened:** two taps 120 ms apart kicked the pill's scale twice. The second kick started while the first
  was still ringing, so it settled at about 1.02 (`settledOff` in the module check). Fix used: `rest: { scale: 1 }`.
- **Suggestion:** in an add lane, default `rest` to the neutral value (1 for multiplying keys, 0 for others), since
  add lanes are offsets by nature. `rest` stays for other cases.

## 6. `npx gerak docs` has no entries for methods

- **What happened:** `npx gerak docs lane` printed nothing; `release`, `cross` and `smooth` had to be found by
  grepping `docs/engine.md`.
- **Suggestion:** docs by name for engine and element methods (`lane`, `release`, `run`, `cross`, `smooth`,
  `watch`, `cut`, `remove`), as for exports.

## 7. No way to see runs while debugging

- **What happened:** the drop seemed to start about 1 s late in the browser. Finding the cause (a hidden browser
  pane slowing animation frames, not gerak) took a temporary debug line in the module and a separate Node test of
  `release` followed by `run`. Runs have no end callbacks, so there is nothing to log by default.
- **Suggestion:** a dev option that lists active and scheduled runs per element with their lane, start time and
  state, or an event hook for run start and end.

## Round 2, from 2026-12-22: the new site in `web/`

**Status 2026-12-24:** the page runs on gerak's own build, with items 8, 16, 17, 19, 20, 28, 30 and most of 23 fixed (its
PRs 40, 45 and 54). [gerak PR 55](https://github.com/chahyasantoso/gerak/pull/55) answers most of the rest. It is on
gerak's main since 24 December, and the site does not use it yet:

| Item | In gerak PR 55 | What the site could drop |
| --- | --- | --- |
| 9, 25: dragging | `createHand` in the module, `drag` on the page: a finger rests to pick up, and a swipe scrolls | its own grip, hand and touch code |
| 10: one calculation for a whole word | `engine.deriveAll` | a derive for each letter |
| 11: jumps of the script itself | the check names them in `notes` and does not count them (410 findings became 22) | |
| 12: a slow module check | its passes play at the same time: about 18 s instead of 62 for `check/motion.json` | |
| 13: inputs that come and go | `engine.group()`, with `join` and `leave` | the `touch` element that stands in for a piece |
| 15: a real session that crashes | the numbers up to then are kept, and the burst is named | |
| 21, 26, 27: what a phone draws cheaply | engine.md, "On a phone" | |
| 22: slow frames on a phone | `createFrameRecorder` and `showFrames` | `rekam.js` |
| 29: a window over still content | a recipe with `derive` in engine.md | |
| 31: what is drawn ahead costs time | `"ahead"` lets go by itself after 250 ms | the 250 ms timer in `page.js` |

Also in it: `obeyReducedMotion(engine)`, one line in place of the page's `calm` branches, and the page check gets past the
loading screen, where it had been stuck.

Still open: a camera for a set of elements (14), telling a module what device it runs on (24), a check that counts drawing
tasks (26) or hides a part of the view as an address bar does (27), a warning for what keeps moving unseen (18), and a very
small build for a loading screen (29). New findings are added here while the site is built.

### 8. A page with a derived element never stops redrawing

- **What happened:** the finished menu roll, with nobody touching it, still asks for about 146 animation frames a
  second. On a blank page, an engine with a single derived element also kept ticking (about 72 frames in 500 ms) with
  0 writes. Nothing looks wrong, but it costs battery.
- **Likely cause (read from the code, not proven):** `active()` in `src/core/engine.ts` stays true while any run is
  `moving`, and a derived run never counts as finished.
- **Suggestion:** a derived run is moving only while one of its inputs is moving. A test: one derived element, input
  at rest, no frame requested after it settles.

### 9. Dragging something whose base keeps moving needs a workaround

- **What happened:** you can catch a bakwan while it rolls. A move that held it under the pointer had to know where
  the base was when the grab began. Reading `world.poseOf(base, start.at)` later in the run throws, because that time
  is older than the engine keeps. The workaround is a separate `hand` element with a `grip` from 0 to 1, and a derived
  food that blends between its base and the hand.
- **Suggestion:** a built-in `hold` (or `carry`) move that follows a pointer and hands back to a moving base. Or let a
  move read an element's live pose once, when the run starts, and keep it.

### 10. A group that shares one calculation repeats it for every element

- **What happened:** the letters of a word are laid out together, but each letter is its own derived element, so the
  whole word is laid out again for every letter on every frame.
- **Suggestion:** a group derive: one function that returns the poses of many elements, run once a frame.

### 11. The module check calls a jump in its own input a jump in the motion

- **What happened:** a burst whose `sweep` starts at a number other than the one the last burst ended on (0, then
  `"from": 340`) moves the scroll there in one frame. The check then reported jumps on most elements, and nothing
  said that the burst caused them. It took a second look to see that the page was fine.
- **Suggestion:** when a sweep's `from` differs from the input's value now, say so in the report, or treat it as a cut.

### 12. The module check is slow on a page with many derived elements

- **What happened:** `web/motion.js` has over a hundred elements. All six bursts in one run took more than the 60
  seconds I gave it. One process per burst, three at a time, took under 40 seconds.
- **Later, with the chilli section and the pile:** a single burst that scrolls the whole page takes 60 to 100 seconds.
- **Suggestion:** an option to run bursts in parallel, each from its own starting point. Item 10 would help too.

### 13. A derived element's inputs are fixed when it is made

- **What happened:** pieces you pick from the pile are made while the page runs. The letters of AMBIL should give way
  to any of them, but the letters were derived long before those pieces existed. The workaround is one `touch` element
  that stands in for whichever piece is being dragged; a piece flying on its own pushes nothing.
- **Suggestion:** let `derive` take a changing set of inputs, for example a group that elements can join and leave.

### 14. A camera for a group of elements

- **What happened:** the zoom out moves heaps, tags, letters, the bitten bakwan, the cart and the spanduk as one scene. Each
  derived element takes a hand-made `camera` pose as an input and maps its own position and scale through it
  (`seen()` in `web/gerobak.js`), and kicks have to be scaled down by hand while the camera is far away.
- **Suggestion:** a camera or parent transform that a set of elements can be put under, so that their own poses,
  springs and kicks stay in the scene's units, with a depth per element for parallax.

### 15. A real session that crashes gives no numbers

- **What happened:** one `gerak check --real` run ended with "Page crashed" and dropped every measurement up to then.
  Three later runs and a memory test did not crash, so the cause is not known.
- **Suggestion:** keep the frame times and memory from before the crash, and say which burst was running.

### 16. A pose is worked out again for every element that reads it

- **What happened:** the page has 252 elements, many derived from others that are derived themselves. `world.poseOf`
  composes its input from scratch for each reader, so one frame did 5,010 composes, about 20 for each element, also when
  the page stood still. With the processor slowed 4 times (Chrome's throttling, standing in for a slower phone) a frame
  took 30 to 56 ms, about 28 of it in scripts.
- **Suggestion:** keep each element's composed pose for the length of one `draw()` and give the kept one to every reader.
  Tried in a patched copy of gerak (`frame` in `createEngine`): scripts fell to about 7 ms and frames to 10 to
  27 ms. The readers then share one pose object, so a `derive` function must not change its inputs.
- Elements at rest whose inputs did not change could also skip their compose altogether.

### 17. The canvas writer makes the browser lay out the page every frame

- **What happened:** `render()` reads `canvas.clientWidth` after the page's elements have been written, which forces a
  layout: over a fifth of the script samples once item 16 was fixed. The page works around it by giving the canvas a
  fixed `clientWidth`.
- **Suggestion:** read the size once and again only from a `ResizeObserver`.

### 18. A run that names fewer keys leaves the old one running, unseen

- **What happened:** the bubbles were stopped with `easeTo({ opacity: 0 })`. The old move kept driving x, y and scale, so
  54 invisible bubbles were redrawn on every frame of the whole page. Naming every key fixed it.
- **Suggestion:** a note in the docs, a way to stop a lane in one call, and a warning in the diagnostics for elements
  that keep moving at opacity 0.

### 19. A rounding error can make a run throw

- **What happened:** in the page check a tap on the pile failed with "RangeError: gerak: 7499 is older than the engine
  keeps (7499.000000000001)", so the piece never reached the bag. `derived` reads its inputs at `start.at + t`, and that
  sum can come out a hair below the time it stands for, just under the horizon. It needs a run in the same instant as
  a draw, so it is rare on a live page, but the tap is lost when it happens.
- **Suggestion:** pass the time itself to `poseOf`, or allow for rounding in `time < horizon`. The page's own copy does
  the second.

### 20. A derived element is worked out again when nothing it reads has changed

- **What happened:** the page has about 150 derived elements over seven sections, and all of them were worked out on
  every frame, also those whose section was far off screen. On a phone that time comes off every frame.
- **What the page does now:** each section reads the scroll through a derived element that is clamped to the
  section's own stretch, and the page's copy of gerak skips a derived element whose input poses are the same as last
  time.
- **Suggestion:** do that skip in `derive` itself, and describe the clamped input as the way to build a long page.

### 21. The DOM writer leaves all layer choices to the page

- **What happened:** on a phone the browser drew the cart, the heaps and the letters again in every frame of the zoom.
  What helped: `will-change: transform` on what moves and on each picture inside it, shadows and masks baked into the
  pictures, font widths written in steps of 8 with `scaleX` for the rest, `visibility: hidden` at opacity 0, and
  parking what comes next just below the screen, so it is drawn before it is needed. The parking only works when no
  clipping element cuts it off.
- **Suggestion:** a page about this in the docs. Perhaps also writer options: hide at opacity 0, and round a named key
  to steps.

### 22. No way to see slow frames on a real phone

- **What happened:** the checks say if motion is right, not if a phone keeps up. The page got its own recorder
  (`web/rekam.js`, opened with `?rekam`): frame gaps for each section, with the share of late frames and the worst.
- **Suggestion:** a small recorder in gerak's tools that names the stretch of a sweep where frames were late.

### 23. A plain derived element still goes through lanes, claims and pruning

- **What happened:** most of the page's elements are derived and have nothing else running on them, yet each frame
  combines their lanes, collects claimed names and prunes runs. The page's copy goes straight to the function for
  these, which took about a tenth to a fifth off the script time per frame.
- **Suggestion:** a short path for elements with one full-weight lane that holds only the derive run.

### 24. A motion module cannot be told what device it runs on

- **What happened:** eased scrolling suits a wheel, but on a phone the same easing trails the finger and feels heavy.
  The spring of `engine.smooth` must be chosen when the module starts, and the check refuses any scene key besides
  `engine` and `node`. The page now has a second, named export that takes `touch`.
- **Suggestion:** let a scene carry the page's own options, or let a smoothed value change its spring later.

### 25. Draggable pieces eat swipes on a phone

- **What happened:** the gorengan could be dragged with `touch-action: pan-y`. A thumb swipes at a slant, and the
  browser then gave the whole swipe to the piece, so the page did not scroll at all. The user felt it as "not
  responding". Now a swipe always scrolls, and a piece is picked up by a finger that rests on it first.
- **Suggestion:** a drag helper, or a recipe in the docs, that does this for touch. And a page check that swipes at a
  slant over draggable things: no check so far uses a finger.

### 26. Squeezing or turning a picture can make the browser draw it again in every frame

- **What happened:** in the wok and the strainer the pieces turn and are squeezed a little (`scaleY`). The picture and its
  shadow, each on a layer of its own, were drawn again in every frame: over 2,000 drawing tasks in the opening. On the
  phone, parts of the gorengan went missing. Taking the layers away for that stretch halved it, but giving twelve
  pictures their layers back at once let shadows appear before their food. Food and shadow are now canvases, drawn
  once: 114 tasks for the same stretch.
- **Suggestion:** say in the docs which poses are cheap on a phone and which are not, with the canvas as the way out. A
  check could count drawing tasks for each stretch of a sweep: every motion check passed while the phone could not
  keep up.

### 27. A phone's address bar changes the height in the middle of a scroll

- **What happened:** the scene was laid out for the height with the bar showing. When the bar went away, things that
  waited just below the screen came into view. Laying the scene out again for the new height made it jump. Now it is
  laid out once, whatever waits below or fills the screen reaches down to the full height, and what stands at the
  bottom edge follows the bar with a short ease.
- **Suggestion:** a recipe in the docs with the two heights (`svh` and `lvh`), and a page check that runs with a part of
  the view hidden. Desktop browsers have no such bar, so nothing showed this before a real phone did.

### 28. What waits outside the screen is not drawn ahead

- **What happened:** the cart and the market waited just below the screen, in the belief that the browser would draw
  them there. A trace showed that it drew nothing until they came in, and then all of it in one frame. Now, once the
  page rests at the pile, they stand in place for 250 ms at 1% opacity and then wait as a speck on the screen, just as
  faint. In the test on the PC no frame of the zoom out was late after that.
- **Also:** opening the bag drew a layer as large as the screen again in every frame, because the scrim faded without a
  layer of its own. With `will-change: opacity` on what fades there, 766 drawing tasks became 91.
- **Suggestion:** a `warm` option in the DOM writer that does this for elements about to appear, and a note in the docs
  that waiting outside the screen does not help.
- **Built** in gerak PR 54 as `writer.drawing(node, "ahead")`; see note 31.

### 29. No move for a window that slides over still content

- **What happened:** on the loading screen a wave of oil rises over big words, and the letters turn from blue to red
  exactly where the wave is. The oil is a sheet with its wave edge cut once (`clip-path`). The sheet moves, and the red
  words on it move back by the same amount, so they stand still and only the cut travels. It uses transforms only.
- **Watch out:** both moves have to be written in the same frame. In the first version the wave ran as a CSS animation
  with its own clock and the words had a straight cut, and the user saw the two lines apart.
- **Suggestion:** a helper that takes a sheet and its content and writes the content's opposite pose with the sheet's
  (`x` and `y` at first; scale and turn need the full inverse).
- **Also:** the loading screen has to move before gerak has come in, so its first part is written by hand. A very small
  build with only the clock and the DOM writer would let gerak do that too.

### 30. Drawing ahead has a price in memory

- **What happened:** the cart and market of note 28, drawn ahead and kept, left too little drawing memory in an app's own
  browser (the Claude app's preview; Brave on the same phone was fine). The first opening of the Bungkus panel showed
  its list cut off. `--force-gpu-mem-available-mb=56` in Chromium shows the same. Drawing the list ahead too did not
  help. What did: letting go of what was drawn ahead, and hiding the page once the panel covers it. The user found
  the panel's move lighter as well.
- **Suggestion:** the `warm` option of note 28 needs its other half, a way to let go: the writer hides (`visibility`) what
  has opacity 0 or lies wholly outside the stage, and a group can be marked as covered. The page still says what covers
  what, since gerak cannot know that a layer is opaque. The docs' phones page should name the flag as a test.
- **Built** in gerak PR 54 as `writer.drawing(node, "none")`. The site uses it.

### 31. What is drawn ahead costs time in every frame

- **What happened:** with `drawing(node, "ahead")` the cart and the market lie over the whole screen at opacity 0.001. On a
  laptop size in the test (no graphics card), 14 to 24 frames of a 2.5 s scroll at the pile came late, against none before.
- **What the site does now:** `"ahead"` for 250 ms, then `"auto"`, with `will-change: opacity` on those nodes. Chromium keeps
  the drawings at opacity 0 then, and they cost nothing in a frame: no late frames at the pile again. `"none"` lets them go.
- **Suggestion:** let `"ahead"` do this itself, so that a page only says ahead or none. Until then, say it in the docs.

### 32. Something that hangs from a moving point

- **What happened:** the claw of the claw machine (`web/capit.js`) hangs on a cord from a trolley, and should swing as the trolley sets off and
  brakes. No move does that, so the page guesses the pushes: a `kick` one way at the start and one back before the end, from the way's length and time.
- **Suggestion:** a move that follows a point as a pendulum does, `hang({ from, long })`, whatever moves that point.

### 33. Where is it now?

- **What happened:** the claw lets go of a gorengan, which goes on as an element of its own from the same place. The page cannot ask an
  element for its pose, so it reads the place back from the browser with `getBoundingClientRect`.
- **Suggestion:** `element.pose()`, the composed pose at this moment, for a hand-over from one element to another.

### 34. One thing after another

- **What happened:** a trip of the claw is nine steps, each waiting for the one before, and it can be broken off halfway. Built with a generator
  that yields how many ms to wait, and timers.
- **Suggestion:** a small sequence helper on the engine's own clock, which can be cancelled and stands still when the page is hidden.

### Worked well in this round

- `derive` with live composed poses: grabs, pokes and reversals reach the letters with no extra code.
- A custom key can drive a font's width axis, so letters really get narrower.
- The page check found the old word still showing through under the next color, and two title letters lying on top of
  each other during the toss.
- `routeWriters`: the bubbles on a canvas and the page's elements run from one engine.
- The moves are plain functions, so `keyframes` could be read at any point of a path. The gorengan leave the strainer
  at the speed it was swinging because of that.

## Worked well, keep as is

- Custom pose keys written as CSS variables (`turn`, `roll`, `page`, `lift`): the page combines them in CSS.
- `engine.cross` with `forward` and `back`: a clean base for scroll-triggered actions that reverse.
- `call` and `probe` steps in the module check: tested taps (`add`, `order`) with no page.
- `release` behaves as documented; a run started long after a release begins on time (checked in Node).
- `engine.smooth` for Lenis-like scroll, and `splitText` for the letter reveals.
- `arc`, `kick` and custom moves `(t, start, params) => pose | null`: the drop and the fly to the pill are small
  custom moves.
