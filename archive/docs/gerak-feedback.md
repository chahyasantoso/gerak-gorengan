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

## Worked well, keep as is

- Custom pose keys written as CSS variables (`turn`, `roll`, `page`, `lift`): the page combines them in CSS.
- `engine.cross` with `forward` and `back`: a clean base for scroll-triggered actions that reverse.
- `call` and `probe` steps in the module check: tested taps (`add`, `order`) with no page.
- `release` behaves as documented; a run started long after a release begins on time (checked in Node).
- `engine.smooth` for Lenis-like scroll, and `splitText` for the letter reveals.
- `arc`, `kick` and custom moves `(t, start, params) => pose | null`: the drop and the fly to the pill are small
  custom moves.
