# GORENGAN. — 4-Spread Moving Brochure Art Direction Spec

> **Design Thesis:** A brand website is a **printed brochure with movement**.
> Lock 85% of every spread into disciplined Swiss/editorial print craft (12-column grid, safe margins, hairline ink rules, tabular prices, paper-stock color blocking)—then let **one tactile graphic element break the grid** and **one choreographed motion act as the paper fold**.
>
> **Reference Trim:** `1440×900` desktop (`min-height: 100svh` per spread).
> **Palette System:** Poco a Poco street-food identity (`#F9E6E2`, `#491212`, `#F64926`, `#FFE56E`, `#3080C4`, `#2FB27C`).
> **Flow Credits Needed:** **0 credits** (100% built on verified existing cutouts + 72-frame *Serok* Lift sequence).

---

## 1. Master Booklet Grid & Print Registration System

### Grid & Trim Rules
| Token | Desktop Spec (`1440×900`) | Print Role |
|---|---|---|
| **Outer Safe Margin** | `40px` left/right, `24px` top/bottom | Consistent paper trim across all 4 spreads |
| **Content Frame** | `max-width: 1360px`, centered | Keeps typography aligned vertically page-to-page |
| **Column Grid** | `12 columns`, `24px` gutter | Enables `5:7`, `6:6`, `7:5`, and `4:4:4` editorial splits |
| **Baseline Rhythm** | `8px` grid (`8 / 16 / 24 / 32 / 48 / 64`) | Predictable vertical breathing room |
| **Ink Rules** | `1.5px solid` crisp hairlines (no muddy grey box shadows) | Print borders, folio dividers, and menu rows |
| **Perforations / Folds** | `1.5px dashed` + half-circle ticket notches | Tear-off receipts, combos, and final order ticket |
| **Rule-Breaker Quota** | **Max 1–2 per spread** | Scalloped price seal, circular `GORENGAN·` sticker, or food cutout bleeding over a rule |

### Color-Stock Pacing (Paper Alternation)
| Spread | Paper Stock | Primary Ink | Accent / Stamp | Ratio (60 / 30 / 10) |
|---|---|---|---|---|
| **`01 / 04` Cover** | `#F9E6E2` Blush Cream | `#491212` Espresso | `#F64926` / `#3080C4` | 60% Blush + Wok / 30% Type + Orbit / 10% Stamps |
| **`02 / 04` Menu Insert** | `#FFE56E` Butter Yellow | `#491212` Espresso | `#F64926` / `#FFF7F5` | 60% Typographic Table / 30% Specimen Plate / 10% Sticker |
| **`03 / 04` Craft Poster** | `#F64926` Fiesta Vermilion | `#FFE56E` Display / `#FFF7F5` & `#491212` Copy | `#3080C4` / `#2FB27C` | 60% Poster Type + Proof Plate / 30% 3 Craft Rules / 10% Chili |
| **`04 / 04` Back Cover** | `#491212` Deep Espresso | `#F9E6E2` Blush & `#FFE56E` Yellow | `#FFF7F5` Slips / `#2FB27C` WA | 60% 3 Neighbor Slips / 30% Stall Colophon / 10% Yellow Ticket |

> **Print Legibility Guardrail (Spread `03`):** `#FFE56E` on `#F64926` (~3.15:1) is reserved strictly for **giant display headlines (`>= 56px`, 800 weight)** and hairline accents. All readable paragraphs (`15–17px`) on Spread `03` sit either in crisp `#FFF7F5` (medium weight, generous leading) or inside `#F9E6E2`/`#FFF7F5` paper inset plates with `#491212` Espresso ink (~13.8:1 AAA).

