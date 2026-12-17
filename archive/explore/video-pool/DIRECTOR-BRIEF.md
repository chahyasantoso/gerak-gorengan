# Gorengan Pool Slide — Director's Brief & Shot List (16:9 Desktop Hero)

> **Phase 1 Status:** Complete — **0 credits spent** (4 studio-grade 2K 16:9 stills generated, visually verified, and locked). Ready for user sign-off before queueing any video generation.

---

## 1. Flow Session & Credit Balance

| Field | Value |
|---|---|
| **Flow Project URL** | `https://flow.google.com/project/a27a9393-bb8d-4eb8-9ff1-642fdba10a4f` |
| **Signed In / Project Open** | `true` / `true` (clean dedicated project, 4 locked keyframes) |
| **Account Plan** | Not displayed in Flow account readout (`""`) |
| **Live Credits Remaining** | **860 credits** (unchanged before and after Phase 1) |
| **Phase 1 Credits Spent** | **0 credits** (Nano Banana 3 — 16:9 images at 0 credits each) |
| **Default Video Model** | Omni 1.2 Flash (`16:9`, 3–15s per clip; free `1080p` upscale on `720p` downloads) |

---

## 2. Approved 16:9 Keyframe Pack (Visual QA Passed)

All four assets were generated at `2720×1530` (16:9 widescreen, 2K), visually inspected, and converted to lossless `.png` inside `c:\Data\dev\gerak-gorengan\explore\video-pool\`.

| # | Local File | Flow Asset Title | Reference Anchors | Visual QA Notes |
|---|---|---|---|---|
| **0** | [`character-sheet.png`](file:///c:/Data/dev/gerak-gorengan/explore/video-pool/character-sheet.png) | `gorengan-pool-video-kf-scene-01` | None (clean character lock) | **A+ Pass.** All 6 Indonesian gorengan unmistakably distinct in 2×3 lineup on `#FFF9F1` cream: *bakwan sayur* (top-left), *tahu isi* (top-center), *tempe mendoan* (top-right), *pisang goreng* (bottom-left), *cireng* (bottom-center), *risoles* with ragout (bottom-right). Uniform photorealistic crispy fried textures, dark espresso (`#2B1C14`) stick limbs, bright expressive white-and-black eyes, zero text/labels/grid lines. |
| **1** | [`keyframe-01-pool.png`](file:///c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-01-pool.png) | `gorengan-pool-video-kf-scene-02` | `character-sheet.png` | **A+ Pass.** Spotless sleek twin-handled matte-black wok on warm cream-latte `#F4E8DA` stone with sunlit afternoon beams. Crystal-clear luminous honey-gold oil with bright ripples & caustics. All 6 exact characters on-model and splashing joyfully; *tempe mendoan* lounging in terracotta-and-cream striped mini pool float ring; miniature matching cocktail umbrella clipped on the upper-right wok rim. |
| **2** | [`keyframe-02-spill.png`](file:///c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-02-spill.png) | `gorengan-pool-video-kf-scene-03` | `character-sheet.png`, `keyframe-01-pool.png` | **A+ Pass.** Exact same spotless twin-handled matte-black wok (with striped umbrella & mini float ring for continuity) lifted to upper-right and tilted ~38°. Glorious curved ribbon of sunlit honey-gold oil cascading diagonally toward lower-left like a waterpark slide. All 6 exact characters surfing the wave with espresso stick arms thrown up in pure joy, kicking legs, thrilled expressions, and crisp sunlit droplets. |
| **3** | [`keyframe-03-piles.png`](file:///c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-03-piles.png) | `gorengan-pool-video-kf3-v3-scene-01` | User *gunungan* etalase visual direction *(zero character references)* | **A+ Pass.** 100% pure authentic Indonesian culinary photography — zero limbs, zero eyes, zero cartoon artifacts, zero watermark text. Monumental towering *gunungan* mountains of dozens of freshly fried gorengan filling ~80% of the 16:9 frame inside a sunlit cream-painted wooden glass *etalase* display case: soaring left peak of golden breaded *risoles* above stuffed *tahu isi* overflowing with sprouts & carrots, surging center/lower-left peaks of craggy *bakwan sayur* and caramelized *pisang goreng*, towering sky-high right stack of crispy *tempe mendoan* with scallions, and an overflowing lower-right foreground mound of puffy pale *cireng*. Warm golden afternoon sunlight backlights crispy honey-amber edges through spotless clear glass with delicate rising hot steam wisps and dreamy sunlit street bokeh outside. |

---

## 3. Creative Director Choreography & Camera Notes

### Why **Push-In Arc → Speed-Ramped Crane-Dive Follow → Steam-Dissolve Pull-Back Settle**?
- **Hero-first pacing:** A desktop landing hero needs an immediate smile in the first 2 seconds (gentle push-in arc admiring the wok pool party), a kinetic dopamine surge in the middle (speed-ramped tilt & downward crane-dive riding the golden slide), and a rock-steady appetizing finish (pull-back settle revealing monumental, backlit golden *gunungan* mountains of freshly fried gorengan piled sky-high inside a sunlit cream-wood glass *etalase* display case).
- **Why not `orbit-360` or `dolly-zoom`?** A full 360° bullet-time spin freezes the playful splashing energy and disorients left-to-right web framing, while a Vertigo dolly zoom introduces psychological tension instead of warm street-food joy.
- **Optional spicy camera twists (if desired during production):**
  - **`axis-flip` twist (Clip 2):** Add a cheeky 360° barrel-roll around the lens axis right as the golden spray & steam sweep across frame, landing upright on the towering backlit *gunungan* mountains.
  - **`whip-pan` / Whip-Dive twist (Clip 2):** Replace the smooth crane-dive with an energetic motion-blurred downward whip straight from the tilted wok rim into the steaming sunlit glass *etalase*.

> **Important Flow Composer Rule:** On video scenes, Flow accepts `first_frame`/`last_frame` **OR** `reference_images`, never both simultaneously. Because our keyframes already lock every character, wok prop, lighting angle, and palette, both options below use pure `first_frame` → `last_frame` control (plus exact `.mp4` last-frame chaining between Clip 1 and Clip 2 in Option A).

---

## 4. Recommended Option A — 2-Clip Unbroken Director's Cut (12s Total)

Two frame-locked 6-second clips stitched seamlessly (`clip-02` starts on `clip-01.mp4`'s exact final frame), preserving total control over the mid-action waterslide climax.

### Clip 1 — Pool Party to Waterslide Launch (`6s`, `16:9`)
- **Frames:**
  - `first_frame`: `c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-01-pool.png`
  - `last_frame`: `c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-02-spill.png`
- **Technique:** `speed-ramp`
- **Omni 1.2 Flash Prompt:**
  > Continuous single-take 16:9 commercial tabletop shot in a sunlit cream-latte studio (#F4E8DA) with warm afternoon sunbeams from the upper-left. 0.0–2.5 s: Slow playful push-in and gentle 18-degree arc around a spotless sleek twin-handled matte-black round wok filled with crystal-clear shimmering honey-gold oil, where six crispy golden Indonesian gorengan characters with dark espresso stick arms, kicking stick legs, and bright cheerful cartoon eyes (craggy bakwan sayur, stuffed tahu isi, tempe mendoan lounging in a tiny terracotta-and-cream striped inflatable float ring, fanned pisang goreng, blistered oval cireng, and breaded risoles) bob, wave excitedly, and kick sparkling golden ripples beneath a miniature terracotta-and-cream striped cocktail umbrella clipped on the rim. 2.5–6.0 s: Smooth speed-ramp into a dynamic energized crane-tilt as the spotless matte-black wok lifts smoothly into the upper-right of the frame and tilts sharply downward at 38 degrees, unleashing a sweeping curved ribbon of crystal-clear luminous honey-gold oil cascading diagonally toward the lower-left like a thrilling waterpark slide; all six thrilled gorengan characters launch over the rim surfing the gleaming golden wave together with their espresso stick arms thrown straight up in pure joy, legs kicking, surrounded by sparkling sunlit droplets while the tiny striped umbrella and float ring stay tucked by the rim. Photorealistic high-speed studio food cinematography, 85mm crisp shallow depth of field, warm sunlit upper-left key light, lively playful splash, cheerful bubbly sizzle, and joyful whoosh sound effects, no dialogue, no text.

### Clip 2 — Golden Slide Dive to Monumental *Gunungan* Etalase (`6s`, `16:9`)
- **Frames:**
  - `first_frame`: `<path-to-finished-clip-01.mp4>` *(exact frame-locked join from Clip 1's last frame)*
  - `last_frame`: `c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-03-piles.png`
- **Technique:** `match-cut` *(or `speed-ramp`; optionally swap to `axis-flip` or `whip-pan` for the spicy twist)*
- **Omni 1.2 Flash Prompt:**
  > Continuous single-take 16:9 commercial culinary transition in warm sunlit cream-latte golden afternoon light. 0.0–2.4 s: The camera performs a smooth energized downward crane-dive following the six thrilled crispy golden Indonesian gorengan characters (bakwan sayur, tahu isi, tempe mendoan, pisang goreng, cireng, risoles) as they surf swiftly down the sweeping curved ribbon of crystal-clear honey-gold oil cascading from upper-right to lower-left, sparkling sunlit droplets trailing around them. 2.4–4.0 s: At the base of the slide, a bright luminous burst of shimmering golden spray blooms seamlessly into a soft, radiant veil of crisp warm white culinary steam sweeping cleanly across the frame, magically masking their landing and multiplication into abundant real street food. 4.0–6.0 s: The camera pulls back slightly and settles into a rock-steady eye-level hero tableau as the translucent warm steam clears upward into golden afternoon backlight, revealing monumental, towering backlit *gunungan* mountains of dozens upon dozens of freshly fried authentic Indonesian gorengan piled sky-high inside a sunlit cream-painted wooden-framed glass *etalase* display case — a soaring left mountain of golden breaded risoles stacked above stuffed tahu isi overflowing with bean sprouts and carrots, surging center and lower-left peaks of craggy bakwan sayur and caramelized crispy pisang goreng, a dramatic tall stacked mountain of crispy golden tempe mendoan speckled with scallions rising high on the right, and an overflowing lower-right foreground mound of puffy pale-white blistered cireng — with warm late-afternoon sun streaming from behind through spotless clear glass, glowing translucent honey-amber through crispy batter edges, delicate wisps of hot steam rising gently, and a softly blurred sunlit Indonesian street melting into warm golden bokeh outside. Editorial commercial culinary cinematography, crisp 50mm shallow depth of field, thrilling water-slide whoosh resolving into a crisp gentle crunch, soft steam hiss, and warm appetizing acoustic chime, no dialogue, no text.

### Assembly Note (Option A)
- Because `clip-02` uses `first_frame: "<clip-01.mp4>"`, `flow_assemble` can join both clips cleanly into a single seamless `12s` master MP4 (with optional `0.04s` trim on Clip 2's first frame if needed to avoid a single duplicated frame at the stitch).

---

## 5. Alternative Option B — 1-Clip Express Cut (10s Total)

A single continuous 10-second generation directly from Pool Party (`keyframe-01-pool.png`) to Monumental *Gunungan* Etalase (`keyframe-03-piles.png`). Costs fewer credits and requires no stitching, with slightly less guaranteed precision on the exact mid-air waterslide pose than Option A.

### Express Single Clip (`10s`, `16:9`)
- **Frames:**
  - `first_frame`: `c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-01-pool.png`
  - `last_frame`: `c:/Data/dev/gerak-gorengan/explore/video-pool/keyframe-03-piles.png`
- **Technique:** `speed-ramp`
- **Omni 1.2 Flash Prompt:**
  > Continuous single-take 16:9 commercial hero shot in warm sunlit cream-latte golden afternoon light. 0.0–2.5 s: Slow playful push-in admiring six joyful crispy golden Indonesian gorengan characters with dark espresso stick arms, kicking legs, and bright cheerful cartoon eyes (bakwan sayur, tahu isi, tempe mendoan lounging in a tiny terracotta-and-cream striped float ring, pisang goreng, cireng, risoles) splashing happily in crystal-clear shimmering honey-gold oil inside a spotless sleek twin-handled matte-black wok with a miniature striped cocktail umbrella on its rim. 2.5–6.0 s: Smooth speed-ramp and dynamic crane-dive as the spotless wok lifts to the upper-right and tilts sharply downward, pouring a sweeping curved ribbon of luminous honey-gold oil like a thrilling waterpark slide while all six thrilled characters surf down the golden wave together with stick arms thrown high in joy and sparkling sunlit droplets flying. 6.0–7.8 s: A bright radiant splash blooms into a clean veil of crisp warm white culinary steam sweeping across the frame, magically masking their landing and multiplication into abundant freshly fried street food. 7.8–10.0 s: The camera pulls back and settles rock-steady as the translucent steam clears upward into glowing golden afternoon backlight, revealing monumental, towering backlit *gunungan* mountains of dozens of freshly fried authentic Indonesian gorengan piled sky-high inside a sunlit cream-painted wooden-framed glass *etalase* display case — a soaring left peak of golden breaded risoles over stuffed tahu isi, surging center and lower-left peaks of craggy bakwan sayur and crispy caramelized pisang goreng, a dramatic tall right peak of stacked crispy tempe mendoan with scallions, and an overflowing lower-right foreground mound of puffy pale-white blistered cireng — with translucent honey-amber backlit crispy edges, delicate rising hot steam wisps, and dreamy softly blurred sunlit street bokeh beyond spotless clear glass. Photorealistic commercial culinary cinematography, shallow depth of field, joyful splash, waterslide whoosh, soft crisp steam hiss, no dialogue, no text.

---

## 6. Exact Credit Cost Table (Omni 1.2 Flash)

Pricing reference from Flow live rules: Omni 1.2 Flash at `720p` costs **3 credits/s** up to 10s (and 6 credits/s past 10s); `360p` drafts cost **1 credit/s** (a third of `720p`); downloading `upscaled` `1080p` from a `720p` clip is **free (0 extra credits)**.

| Option | Format & Resolution | Duration | Clips | Credits per Clip | Total Credits | Remaining Balance (from 860) |
|---|---|---|---|---|---|---|
| **Option A — Draft** | `360p`, `16:9` | `12s` (`2 × 6s`) | 2 | `6` + `6` | **12 credits** | 848 |
| **Option A — Production (Recommended)** | `720p` + free `1080p` upscale, `16:9` | `12s` (`2 × 6s`) | 2 | `18` + `18` | **36 credits** | 824 |
| **Option A — Extended Production** | `720p` + free `1080p` upscale, `16:9` | `16s` (`2 × 8s`) | 2 | `24` + `24` | **48 credits** | 812 |
| **Option B — Draft** | `360p`, `16:9` | `10s` (`1 × 10s`) | 1 | `10` | **10 credits** | 850 |
| **Option B — Production** | `720p` + free `1080p` upscale, `16:9` | `10s` (`1 × 10s`) | 1 | `30` *(set `max_credits: 30`)* | **30 credits** | 830 |

### Recommended Next Step
1. Review the 4 locked stills (`character-sheet.png` + `keyframe-01..03.png`).
2. Approve **Option A Draft (`12 credits`)** first to validate the motion choreography and magical steam transition at minimal cost, then render **Option A Production (`36 credits` + free `1080p` upscale)** once motion is approved — or jump straight to **Option A Production (`36 credits`)** if you want the final hero immediately.
