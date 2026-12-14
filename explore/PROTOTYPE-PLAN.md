# Gorengan Dual-Track Prototype Plan (Desktop Pass 1)

**Role split:** Creative Director & Orchestrator (planning, direction, asset specs, review) → Claude Code workers (`claudeAgent`: Opus 5.5 / Sonnet 5.5) for execution.  
**Scope:** Desktop-only (`1440×900` primary, clean down to `1200px`; mobile deferred until direction is validated). Full end-to-end pages reusing Sections 3–5 from [hero-wok-d.html](hero-wok-d.html) so we can feel the complete narrative arc from Hero to Footer.  
**Safety rule:** Existing files (`hero-wok-d.html`, `hero-wok-c.html`, `wok.css`, `wok.js`) stay untouched. Each prototype lives in its own folder under `explore/`.

---

## 1. Strategic Overview: Why Two Prototypes

We are testing two deliberately distinct creative hypotheses against our current baseline ([hero-wok-d.html](hero-wok-d.html)):

| Track | Folder | Strategic Goal | Core Subject & Transformation |
|---|---|---|---|
| **Baseline (Current)** | `explore/hero-wok-d.html` | Reference benchmark | Cooked pieces drop into already-cooked wok → rain into piles → Rombong |
| **Prototype A · Wok Pool Party** | `explore/proto-pool/` | **Portfolio / Viral Brand Showcase** — stop-scrolling memorability, wit, shareability | Editorial ink-drawn raw gorengan characters sprint & cannonball into the wok "pool" → *SREENG!* → resurface as real golden-brown studio photos |
| **Prototype B · Tilting Wok · Golden Pour** | `explore/proto-pour/` | **Real Gorengan Brand / Craft Flagship** — visceral craving, clean-oil trust (*"minyak baru tiap sore"*), frictionless WhatsApp conversion | Scrolling tilts the wok → clean sunlit liquid-gold oil pours down across raw unfried pieces → sizzle wipe fries them pixel-for-pixel into crisp golden-brown piles |

### Global Upgrades Applied to Both Prototypes (Fixes from [AUDIT.md](AUDIT.md))
1. **Kill the tonal mismatch:** Remove the soccer stadium wave and *"GOOOAAAL!"* commentator audio from [wok.js](wok.js) and replace with subtle, authentic synthesized food audio (*oil splash / sreeng*, crisp *kriuk* crunch, kraft bag rustle).
2. **Always-visible prices:** Every gorengan pile carries a readable warung-style price card (`Rp2.000`, `Rp2.500`, etc.)—no hidden hover-only pricing.
3. **Hero freshness & live status:** Surface *"Buka · sampai 21.00 · baru diangkat"* right in the hero hierarchy instead of hiding it only in a corner pill.
4. **Tighter scroll pacing:** Trim the Rombong pin scroll tax (`240svh` → `~150–160svh`) so Section 2 → Section 3 feels punchy and cinematic without scroll fatigue.

---

## 2. Nano Banana 3 Asset Strategy (Google Flow MCP + `image-generator`)