### Typography Scale (Zero Extra Fonts — Exact `proto-orbit` Stack)
| Role | Family & Weight | Size / Line-Height / Tracking | Where Used |
|---|---|---|---|
| **Poster Display** | `Bricolage Grotesque` 800 | `clamp(64px, 7.4vw, 108px)` / `0.90` / `-0.04em` | Spread `03` hero statement |
| **Spread Title** | `Bricolage Grotesque` 800 | `clamp(42px, 5vw, 66px)` / `0.95` / `-0.03em` | Spread `01` item title, `02` `DAFTAR GORENGAN`, `04` heading |
| **Editorial Italic** | `Fraunces` Italic 500–700 | `18px–26px` / `1.25` / `-0.01em` | Kickers, flavor notes, accented words (`DADAKAN.`, `Wajan`) |
| **Menu / Rule Head** | `Bricolage Grotesque` 700–800 | `20px–24px` / `1.1` / `-0.02em` | Menu item names, `01/02/03` craft rules, receipt headers |
| **Body & Utility** | `DM Sans` 500–700 | `14px–16px` / `1.5` / `0` | Descriptions, stall address, checkout controls |
| **Folio / Micro-Meta** | `DM Sans` 700 Uppercase | `11px–12px` / `1.0` / `+0.12em` | Running headers (`SPREAD 02 / 04`), pill tags, timestamps |
| **Prices & Counters** | `DM Sans` 700 (`tabular-nums`) | `16px–20px` / `1.0` | Menu price column, receipt subtotals, live batch bar |

### Persistent Running Chrome (Booklet Registration)
- **Top Fixed Header (`height: 76px`, adapts ink tone per active spread):**
  - Left: Live freshness pill (`● Buka · sampai 21.00`) + Sound toggle.
  - Center: `gorengan.` wordmark (scrolls smoothly to Spread `01`).
  - Right: **Folio Page Index** (`01 · 02 · 03 · 04` clickable page tabs highlighting the active spread) + live Basket icon with count badge.
  - *(Note: Spread `02` replaces the old full-screen yellow `MENU` modal as a real page in the brochure, so clicking `02` or `MENU` smoothly turns straight to Spread `02`!)*
- **Bottom-Right Persistent Live Batch Bar (Espresso `#491212` on light spreads; Blush `#FFF7F5` with Espresso ink on Spread `04` so it always pops):**
  - Always reflects the unified live wok state across all 4 spreads (`4 di wajan · Rp8.000` + `Angkat & Pesan →`).
  - Clicking **`Angkat & Pesan →`** from *any* spread launches the full-viewport **72-frame *Serok* Lift perspective scrub + Espresso Checkout Drawer** (on Spread `01`, seamless live wok-to-frame-0 glide; on Spreads `02–04`, quick smooth fade directly into the *Serok* Lift canvas!).

---

## 2. Spread-by-Spread Visual Proof & Composition Map

### SPREAD `01 / 04` — FRONT COVER: THE HOT WOK
**Paper Stock:** `#F9E6E2` Blush Cream · **Job:** Instant iconicity + tactile play (pick & drop directly into oil).

```text
+------------------------------------------------------------------------------+
| [● Buka · 21.00] [🔊]          gorengan.          [01|02|03|04]  [🛍 0]      |  <- Running Folio
|------------------------------------------------------------------------------|
| EDISI SORE · BANDUNG                                      SPREAD 01 / 04     |  <- Print Trim Meta
|                                                                              |
|                            [ 01 / 06 · KRIUK ]                               |
|                               BAKWAN SAYUR                                   |  <- Cols 4–9
|                         Kol, wortel & pinggiran kriuk                        |     Editorial Title
|                       Klik gorengan untuk cemplungin ↓                       |
|                                                                              |
|        (blur)                  .---------.                  (blur)           |
|      [Risoles]   ‹           /  [BAKWAN]  \  *Rp2rb*         ›   [Tahu Isi]  |  <- Orbit + Starburst
|                              \  (crispy)  /   (seal)                         |     (Rule-Breaker #1)
|                                '---------'                                   |
|                         .=======================.                            |
|   +--------------+    /     ~~~~~~~~~~~~~~~~~     \    +------------------+  |
|   | Gerobak Asli |   |    (  90° TOP-DOWN WOK  )   |   | Wajan kosong ·   |  |  <- Cols 1–3 Stamp
|   | DIGORENG     |   |    (   golden oil +     )   |   | klik gorengan    |  |     Cols 9–12 Batch
|   | DADAKAN.     |   |    (  live bobbing pcs  )   |   +------------------+  |
|   +--------------+   |=============================|                         |
|   • • • • • •                 ↓ 02 · DAFTAR MENU                             |  <- Fold Cue
+------------------------------------------------------------------------------+
                      (Wok bleeds cleanly off bottom trim — Rule-Breaker #2)
```

