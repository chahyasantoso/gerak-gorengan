# Scene plan: gorengan website

Plan of record, third draft, 2026-12-14. Discuss changes before building. Techniques referred to by number are in
[web-techniques.md](web-techniques.md). The test build is in `site/` (sections 1 to 3); stills and videos made so far
are in `work/s0`, `work/s1` and `site/img`.

## Journey

"From the hot oil to your hands." The same six gorengan pieces travel through every section, and each section starts
where the last one's movement ended.

## Style

- **Clean street.** Real photos of a tidy gorengan cart at a pasar malam: clean glass, stainless steel, clear golden
  oil, neat rows. Street life without grime. Reference for the clean food frames: a scroll-scrubbed pizza site
  (library case #561): one locked camera, the food on the right, text in the empty left third.
- **Colors:** cream background (`#d9ccbd`, sampled from the counter), dark brown type, sambal red only as a small
  accent (kicker lines, the order count, price marks, one red plastic stool).
- **Type:** a chunky display face for the title and headlines; a plain readable sans for body text; small red
  letter-spaced kicker lines above headlines. Copy in Bahasa Indonesia, all draft for now.
- **No doodles, no drawn character, no flat color panels.** Steam, light and motion are real, baked into the photos
  and videos.

## Composition rules

- One star per frame, placed on a third line, not centred.
- Text on the empty side.
- Big things cut by the frame edges.
- A near element in a corner for depth.
- Keep the star on the same side (right) across frames so the camera moves line up.

## How things move

- **The rule: what moves the page or the camera follows the scroll; what happens inside a section is triggered by the
  scroll and then plays on its own.** Scrubbed video, page slides and pans follow the scroll exactly, and scrolling
  back plays them backwards. Rolls, drops and text swaps start when the scroll crosses a point and run on their own
  clock; crossing back starts the reverse.
- **Every section rests on a designed still.** Motion travels between stills.
- **Camera moves through the photo world** are video frames scrubbed by scroll (technique 10). Flow makes each video
  from a start still to an end still; the frames are drawn on a canvas. At both ends the sharp still replaces the
  softer video frame.
- **The six pieces moving on their own** (menu, the drop into the case, piles, cart) are cut-out images moved in code
  with gerak.
- **Handoffs:** where a video ends on the pieces, the cut-outs are laid over the last still at the pieces' exact
  positions, and the still swaps to a version without the pieces under them, so nothing jumps.
- **A page change slides like a normal page:** the old section moves up 1:1 with the scroll while the next comes up
  from below. Its text moves a little faster than the picture (parallax) and fades as it goes; the new section's text
  rises in the same way.
- One pinned screen over a long scroll. The pictures sit in a 1920×1080 frame scaled to cover the window; text is
  placed against the window edges so a different screen shape never crops it. Scroll is smoothed (Lenis-like).
- **Page chrome:** hidden on the first frame. Once scrolling starts: the wordmark top-left, a dark "Pesan" (order)
  pill with a red count top-right (it is the cart), and a small section index on the right edge.

## Sections and transitions

Scroll lengths are in screen heights (vh). Status in brackets.

### 0. Opening: where is it, what is it (about 100vh at rest) [stills and video made, not built]

- **Still B (first frame):** a pasar malam at dusk: red canopies, string lights, a gentle crowd. The cream cart sits
  on the right, its lamp on, steam rising from the wok. The chunky title in the empty top-left with one short line
  under it. A red plastic stool in the bottom-left corner as the near layer.
- **Layers:** the market photo (B), the stool as its own transparent image, the title.
- **Draft copy:** title "gorengan." (working name), line "Digoreng sedikit-sedikit, dari sore sampai habis."
- Known: the cart came out larger than planned (about 45% of the width), so the zoom is a bit shorter. The line under
  the title needs a calm patch of sky or a soft fade behind it.

### Transition 0: zoom in to the wok (about 200vh) [video made]

- **Video V0, B to C:** one smooth push from the market into the wok, 8 s, 192 frames. Scroll scrubs the frames.
- On top, in code: the stool grows faster than the video and leaves through the bottom-left corner (depth); the title
  drifts up and fades; the chrome fades in.
- **Still C (end):** the wok fills the screen, seen from the side at the cart, clean hot oil, steam rising.

### Transition 0 to 1: tilt down into the oil (about 100vh) [video made, flawed]

- **Video V1, C to D1:** the camera tilts from the side view to straight above the wok.
- Known flaw, left for now: it holds for 2.5 s, then dissolves bubbling oil into calm oil before it tilts.

### 1. Fry: is it fresh? (660vh) [built]

- **Locked top-down camera.** The wok is big on the right, cut by the right and bottom edges, on the cream counter.
  The empty left third holds the text. The strainer rests in the bottom-left corner as the near element.
- **Stills and videos:**
  - D1: clear golden oil, the wok empty.
  - Video V2, D1 to D2: the six raw pieces slide into the oil (scrubbed).
  - D2 to D3: the pieces turn golden. A slow crossfade of the two stills (the V3 video turned golden too fast).
  - Video V4, D3 to D4: a hand brings the strainer in, lifts all six, and leaves (scrubbed).
- **Text** per step: kicker, headline, two lines; the letters rise in and leave. The section index shows the step.
- **Draft copy:** "MINYAKNYA BERSIH." / "DIGORENG PAS DIPESAN." / "DIANGKAT PANAS-PANAS."

### Transition 1 to 2: off the strainer, page slides up (about 150vh) [built]

- **Handoff:** six cut-outs appear over D4 at the pieces' exact spots; under them D4 swaps to the same frame with an
  empty strainer.
- **Pieces lift** toward the camera (they grow and gain a shadow).
- **Page slide (scroll):** the wok, strainer and counter slide up and out like a page, 1:1 with the scroll. The
  "DIANGKAT PANAS-PANAS." text slides up 1.3 times as fast and fades, gone before it reaches the wordmark. The menu
  text rises from below at 1.15 times the speed and fades in.
- **Pieces fly (scroll):** pisang goreng arcs to the hero spot on the right third and grows; the other five arc off
  the right edge, spinning as they go, and wait there.

### 2. Menu: what's on it? (about 450vh) [built]

- **One hero piece at a time** on the right third over plain cream, real photos. The left side shows "MENU 1 / 6",
  its name as the headline, and a two-line story.
- **Scrolling triggers a roll.** A stop every 80vh. Crossing a stop rolls the current piece out to the left and the
  next one in from the right, in about a second, whatever the scroll speed. The pieces roll like wheels: the spin
  always matches the distance. The text swaps at the same time (old letters leave, new ones rise in). Crossing back
  rolls back.
- **Order:** pisang goreng, bakwan, cireng, tahu isi, risoles, mendoan. Long pieces roll fully like the round ones.
- No tap in the menu: with one piece on screen there is nothing to pick.

### Transition 2 to 3: into the case (about 100vh) [built]

- **Slide (scroll):** after mendoan, the cream menu page slides up and the cart's glass case comes up from below, like
  the 1 to 2 page slide. The menu text leaves with the same parallax fade; "AMBIL SENDIRI." rises in on the cream wall
  above the case, top left.
- **Drop (triggered):** once the case is in place, five pieces per tray fall in through the glass (they show only
  inside it, as if dropped in from the top), land one after another with a small bounce, and about 1.4 s later the
  tray's photographed pile from E2 fades in over them. The four trays on screen fill on arrival, one after another;
  trays 5 and 6 fill as the pan brings them in. Scrolling back up out of the case empties all six; coming back fills
  them again. Panning back keeps them full.

### 3. Pick and buy: how do I order? (about 320vh) [built]

- **Stills E1 and E2:** the cart's glass case straight on, six paper-lined steel trays in a row, warm lamp light.
  E1 is empty; E2 is the same frame with six piles in menu order. About 1.5 screens wide, top of the case at about
  45% of the height, so the case is cut by the bottom and side edges.
- **Pan (scroll):** scrolling moves the case sideways from tray 1 to tray 6.
- **Price cards (draft, "contoh"):** pisang goreng 2.000, bakwan 1.500, cireng 1.500, tahu isi 2.000, risoles 2.500,
  mendoan 1.500.
- **Tap a pile (triggered):** a small piece arcs from the pile to the "Pesan" pill, the pill bumps and its count goes
  up. Each tray is one button with its price card; a tray that has not filled yet does nothing. A tray off screen
  scrolls into view when it takes keyboard focus. Screen readers hear "Risoles masuk kantong. 3 item."
- **The order list:** the pill opens a small list under it: count, name and cost per kind, the total, the note
  "Contoh saja: pesanan ini belum terkirim ke mana pun.", Kosongkan (empty) and Tutup (close). Esc or a click
  outside closes it.
- **Draft copy:** "AMBIL SENDIRI." "Ketuk tumpukan buat masuk kantong."
- Known: the case's cream wood (`#bbab94`) is a little darker than the page cream, so its top rail shows as a
  slightly darker band. The falling pieces are the top-down menu cut-outs squashed for the case's angle; side-view
  cut-outs per kind would match the piles better.

### Transition 3 to 4: zoom out to the street (about 200vh) [planned]

- **Stage 1, in code:** the case and its piles shrink together until the case is the size it is in still F.
- **Stage 2, video:** still F is the whole cart at night, lights on, the piles in its case. It crossfades in (the
  piles are small by then, so the switch does not show). **Video V5, F to G:** the camera pulls back to the market.

### 4. Ending: where to find us (about 100vh) [planned]

- **Still G:** the opening market (B) at night, the same framing, the cart with all its lights on. Location and
  hours where the title was, marked as examples.
- **Optional last beat:** the cart's lamps switch on one by one (technique 12).
- **Draft copy:** "MANGKAL DI SINI." plus address and hours (contoh).

### Transition 4 to 0: the loop

- A "Kembali ke atas" link scrolls to the top; because G and B share their framing, night crossfades back to dusk on
  the way.

## What gets made

**Flow images** (Nano Banana 3; each made from the earlier ones as references so the cart and pieces stay identical):

| Image | What | Status |
|---|---|---|
| B | Pasar malam at dusk, cart on the right | made |
| Stool | Red plastic stool, lit for dusk, transparent | made |
| C | The wok at the cart, side view | made |
| D1 to D4 | Top-down wok on the cream counter: empty, raw pieces, golden, strainer lifting | made |
| D4 empty | D4 with the strainer empty, for the handoff | made |
| Pieces | Six golden hero pieces, transparent cut-outs | made |
| E1, E2 | The glass case straight on, 4:1 (4096×1024): empty, and with six piles | made |
| Pile tiles | E2 cut into six soft-edged tiles, one per tray | made |
| Pile pieces | Side-view cut-outs per kind for the falling pieces | optional |
| F | The whole cart at night, lights on, piles in the case | to do |
| G | Still B relit at night | to do |

**Flow videos** (Omni 1.2 Flash, start and end still; they cost credits, checked before generating): V0 push-in, V1
tilt down, V2 raw in, V3 frying (replaced by a crossfade), V4 strainer lift are made (93 credits); V5 pull-back to
do. Frames cut with ffmpeg as WebP at 1280×720, loaded coarse first; the frames carry no sound.

**In code:** text, chrome, the pieces' moves, the drop and piles, the cart, the canvas frame player, all with gerak.

## Order of work

1. Sections 1 and 2 built as a test (done).
2. Transition 2 to 3 and section 3: the slide, the drop, the pan, prices, tap to add, the order list (done).
3. Section 0 and its two videos on the page.
4. F, G, V5, then transition 3 to 4 and section 4.
5. Finish: a reduced-motion version (each section's still, crossfades instead of video and rolls), loading, then the
   phone layout.

## Risks

- A video's first or last frame may drift from its still: crossfade over a few frames, or regenerate.
- The cart and the six pieces must stay identical across many images: always generate from references.
- The videos are heavy: per-section loading, and a lighter version for phones later.

## Open questions

- The site name: "gorengan." is a working name.
- The display font in the repo is a demo version (its hyphen draws a "DEMO" mark): a licensed copy, or another
  chunky face.
- The storyboard from the Google tool: never received.
- Video flaws left for later: V1's dissolve, V2's pop-ins, the hand visible in V4.

## Changes from earlier drafts

- First draft: dropped the yellow doodle layer, the line-drawn penjual, flat yellow silhouettes, flat color panels,
  the red-block opening, the transparent steam wipe, and the Poco a Poco palette. The opening zoom became scrubbed
  video, and the 0 to 1 swap a video tilt.
- Second draft: the street became a pasar malam. The menu became one hero piece at a time with triggered rolls,
  instead of a curve of six with tap to open. The 1 to 2 transition became a page slide upward. The scroll-versus-
  trigger rule was added.
- Earlier alternative, still dropped: the scrapbook look.