Both prototypes exploit **Nano Banana 3** (released 8 Dec 2026; default 2K model at **0 credits** in Google Flow via `flow-mcp`, and also available through the Orchestrator's built-in `image-generator` subagent).

### Nano Banana 3 Capabilities We Will Leverage
1. **Native RGBA Transparency (Alpha PNGs):** Clean alpha-channel cutouts straight out of Flow (`Transparent background: output a PNG with a fully transparent background (alpha channel)...`) with zero matte halos on Latte (`#F4E8DA`) or paper (`#F7EFE6`).
2. **14 Native Aspect Ratios (0 credits at 2K):**
   - **`4:1` Panoramic** → Ideal for **4-frame horizontal animation sprite strips** (each frame resolves cleanly into ~1:1 square proportions for Prototype A's running/diving characters!).
   - **`1:4` Tall Banner** → Ideal for Prototype B's **vertical pouring golden-oil stream** crossing from the tilted wok into Section 2.
   - **`1:1` Square** → Ideal for 1:1 matched raw/unfried piece cutouts aligned to `explore/img/g/<kind>-1.webp`.
3. **Reference-Locked Object Editing (1:1 Silhouette Preservation):** Passing each cooked cutout in `explore/img/g/<kind>-1.webp` as `reference_images` lets Nano Banana 3 keep the exact silhouette, camera angle, and framing while changing **only the cooked state** (golden crust → raw pale wet batter).
4. **Exact HEX Color Control:** Enforcing [DESIGN.md](DESIGN.md) tokens directly in prompts—Kopi ink `#3B2A20`, Bata terracotta `#B4432A`, Mentega `#F3D98B`, Sunlit oil gold `#F4B942`.

### Tooling Boundaries & Production Rules
- **Google Flow MCP (`flow_generate` / `flow_agent_images`):** Primary 0-credit batch generator (now registered in both Claude Code and T3 Code). Outputs 2K RGBA PNGs (~8–9 MB each). *(Note: While Flow's interactive UI supports layer decomposition and SVG export, `flow-mcp`'s automated tools deliver 2K raster PNGs—so we pair Flow's RGBA rasters with crisp hand-coded SVG/WebGL for interactive UI accents like pool ladders, price cards, and steam shaders.)*
- **Built-in `image-generator` subagent (Nano Banana):** Fast fallback lane if any individual Flow still needs quick regeneration without waiting on Flow's paced queue.
- **Guardrails (from `flow-mcp` runtime lessons):**
  - Only **one** worker touches Flow (`flow_status` first) to keep the dedicated Chrome session clean and predictable.
  - Never attach a cluttered scene reference when generating transparent cutouts (prevents background bleed).
  - Post-process every 2K PNG down to lightweight `.webp` (`512–1024px` / `<250 KB`) before wiring into HTML so desktop animations stay locked at 60fps.

---

## 3. Prototype A Spec — `explore/proto-pool/` ("Wok Pool Party")

### Creative Direction
- **Tone:** Cheeky, editorial, sun-drenched, high-craft mixed media. Think *New Yorker / risograph editorial ink doodles* colliding with *crisp studio food photography*.
- **Critical Appetite Guardrail:** The drawn raw pieces are **NOT Pixar/kiddy cartoons** with oversized cute faces. They are charming, loose **kopi-ink (`#3B2A20`) sketch silhouettes** of raw gorengan with tiny expressive stick limbs and comic motion lines. The moment they hit the oil, the ink *burns off* and real, hyper-crisp, glistening golden food pops out. Humor stays 10/10; appetite stays 10/10.
- **Palette:** Built on [DESIGN.md](DESIGN.md) Latte v3 (`#F4E8DA` / `#F7EFE6` / `#3B2A20` / `#B4432A` / `#F3D98B`), adding a sunny **Poolside Sky-Mint / Striped Awning accent** (`#74B9BE` / terracotta stripes) strictly for tiny resort props (diving board, towel accents) so the pool-party cue reads in under 1 second.

### Section-by-Section Desktop Storyboard (`1440×900`)

| Act | Section | Subject Action & Visual Payoff | Copy & UX Elements |
|---|---|---|---|
| **Act 1** | **Hero · Poolside Wajan** | Centered/offset monumental wok built from existing [wok-empty.webp](img/wok-empty.webp) (back) + [wok-front.webp](img/wok-front.webp) (front rim mask so jumpers plunge *behind* the near rim into the oil!). An editorial ink-drawn pool ladder & springy diving board hook onto the wok's rims, accented with a real miniature striped poolside umbrella (`pool-umbrella.webp`). Shimmering WebGL heat/ripple surface on the oil. **Live loop:** Ink-sketched gorengan characters (4-frame animated `4:1` sprite strips) sprint up the board, bounce, curl into a cannonball, and dive into the wok → golden splash (`splash-gold.webp`) + comic ink stamp **`SREENG!`** + steam puff → **resurface as real photorealistic `.webp` golden gorengan** bobbing happily in the oil. | Headline: **"BARU NYEMPLUNG. MASIH PANAS."** · Live line: *"Buka sampai 21.00 · digoreng tiap ada yang pesan"* · CTA: *"Pilih yang baru naik ↓"* · Interactive perk: clicking the diving board launches an extra jumper on demand! |
| **Act 1 → 2** | **Carry-Over · Option 1A ("Vault Out & Shake Dry")** | **Pass 1 build (`~65svh` tight scroll bridge):** The **6 newly transformed golden swimmers** in the wok (1 of each kind) are NOT disposable—they carry over directly into Act 2 as the lead hero piece crowning each pile. **0–35%:** All 6 spring up over the wok rim in a staggered joyful arc, shedding golden droplets + kopi-ink jump trails. **35–75%:** As Act 2's sunny drying deck slides up underneath, the 6 pieces glide smoothly down on the fixed overlay layer (scaling to match pile size) and flop onto their 6 matching towel spots with a quick comic *shake-off* wiggle. **75–100%:** The rest of each pile hops/tumbles in right behind its leader while tilted price flags pop upright. *(**Pass 2 roadmap — Option 1B:** add `?exit=serok` toggle where an editorial kopi-ink giant **Lifeguard Serok** sweeps into the wok with `"WAKTUNYA NAIK!"`, scoops all 6 golden swimmers across the fold, and tips them onto the deck.)* | Seamless continuity from pool to deck—zero dead scroll and zero "buried & deleted" fake carry-over. |
| **Act 2** | **Menu · Berjemur Biar Tiris** | Warm sunlit paper deck (`#F7EFE6`) with subtle striped poolside towel lanes / brass drying-rack grid lines. The 6 golden gorengan piles settle onto the deck ("sunbathing & draining after the swim") crowned by the 6 carry-over swimmers. Each pile displays an **always-visible tilted warung/resort price flag** (`Bakwan · Rp2.000`, `Tahu Isi · Rp2.000`, etc.) and a 1-word texture badge (`Kriuk`, `Lemes`, `Kenyal`, `Lumer`, `Manis`, `Renyah`). Hover triggers tiny animated ink joy-lines; click arcs the piece into the kraft bag with a crisp **synthesized *kriuk!* crunch**. | Kicker: *"Habis berenang · lagi tiris"* · Heading: **"Pilih yang kamu mau."** · One-click bag preview + WhatsApp checkout drawer. |
| **Act 3** | **Rombong → Siapa · Di mana · Kapan** | Reuses your signature **Rombong** zoom-out & push-off from [wok.js](wok.js) (tightened to `~155svh`), tucking the drying deck inside the wooden cart's glass display and rolling it left to reveal the ruled newspaper info grid (lightly accented with kopi-ink underlines/stamps to keep the mixed-media voice cohesive). | *"Siapa kami? Goreng apa? Mangkal di mana?"* + live open state + Maps CTA. |
| **Act 4** | **Reviews · "Lazy River" Floating Postcards** | Replaces the static Mocha scattered cards with a warm sunlit **poolside lazy-river review band** (soft pool-mint/amber caustic shimmer backdrop + 2 slow opposite-drifting horizontal lanes that pause smoothly on hover and support drag-scrubbing). Each card is a tactile cream resort postcard featuring: **(a)** the **real cutout of the specific gorengan** they praised peeking over the corner (`../img/g/`), **(b)** crisp kopi-ink doodle arrows/annotations (*"kriuk sampai habis!"*) & vintage postmark SVG stamps (*"GORENGAN POST · BARU ANGKAT"*), **(c)** floating decorative breaks where real golden gorengan cutouts actually lounge inside **mini terracotta-and-cream striped pool float rings** (`float-ring.webp`) alongside tiny floating green chilies, and **(d)** a 1-click **`+1 Bakwan`** (item-matched) pill button that flies that item straight into the bag! | Heading: **"Kata tetangga · dari pinggir kolam"** · Direct social-proof → bag conversion on every card + social links bar below. |
| **Act 5** | **Footer** | Reuses Kopi dark footer (`#3B2A20`). | *"Lapar? Yang di kolam masih banyak."* + *"Pilih gorengan ↑"* + monumental `gorengan.` wordmark. |

### Asset Contract (`explore/proto-pool/img/`)
Generated via Flow MCP (**Nano Banana 3, 0 credits**) and downscaled to `.webp`:
1. `sprite-bakwan.webp` (`4:1`, ~1600×400) — 4-frame kopi-ink (`#3B2A20`) raw bakwan character sprite: run-1, run-2, mid-air leap, cannonball curl. Transparent RGBA.
2. `sprite-tahu-isi.webp` (`4:1`, ~1600×400) — 4-frame kopi-ink raw tahu isi character sprite (same style & height). Transparent RGBA.
3. `sprite-mendoan.webp` (`4:1`, ~1600×400) — 4-frame kopi-ink floppy tempe mendoan character sprite (running + belly-flop dive!). Transparent RGBA.
4. `sprite-pisang-goreng.webp` (`4:1`, ~1600×400) — 4-frame kopi-ink fanned banana character sprite. Transparent RGBA.
5. `sprite-cireng.webp` (`4:1`, ~1600×400) — 4-frame kopi-ink puffy oval cireng character sprite. Transparent RGBA.
6. `sprite-risoles.webp` (`4:1`, ~1600×400) — 4-frame kopi-ink rolled risoles character sprite. Transparent RGBA.
7. `splash-gold.webp` (`16:9`, ~800×450) — Translucent sunlit golden-amber oil splash crown + crisp droplet arcs. Transparent RGBA.
8. `float-ring.webp` (`1:1`, ~512×512) — **[Act 4 Lazy River prop]** Studio photograph of a miniature retro terracotta (`#B4432A`) and cream (`#FFF9F1`) striped inflatable pool float ring, three-quarter top-down view matching the food cutouts' lighting so real gorengan pieces can sit inside it on the lazy river. Transparent RGBA.
9. `pool-umbrella.webp` (`1:1`, ~512×512) — **[Act 1 & Act 4 accent prop]** Studio photograph of a tiny retro terracotta (`#B4432A`) and cream (`#FFF9F1`) striped cocktail/poolside umbrella, warm upper-left light, zero text. Transparent RGBA.
10. **Reused existing assets (`../img/`):** `wok-empty.webp`, `wok-front.webp`, `g/<kind>-1..3.webp`, `g/bg-*.webp`, `cart.webp`, `cart-glass.webp`, `cart-wheel.webp`, `chili-1..3.webp`, `newspaper.jpg`.

**Built in crisp SVG/CSS (never AI-rasterized, so Indonesian text & alignment stay razor-sharp):**
- Act 1 diving board (flexes on jump!), pool rim ladder, *"SREENG!"* comic burst stamp.
- Act 4 postcard paper frames, vintage postmark stamps (*"GORENGAN POST · BARU ANGKAT"*), kopi-ink arrow doodles, subtle sunlit caustic water-shimmer CSS/SVG backdrop, and `+1` action pills.
- *(Pass 2 Option 1B future asset: `serok-ink.webp` or animated kopi-ink SVG wire strainer for the `?exit=serok` Lifeguard Serok variant.)*

---

## 4. Prototype B Spec — `explore/proto-pour/` ("Tilting Wok · Clean Golden Pour")

### Creative Direction
- **Tone:** High-craft editorial food brand, tactile, kinetic, appetizing—pure **Latte v3** ([DESIGN.md](DESIGN.md)) with zero cartoon gimmicks.
- **Critical Appetite Guardrail (Avoiding the "Greasy / Berminyak" Trap):** Indonesian buyers actively reject dark, reused, oily frying oil. Therefore:
  1. The poured oil is art-directed as **Clean Liquid Gold**—bright, translucent, sunlit amber (`#F6C453 → #E59A28`) catching warm light with crisp white vapor—NEVER murky brown oil.
  2. A clean micro-caption appears along the pour stream: **"Minyak bersih · ganti tiap sore."**
  3. The oil **sweeps and transforms** the raw pieces into **dry, airy, crisp golden-brown photos**, then tapers off cleanly—never pooling or drowning the menu.

### Section-by-Section Desktop Storyboard (`1440×900`)

| Act | Section | Subject Action & Visual Payoff | Copy & UX Elements |
|---|---|---|---|
| **Act 1** | **Hero · Wajan Siap Tuang** | Asymmetric desktop editorial split: strong left typography column + monumental right wok ([wok-empty.webp](img/wok-empty.webp) filled with luminous hot oil + live WebGL steam). **Scroll-driven cause & effect:** Over a tight, responsive scroll bridge (`~90svh`), scrolling physically **tilts the wok** (`0° → -26°` around its pouring lip), glows the oil rim, and unleashes a **continuous vertical sunlit-amber oil stream** (`oil-pour-stream.webp` layered with a live WebGL shimmer/ripple & rising white vapor) pouring downward right across the section boundary into Section 2. | Live eyebrow pill: **`● Buka · sampai 21.00 · baru diangkat`** · Headline: **"KRIUKNYA KEDENGERAN SAMPAI SEBELAH."** · Subline: *"Digoreng sedikit-sedikit pakai minyak baru tiap sore."* · CTA: *"Pesan sekarang ↓"* + scroll prompt (*"Scroll untuk tuang minyak ↓"*). |
| **Act 2** | **Menu · Sreeng! Langsung Matang** | Full-screen warm newspaper-wash stage (`#F7EFE6`) showcasing all 6 gorengan piles. **The Signature Transformation:** Before the scroll-driven pour reaches the piles, the front hero pieces sit in their **1:1 matched raw unfried pale-batter state** (`raw-<kind>.webp`—exact same silhouette & angle as the cooked pieces!). As the golden oil stream sweeps downward on scroll, a **scroll-linked sizzle curtain (`clip-path` wipe + golden splash burst `oil-splash.webp` + white steam puff + subtle *sreeng!* sound)** literally fries each pile **from pale raw batter → glistening crispy golden-brown** in real time! Once fried, the oil stream retracts cleanly, leaving dry, appetizing piles. | Always-visible **warung cardboard price cards** pinned at the base of each pile (`Bakwan · Rp2.000`, `Tahu Isi · Rp2.000`, `Mendoan · Rp2.000`, `Pisang Goreng · Rp2.500`, `Cireng · Rp1.500`, `Risoles · Rp3.000`) + tap-to-bag flying arc + crisp *kriuk!* audio. **Upgraded Bag Drawer:** adds **"Uang Jajan" quick budget chips** (`Rp10.000` / `Rp15.000` / `Rp20.000` / `Bebas`) with a live fill bar + **"Ambil jam berapa?"** pickup selector (`Sekarang`, `+15 mnt`, `+30 mnt`, `Sore nanti`) baked directly into the generated WhatsApp message! |
| **Act 3** | **Rombong → Siapa · Di mana · Kapan** | Reuses your signature **Rombong** zoom-out & push-off (tightened to `~155svh`), framing the freshly fried piles inside [cart.webp](img/cart.webp) and rolling off left to reveal the clean newspaper-ruled stall info grid. | *"Siapa kami? Goreng apa? Mangkal di mana?"* + live open state + Maps link + 3 stats. |
| **Act 4** | **Reviews · "Struk Tetangga" (Warung Order Slips)** | Replaces the generic scattered Mocha star cards with authentic **hand-stamped warung paper order slips** pinned along a warm Mocha/wood rail (`#93675A` backdrop with subtle paper grain). Each slip displays: **(a)** a real neighbor's actual combo order with mini food cutouts (`../img/g/`) and exact subtotal (e.g., *Dimas · `3× Bakwan · 2× Mendoan · Cabe rawit banyak · Rp10.000`*), **(b)** a subtle terracotta rubber-stamp badge (*`BARU ANGKAT`*, *`LANGGANAN`*, *`MINYAK BERSIH`*), **(c)** their authentic 1-line quote below a dashed tear line, and **(d)** a 1-click **`Pesan samaan →`** button that drops that exact combo straight into the bag with flying-piece feedback! *(Uses existing `../img/g/` cutouts + crisp CSS/SVG perforated paper slips & stamps—zero extra Flow assets required.)* | Heading: **"Struk tetangga · yang baru aja mampir"** · Turns reviews into instant combo presets + social links below. |
| **Act 5** | **Footer** | Reuses Kopi dark footer (`#3B2A20`). | *"Lapar? Gunungannya masih ada."* + *"Pilih gorengan ↑"* + monumental `gorengan.` wordmark. |

### Asset Contract (`explore/proto-pour/img/`)
Generated via Flow MCP (Nano Banana 3, 0 credits) and downscaled to `.webp`:
1. `raw-bakwan.webp` (`1:1`, 512×512) — 1:1 reference-locked to `explore/img/g/bakwan-1.webp`: exact same shape, camera angle, framing—changed to raw unfried pale wet vegetable-fritter batter before frying. Transparent RGBA.
2. `raw-tahu-isi.webp` (`1:1`, 512×512) — 1:1 reference-locked to `explore/img/g/tahu-isi-1.webp`: raw unfried pale white tofu pocket coated in wet pale batter. Transparent RGBA.
3. `raw-mendoan.webp` (`1:1`, 512×512) — 1:1 reference-locked to `explore/img/g/mendoan-1.webp`: raw pale white tempeh slice dipped in pale uncooked flour batter with green spring onion flecks. Transparent RGBA.
4. `raw-pisang-goreng.webp` (`1:1`, 512×512) — 1:1 reference-locked to `explore/img/g/pisang-goreng-1.webp`: raw fanned banana coated in pale uncooked wet batter. Transparent RGBA.
5. `raw-cireng.webp` (`1:1`, 512×512) — 1:1 reference-locked to `explore/img/g/cireng-1.webp`: raw matte white flattened tapioca dough disc before puffing/frying. Transparent RGBA.
6. `raw-risoles.webp` (`1:1`, 512×512) — 1:1 reference-locked to `explore/img/g/risoles-1.webp`: raw pale breaded crepe roll before frying (pale raw panko/breadcrumbs). Transparent RGBA.
7. `oil-pour-stream.webp` (`1:4`, ~500×2000) — Continuous vertical pouring ribbon of crystal-clean translucent sunlit amber-gold cooking oil with glossy highlights and fine golden light refraction, isolated on fully transparent RGBA PNG.
8. `oil-splash.webp` (`16:9`, ~800×450) — Clean sunlit golden-amber oil splash & delicate sparkling sizzle droplets, transparent RGBA.
9. **Reused existing assets (`../img/`):** `wok-empty.webp`, `wok-oil.webp`, `g/<kind>-1..3.webp`, `g/bg-*.webp`, `cart.webp`, `cart-glass.webp`, `cart-wheel.webp`, `chili-1..3.webp`, `newspaper.jpg`.

---

## 5. Orchestration Plan & Worker Roster

As **Creative Director & Orchestrator**, I do not hand-code the prototypes—I direct, stage, and review specialized Claude Code workers (`claudeAgent`) in dependency order so zero work is wasted on blind guesswork.

```
STAGE 1: Asset Production (Single Flow Lane — prevents Chrome contention)
 └─ Worker 1 · Asset Producer (Claude Sonnet 5.5 · effort: medium)
    ├─ Verifies flow_status (0-credit Nano Banana 3 stills, 17 stills total)
    ├─ Batch A (9 stills): 6× 4:1 ink-sketch Pool Party sprites + 16:9 golden splash + 1:1 float-ring + 1:1 pool-umbrella → explore/proto-pool/img/*.webp
    ├─ Batch B (8 stills): 6× 1:1 reference-locked raw cutouts + 1:4 clean golden oil stream + 16:9 oil splash → explore/proto-pour/img/*.webp
    └─ Visual alpha/alignment QA + writes asset dimensions manifest

STAGE 2: Parallel Prototype Builds (Against Real Stage 1 Assets)
 ├─ Worker 2 · Proto A Lead (Claude Opus 5.5 · effort: high)
 │   └─ Builds explore/proto-pool/ (index.html, pool.css, pool.js)
 └─ Worker 3 · Proto B Lead (Claude Opus 5.5 · effort: high)
     └─ Builds explore/proto-pour/ (index.html, pour.css, pour.js)

STAGE 3: Creative Director Review (Orchestrator)
 └─ Inspects both prototypes (asset registration, scroll physics, transformation timing,
    appetite appeal, copy hierarchy, bag/WA flow, console cleanliness)

STAGE 4: Polish & Comparison Hub
 └─ Worker 4 · Polish & QA (Claude Sonnet 5.5 · effort: high)
    ├─ Applies CD critique refinements to both prototypes
    └─ Builds explore/compare.html (clean switcher bar: Current · Pool Party · Golden Pour)
```

### Why Stage 1 Runs Before Stage 2 (Instead of Blind Parallel)
Because both prototypes rely on **exact pixel geometry**—4-frame sprite slicing for Pool Party (`proto-pool`) and 1:1 raw-to-cooked alignment + `1:4` oil-stream anchoring for Golden Pour (`proto-pour`)—having the real `.webp` assets on disk first lets both Opus 5.5 builders inspect actual dimensions/framing and nail the choreography on Pass 1, avoiding costly alignment rewrites.

*(Note on Flow Chrome: During Stage 1, Worker 1 will drive Flow's dedicated Chrome window visibly to generate the 0-credit stills, taking roughly 3–6 minutes total. Keep the display awake during Stage 1.)*

---

## 6. Definition of Done (Desktop Pass 1 Acceptance Bar)

- **Zero broken existing pages:** [hero-wok-d.html](hero-wok-d.html), [wok.css](wok.css), and [wok.js](wok.js) remain completely unmodified.
- **Unmistakable transformation payoff & continuity in both:**
  - `proto-pool`: Raw ink characters sprint, dive *behind* the wok's front rim, splash (`SREENG!`), and bob back up as real crisp golden food; on scroll (**Option 1A**), all 6 golden swimmers vault out and flop onto their 6 towel piles as the crowning hero pieces; Act 4 **Lazy River** drifts postcards + float-ring food cutouts with working 1-click `+1` ordering.
  - `proto-pour`: Scrolling visibly tilts the wok, pours clean sunlit amber oil across the fold, and fries the 6 raw pale-batter pieces pixel-for-pixel into crisp golden-brown piles without looking greasy; Act 4 **Struk Tetangga** order slips add real neighbor combos straight into the bag via `Pesan samaan →`.
- **Commercial readiness (especially `proto-pour`):** Always-visible prices on all 6 piles, visible live open/fresh status in hero, tap-to-bag flight animation, upgraded WhatsApp order flow (with *Uang Jajan* budget chips & pickup time in `proto-pour`).
- **Cohesive sensory audio:** Zero soccer goal sound; subtle interaction-triggered *sreeng* and *kriuk* Web Audio.
- **Smooth 60fps desktop experience (`1440×900`):** Zero console errors, no missing images, clean Rombong Section 2 → 3 transition, working `explore/compare.html` switcher.

---

## 7. Locked Decisions & Roadmap

All Pass 1 checkpoints are **approved**:
1. **Proto A (`proto-pool`) sprites:** Editorial kopi-ink (`#3B2A20`) sketch characters (minimal expressive limbs, no cartoon faces) in `4:1` 4-frame strips.
2. **Proto A Act 1 → 2:** Build **Option 1A ("Vault Out & Shake Dry")** in Pass 1; **Option 1B ("Lifeguard *Serok* Scoop", `?exit=serok`)** queued as a clean Pass 2 variant.
3. **Proto A Act 4:** **Option 1 ("Lazy River" Floating Postcards)** — adds 2 new 0-credit Nano Banana 3 props (`float-ring.webp` + `pool-umbrella.webp`), reuses existing food cutouts & chilies, and renders all Indonesian text stamps/doodles in crisp SVG/CSS.
4. **Proto B (`proto-pour`) pour & commerce:** 1:1 raw pale-batter photo cutouts + clean sunlit liquid-gold oil stream (`"Minyak bersih · ganti tiap sore"`) + **"Uang Jajan" budget chips & pickup time** in the bag drawer.
5. **Proto B Act 4:** **Option 2 ("Struk Tetangga" Warung Order Slips)** with `Pesan samaan →` combo add-to-bag (reused food cutouts + crisp CSS/SVG paper slips; zero extra Flow stills needed).
6. **Hero copy:** Proto A = *"BARU NYEMPLUNG. MASIH PANAS."* · Proto B = *"KRIUKNYA KEDENGERAN SAMPAI SEBELAH."*
7. **Stage 1 Flow Chrome run:** Approved — 17 total 0-credit Nano Banana 3 stills across Batches A & B (`9` for `proto-pool`, `8` for `proto-pour`).