- **Grid & Balance:** Centered symmetrical cover (`Cols 4–9` title & hero piece) anchored asymmetrically at the bottom corners (`Cols 1–3` Cerulean `#3080C4` stamp + dots; `Cols 9–12` Espresso live batch bar).
- **What Changes from Current `proto-orbit`:**
  1. Adds subtle top print-trim metadata (`EDISI SORE · BANDUNG` / `SPREAD 01 / 04`) right under the top bar for unmistakable booklet continuity.
  2. Replaces the `MENU` modal button in the top bar with the `01 · 02 · 03 · 04` folio page switcher (clicking `02` jumps directly to Spread `02`).
  3. Adds a quiet bottom-center fold cue (`↓ 02 · DAFTAR MENU`) so visitors immediately realize there are more pages below the cover.
- **Signature Motion (1 Move):** Orbiting gorengan carousel + gravity plunge into golden oil with live ripples, droplets, *sreeng!* SFX, and clickable bobbing pieces inside the wok.

---

### SPREAD `02 / 04` — THE MENU INSERT: DAFTAR GORENGAN
**Paper Stock:** `#FFE56E` Butter Yellow · **Job:** Scannable takeaway menu sheet where every tap drops pieces into your live wok batch.

```text
+------------------------------------------------------------------------------+
| SPREAD 02 / 04 — DAFTAR MENU HARIAN        DIGORENG DADAKAN · RAWIT GRATIS  |  <- 1.5px Espresso Rule
|==============================================================================|
|  COLS 1–5 (Specimen Plate)          |  COLS 6–12 (Typographic Price Table)   |
|                                     |                                        |
|  Enam pilihan panas                 |  01  BAKWAN SAYUR [KRIUK]              |
|  DAFTAR                             |      Kol, wortel & pinggiran ··· Rp2rb |  [+ Cemplung]
|  GORENGAN                           |  ------------------------------------- |
|                                     |  02  TAHU ISI [PENUH SAYUR]            |
|  +----------------------------+(O)  |      Tahu pong toge wortel ····· Rp2rb |  [+ Cemplung]
|  | +   SPECIMEN PLATE       + |     |  ------------------------------------- |
|  |                            |     |  03  TEMPE MENDOAN [LEMBUT]            |
|  |       [ LARGE REAL         |     |      Tipis harum daun bawang ··· Rp2rb |  [+ Cemplung]
|  |         CUTOUT OF          |     |  ------------------------------------- |
|  |       HOVERED ITEM ]       |     |  04  PISANG GORENG [MANIS]             |
|  |                *Rp2.000*   |     |      Kipas manis renyah ······ Rp2,5rb |  [+ Cemplung]
|  |                            |     |  ------------------------------------- |
|  | KERENYAHAN  ●●●●●          |     |  05  CIRENG [KENYAL]                   |
|  | PAS SAMA    Rawit + Teh    |     |      Garing luar kenyal dalam · Rp1,5rb|  [+ Cemplung]
|  | +                        + |     |  ------------------------------------- |
|  +----------------------------+     |  06  RISOLES RAGOUT [LUMER]            |
|                                     |      Kulit panir isi lumer ····· Rp3rb |  [+ Cemplung]
|  +----------------------------+     |                                        |
|  | [BLUE] Boleh campur bebas  |     |  +-- PAKET NGEMIL --+  +-- RAME2 ----+ |
|  | mulai 1 biji · panas terus |     |  | 5 biji · Rp10rb  |  | 10 · Rp20rb | |  <- Perforated
|  +----------------------------+     |  | [+ Masuk wajan]  |  | [+ Masuk]   | |     Coupons
+------------------------------------------------------------------------------+
  (O) Circular GORENGAN· vermilion sticker straddling specimen frame (Rule-Breaker)
```

- **Grid & Balance:** Classic `5 : 7` asymmetric magazine/menu spread separated by a `24px` gutter and crisp `1.5px #491212` ink rules.
  - **Left (`Cols 1–5`):** Big stacked display title (`DAFTAR / GORENGAN`) + framed Blush `#FFF7F5` **Specimen Plate** with `+` print crop marks in the 4 corners, displaying the currently hovered item at `~240px` scale with its scalloped price seal and a 2-line tasting note (`KERENYAHAN` dot bar + `PAS SAMA` pairing).
  - **Right (`Cols 6–12`):** Pure risograph takeaway table—6 crisp rows with tabular indices (`01`–`06`), item title + texture badge, 1-line description, dotted leader, tabular `Rp` price, and `[ + Cemplung ]` button (turns into `×2 · +` in Vermilion once added!). Underneath: 2 dashed-border quick-combo coupons (`Paket Ngemil Rp10.000` / `Paket Rame-Rame Rp20.000`).
- **Rule-Breaker:** Tilted circular `GORENGAN·` vermilion sticker straddling the top-right edge of the Specimen Plate, and the hovered food cutout slightly overflows the plate's top margin by `~12px`.
- **Signature Motion (1 Move):** **Specimen Swap + Live Wok Sync** — hovering any menu row spring-swaps the food cutout inside the Specimen Plate; clicking `+ Cemplung` plays the crisp *kriuk!* crunch and drops the piece into the *same shared wok state* (scroll back up to Spread `01` and your pieces are bobbing right there in the oil!).
- **Exact Copy & Tasting Notes:**
  - `01` **Bakwan Sayur** · `Rp2.000` · `KRIUK` · `●●●●●` · *"Pas sama: Rawit hijau & teh tawar panas"*
  - `02` **Tahu Isi** · `Rp2.000` · `PENUH SAYUR` · `●●●●○` · *"Pas sama: Rawit langsung gigit dari ujung"*
  - `03` **Tempe Mendoan** · `Rp2.000` · `LEMBUT` · `●●○○○` · *"Pas sama: Kecap rawit atau langsung panas"*
  - `04` **Pisang Goreng** · `Rp2.500` · `MANIS RENYAH` · `●●●●○` · *"Pas sama: Kopi hitam sore hujan"*
  - `05` **Cireng** · `Rp1.500` · `KENYAL` · `●●●○○` · *"Pas sama: Dicocol sambal rujak / rawit"*
  - `06` **Risoles Ragout** · `Rp3.000` · `LUMER` · `●●●●○` · *"Pas sama: Dimakan paling duluan selagi hangat"*

---

### SPREAD `03 / 04` — THE CRAFT POSTER: KENAPA RENYAHNYA BEDA
**Paper Stock:** `#F64926` Fiesta Vermilion · **Job:** High-impact brand conviction poster—prove oil cleanliness & made-to-order craft in 3 seconds.

```text
+------------------------------------------------------------------------------+
| SPREAD 03 / 04 — MANIFESTO GEROBAK          MINYAK BERSIH · GANTI TIAP SORE  |  <- 1.5px Yellow Rule
|==============================================================================|
|                                                                              |
|  MINYAK BERSIH.                                                              |  <- Cols 1–12
|  GORENG DADAKAN.                         [ 180°C · 02:45 · PAS ] (Blue)      |     Giant Poster Type
|                                                                              |
|------------------------------------------------------------------------------|
|  COLS 1–6 (Raw → Golden Print Proof) |  COLS 7–12 (3 Numbered Craft Rules)   |
|                                      |                                       |
|  +------------------------------+    |  01 / MINYAK BARU TIAP SORE           |
|  | MENTAH  |  MATANG PANAS      |    |       Bukan minyak hitam kemarin.     |
|  |         |                    |    |       Turun warna, langsung ganti.    |
|  |  [RAW]  ║  [GOLDEN CRISPY]   |    |  ------------------------------------ |
|  |         ║  (scroll/drag)     |🌶  |  02 / GORENG SEDIKIT-SEDIKIT          |
|  |         |                    |    |       Nggak numpuk dingin di kaca.    |
|  | [0% JELANTAH]   ◀═ drag ═▶   |    |       Kloter kecil jalan terus.       |
|  +------------------------------+    |  ------------------------------------ |
|   (Bakwan) (Tahu) (Mendoan) (Pisang) |  03 / CABE RAWIT HIJAU GRATIS         |
|   (Cireng) (Risoles)                 |       Diselipkan segar tiap kantong,  |
|                                      |       tanpa perlu minta dua kali.     |
+------------------------------------------------------------------------------+
  🌶 Real green chili cutouts (chili-1/2.webp) overlapping plate edge (Rule-Breaker)
```

- **Grid & Balance:** Classic two-zone Swiss poster—giant edge-to-edge display typography on top (`MINYAK BERSIH. / GORENG DADAKAN.`), clean `6 : 6` split underneath separated by a `1.5px` yellow hairline rule.
  - **Left (`Cols 1–6`) — The Print-Proof Fry Plate:** A crisp Blush `#F9E6E2` editorial plate framing our pixel-aligned **Raw Batter ↔ Golden Fried** cutout pair (`raw-*.webp` locked directly over `g/*-1.webp`), split by a razor-sharp vertical hairline divider with a draggable brass/espresso handle (`◀═▶`). Below the plate: 6 compact pill tabs (`Bakwan` · `Tahu` · `Mendoan` · `Pisang` · `Cireng` · `Risoles`) to inspect any piece!
  - **Right (`Cols 7–12`) — 3 Numbered Craft Statements:** Clean open editorial typography separated by crisp `1.5px` yellow hairlines (zero card boxes!). Tabular `01` / `02` / `03` indices in `#FFE56E`, titles in `#FFF7F5` bold (`20px`), body copy in crisp `#FFF7F5` (`16px`, `line-height: 1.55`) or a subtle translucent dark-ink contrast veil if needed—high readability without losing poster punch.
- **Rule-Breaker:** Two real fresh green bird's-eye chili cutouts (`../img/chili-1.webp`, `../img/chili-2.webp`) + a tilted Cerulean `#3080C4` stamp (`0% MINYAK JELANTAH`) breaking right across the corner edge of the Blush Proof Plate onto the Vermilion background.
- **Signature Motion (1 Move):** **The Razor Fry Wipe** — as you scroll Spread `03` into view, the vertical proof line automatically sweeps once from `18%` → `78%` (turning raw batter into crispy gold before your eyes), and stays smoothly draggable on pointer/keyboard afterward.

---

### SPREAD `04 / 04` — BACK COVER: STRUK TETANGGA, LOKASI & PESAN
**Paper Stock:** `#491212` Deep Espresso-Burgundy · **Job:** Social proof with zero corporate cringe + stall info + decisive final action.

```text
+------------------------------------------------------------------------------+
| SPREAD 04 / 04 — SAMPUL BELAKANG            GEROBAK KREM · TENDA MERAH-BATA  |  <- 1.5px Blush Rule
|==============================================================================|
|  KATA TETANGGA                              Contoh kloter favorit sekitar    |
|  YANG BIASA MAMPIR SORE.                    Jl. Kenanga — klik untuk tiru.   |
|                                                                              |
|  +------------------+   +------------------+   +------------------+          |
|  | vvvvvvvvvvvvvvvv |   | vvvvvvvvvvvvvvvv |   | vvvvvvvvvvvvvvvv |          |
|  | NO. 041 · 17:15  |   | NO. 058 · 18:05  |   | NO. 072 · 19:20  |          |  <- 3×4-Col
|  | BU SARI          |   | MAS DIMAS        |   | MBAK RINA        |          |     Perforated
|  | Jl. Kenanga      |   | Kost Melati      |   | Kantor Pos       |          |     Paper Slips
|  | "Bakwannya masih |   | "Mendoannya anget|   | "Risolesnya lumer|          |     (Rule-Breaker:
|  |  kriuk sampai    |   |  banget, rawitnya|   |  nggak berminyak |          |      slight -1°/+1°
|  |  rumah!"         |   |  nggak pelit."   |   |  sama sekali."   |          |      paper tilt)
|  | ---------------- |   | ---------------- |   | ---------------- |          |
|  | 2x Bakwan   4rb  |   | 3x Mendoan   6rb |   | 2x Risoles   6rb |          |
|  | 1x Tahu Isi 2rb  |   | 2x Cireng    3rb |   | 2x Pisang    5rb |          |
|  | 2x Cireng   3rb  |   | 1x Bakwan    2rb |   | 1x Tahu Isi  2rb |          |
|  | TOTAL       9rb  |   | TOTAL       11rb |   | TOTAL       13rb |          |
|  | [Pesan Samaan →] |   | [Pesan Samaan →] |   | [Pesan Samaan →] |          |
|  | ^^^^^^^^^^^^^^^^ |   | ^^^^^^^^^^^^^^^^ |   | ^^^^^^^^^^^^^^^^ |          |
|  +------------------+   +------------------+   +------------------+          |
|                                                                              |
| - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -  |  <- Perforated Fold
|                                                                              |
|  COLS 1–4 (Lokasi)      COLS 5–8 (Jam Goreng)   COLS 9–12 (Yellow Ticket)    |
|  MANGKAL DI MANA        JAM BUKA                +--------------------------+ |
|  Jl. Kenanga Raya 12    Sen–Jum ···· 15–21      ) LAPAR SORE INI?          ( |  <- Notched Butter
|  Depan minimarket ·     Sab–Min ···· 14–22      | [4 biji di wajanmu]      | |     Yellow Ticket
|  tenda merah-bata       ● Buka sekarang         | [  Angkat & Pesan →    ] | |
|  [Google Maps ↗]                                ) [  Chat WhatsApp ↗     ] ( |
|                                                 +--------------------------+ |
|------------------------------------------------------------------------------|
|  gorengan.                 EDISI SORE · DICETAK DIGITAL      [↑ Kembali 01]  |  <- Colophon
+------------------------------------------------------------------------------+
```

- **Grid & Balance:** Grounded 2-tier print back cover:
  - **Upper Band (`3 × 4 cols`, `24px` gutter):** Three tactile `#FFF7F5` paper receipt slips (*Struk Tetangga*—cleanly labelled as *contoh pesanan favorit*, honest and warm) with serrated top/bottom edges, authentic itemized combos, tabular subtotals, tiny rubber stamp (`PANAS · BARU TIRIS`), and a Vermilion `[ Pesan Samaan → ]` strip that loads that exact order straight into the shared wok batch.
  - **Lower Band (`4 : 4 : 4` colophon split under a `1.5px dashed` fold line):** Stall address + Google Maps (`Cols 1–4`), tabular opening hours + live status (`Cols 5–8`), and a notched **Butter Yellow `#FFE56E` Tear-Off Order Ticket** (`Cols 9–12`) whose primary CTA (`Angkat & Pesan →`) triggers the **72-frame *Serok* Lift + Checkout Drawer**—bringing the entire brochure back to the hot wok!
- **Rule-Breaker:** The 3 paper slips sit with subtle editorial hand-placed rotation (`-1.2°`, `+0.7°`, `-0.8°`) and serrated edges; the Butter Yellow Ticket features classic half-circle ticket punches on both sides.
- **Signature Motion (1 Move):** **Slip Pick-Up & Ink Stamp** — hovering a receipt gently lifts and straightens it to `0°`; clicking `Pesan Samaan →` stamps a rotated emerald `MASUK WAJAN ✓` ink seal onto the receipt, plays the paper rustle + *kriuk!*, and updates the live batch immediately.

---

## 3. Unified Asset Reuse Checklist (0 Credits Required)

| Spread | Assets Used | Already on Disk? |
|---|---|---|
| `01` Cover | `proto-orbit/img/wok-topdown.webp`, `img/g/*-{1,2,3}.webp` | Yes |
| `02` Menu Insert | `img/g/*-{1,2,3}.webp` (specimen swap + thumbnails) | Yes |
| `03` Craft Poster | `proto-pour/img/raw-*.webp` (copy into new folder for self-containment), `img/g/*-1.webp`, `img/chili-{1,2}.webp` | Yes |
| `04` Back Cover | CSS/SVG serrated paper slips + ink stamps + notched ticket | Yes |
| Global Checkout Flap | `proto-orbit/serok-seq/frames/f001.webp`..`f072.webp` | Yes |

---

## 4. Two Decisions Needed Before Building

1. **Scroll vs. Orbit Behavior on Spread `01`:**
   - **Option A (Recommended — Natural Brochure Scroll):** Vertical mouse wheel scrolls smoothly down the 4 spreads (`01 → 02 → 03 → 04`). On Spread `01`, you spin the gorengan orbit via **horizontal drag, horizontal trackpad swipe, `‹ ›` buttons, clicking flanking pieces, `← / →` keys, or the `01–06` dots**. Zero scroll-hijacking.
   - **Option B (Page-Flip Booklet):** Mouse wheel stays dedicated to orbiting on Spread `01`; turning between spreads happens via the `01 · 02 · 03 · 04` folio tabs or `↓` page-turn buttons.
2. **Workspace Target:**
   - **Option A (Recommended — New Tab `[5]`):** Build in `explore/proto-brochure/` and add Tab `[5] Proto D · Brochure` to `explore/compare.html`, keeping the pure single-screen `proto-orbit` intact on Tab `[4]` for A/B comparison.
   - **Option B (In-Place Upgrade):** Expand `explore/proto-orbit/` directly on Tab `[4]`.
