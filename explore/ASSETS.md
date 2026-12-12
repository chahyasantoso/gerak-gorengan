# Gorengan: asset list

Every image the site uses or still draws in code, with a prompt for each.

## Rules for every image

- **One look across the whole set.** Real food photography, warm light, a key light from the upper left, a light and soft latte mood (DESIGN.md v3: latte `#F4E8DA`, susu `#FFF9F1`, mocha `#93675A`, kopi `#3B2A20`, terracotta `#B4432A`, butter `#F3D98B`). Nothing drawn: every image is a photo.
- **Cutouts** (anything that floats on the page): PNG with a real transparent background, no shadow baked in (the site adds its own), the subject filling about 80% of the frame, centred.
- **No text, logos or real brand names** in any image. Newspaper text must be made up.
- Export at 2× the size the site shows it. Sizes below are the file size to deliver.
- Keep the file names below: the code already looks for them in `explore/img/`.

## Making them with Nano Banana 3 in Flow

Stills cost 0 credits in Flow and come out at 2048 px. Tested on 12 Dec 2026 with one bakwan:

- **Transparency works in Flow.** Add this sentence to every cutout prompt and the PNG comes back with a real alpha channel, clean edges and no halo on dark or cream:
  > Transparent background: output a PNG with a fully transparent background (alpha channel), cut out cleanly with no plate, no shadow, no props.
- **Files are large** (about 9 MB at 2048×2048). Every cutout has to be scaled down and compressed before it goes on the site: about 1024 px and under 400 KB for the pieces.
- **Keep a set matching.** Make one approved "hero" image per group, then pass it as a reference image (Flow takes up to 3) for the others: "same camera angle, light and scale as the reference".
- **Exact colours.** Name the hex codes in the prompt where colour matters (cart canopy, signboard): chili red `#d7261e`, cream `#f4e9d2`, ink `#17110c`, mustard `#f2c230`.
- **Layers.** Nano Banana 3 can split an image into layers (background, objects, text). Use this for the cart: frame, canopy, body and wheels as separate pieces.
- **Wide shapes.** Besides 16:9, 4:3 and 1:1, Flow offers 21:9, 3:2, 4:1, 8:1 and their tall versions. Use 3:1-ish shapes (4:1) for the chilies so less space is wasted.
- Raw outputs land in `C:\Users\chahy\flow-mcp-out\gorengan-assets\`.

## 1. Gorengan pieces (high priority)

**Used in:** the piles in the hero (each pile is the same piece repeated many times), the bag panel, the backgrounds of sections 2 and 3.

The six files exist already. The upgrade is **3 variants of each** (e.g. `bakwan-1.png`, `bakwan-2.png`, `bakwan-3.png`), so the piles stop looking like copies of one piece. All variants of all kinds must have the same angle, light and scale.

**File:** PNG, transparent, 1024×1024.

**Base prompt:** fill in the `[piece]` part from the table below.

> Studio food photograph of a single [piece], Indonesian street-food gorengan, freshly deep-fried, crisp golden-brown surface with visible texture and a light sheen of oil, three-quarter view from slightly above, warm key light from the upper left, soft fill. Transparent background: output a PNG with a fully transparent background (alpha channel), cut out cleanly with no plate, no shadow, no props. Centred, filling 80% of the frame, sharp focus, photorealistic.

| File | `[piece]` |
|---|---|
| `bakwan` | round flat vegetable fritter (bakwan sayur) with shredded cabbage, carrot strips and spring onion poking out of the craggy golden batter |
| `tahu-isi` | stuffed fried tofu (tahu isi), a puffy golden tofu pocket cut open slightly to show a filling of bean sprouts and carrot, coated in thin batter |
| `mendoan` | tempe mendoan, a wide thin slice of tempeh in soft, pale-golden, slightly wrinkled batter with flecks of chopped spring onion, floppy edges |
| `pisang-goreng` | pisang goreng, a banana split lengthwise and fanned, fried in crisp craggy golden batter, a bit of caramelised banana showing |
| `cireng` | cireng, a flattened oval tapioca fritter, pale cream-gold with blistered, puffy, slightly chewy-looking surface |
| `risoles` | risoles, a rectangular rolled crepe pastry coated in golden breadcrumbs, one end cut to show a creamy ragout filling with carrot and chicken |

**For variants**, add one of these to the prompt: "slightly different shape, rotated 20 degrees" / "a smaller, irregular piece" / "a larger piece, a little darker from the fryer".

## 2. The cart (gerobak) (done 12 Dec 2026)

**Used in:** version B. Section 1 shrinks into its window, then the cart is pushed off to the left.

**Done:** `img/cart.webp` (glass hole cleared), `img/cart-glass.webp` (the glass haze, faded in by the page) and
`img/cart-wheel.webp`, from Flow images `gorengan-cart-scene-04-v1` (the cart, made with the first cart as reference:
taller glass, no wheels) and `gorengan-cart-scene-02` (the wheel). The artboard was changed to fit the photo:
600×916, window 480×360.6 at (60, 214.83), wheels r 76 at x 128 and 472, ground 912 (see DESIGN.md §6). The notes
below are the original brief, kept for reference.

The cart was drawn in CSS. To swap in an image, it must fit the fixed artboard exactly, or the hero won't line up with the window.

- **Artboard:** 600×720, delivered at **1200×1440** (2×), PNG, transparent.
- **Window (glass):** x 60–540, y 150–510 at 1×. That area must be **fully transparent**: the live hero shows through it. A thin wooden frame around it, about 14 px, may overlap the edge by a few px.
- **Ground line:** y 712. The bottoms of the wheels sit on it.
- **Handle:** sticks out to the right, past the artboard, to about x 720. Either deliver a wider canvas, 760×720, keeping the window coordinates the same, or leave the handle out and keep the CSS one.
- **Wheels:** deliver them as a separate file, `cart-wheel.png`, 260×260, front view, perfectly round, centred, so the code can spin them while rolling. Their centres are at (150, 651) and (450, 651), 130 px across. Leave the wheels out of the cart image.

**Files:** `cart.png`, `cart-wheel.png`.

**It must look real** (DESIGN.md v2): a photograph of an actual gerobak, matching the food set's light and finish. No illustration, no painted style.

**Prompt (cart):**
> Photograph of a real Indonesian gorengan street-food cart (gerobak), shot straight-on from the front with a long lens so there is almost no perspective, worn wooden body of painted and varnished planks with real scuffs and oil marks, a large rectangular glass display case in the upper half with a thin aluminium-and-wood frame (the glass area completely empty and transparent), a striped canvas canopy in red `#C4261A` and cream `#F3EBDB` on two thin wooden poles, a blank cream signboard on the canopy, a wooden push handle extending to the right, no wheels, no people, no text, warm evening light from the upper left like a bare bulb under the canopy, photorealistic, sharp. Transparent background: output a PNG with a fully transparent background (alpha channel), cut out cleanly with no plate, no shadow, no props.

**Prompt (wheel):**
> Photograph of a single real wooden cart wheel from an Indonesian gerobak, eight spokes, dark iron rim with a little rust, worn wood, shot perfectly straight-on so it is a perfect circle, centred, warm light from the upper left, photorealistic. Transparent background: output a PNG with a fully transparent background (alpha channel), cut out cleanly with no plate, no shadow, no props.

Use the approved cart as the reference image for the wheel so the wood and light match.

*Tip:* image generators rarely hit exact coordinates. Generate the cart, then place and trim it in Figma/Photoshop on a 1200×1440 frame with a guide box at 120,300 → 1080,1020 for the window.

## 3. Green chilies (done 12 Dec 2026)

**Used in:** the hero (floating, and scattering when the hero shrinks) and the ticker. **Done:** `img/chili-1.webp`,
`chili-2.webp`, `chili-3.webp` (480 px wide, about 5:1), from Flow images `gorengan-cart-scene-03-v1..v3`.

**Files:** `cabe-1.png`, `cabe-2.png`, `cabe-3.png`. PNG, transparent, 1024×340, lying horizontally with the stem on the left.

**Prompt:**
> Single fresh green bird's-eye chili (cabe rawit hijau), glossy, slightly curved, lying horizontally with the stem on the left, studio photograph, warm key light from the upper left, isolated on a transparent background, no shadow, sharp, photorealistic

For variants, add: "slightly more curved" / "shorter and plumper" / "with a hint of red at the tip".

## 4. Newspaper texture (medium priority)

**Used in:** the section 2 background (darkened), and earlier versions of section 3. `newspaper.jpg` exists. Regenerate it if the current one shows a real masthead or readable real text.

**File:** `newspaper.jpg`, 2560×1600, JPG, quality around 80.

**Prompt:**
> Flat top-down scan of an old Indonesian newspaper spread, yellowed newsprint, dense columns of small illegible text, a few headline blocks and a grainy halftone photo, soft creases and folds, a couple of translucent oil stains, even lighting, no masthead, no real names or logos, fills the frame edge to edge

## 5. Section 3 background photo (medium priority)

**Used in:** behind the review cards, like your reference. It's currently made from blurred cutouts. The site darkens and blurs it, so a soft, out-of-focus photo is fine.

**File:** `ulasan-bg.jpg`, 2560×1440, JPG.

**Prompt:**
> Moody close-up photograph of a pile of assorted Indonesian gorengan (bakwan, tahu isi, tempe mendoan, pisang goreng) on brown oil-stained paper at a night street-food stall, shallow depth of field with most of the frame softly out of focus, warm tungsten light from the left, deep brown shadows, a few green chilies, steam, no people, no text, wide 16:9 composition with a calm, darker centre for overlaid text

## 6. Wok

**Wok with oil for the wok pages (done 12 Dec 2026).** The hero of `hero-wok-c.html` to `hero-wok-f.html` (shared `wok.css` and `wok.js`). It is version A's `wok.png` with the smoke removed: gorengan frying in hot oil, the photo's own flames under it, no drawn fire. One image (no front cut); the dropped pieces land in the middle and back of the oil, away from the front lip. The page fades out its bottom 15% (the flames run to the image's edge).
- `img/wok-oil.webp` (2000×972, 298 KB). The oil ellipse, as a fraction of the box: centre (.51, .505), radii .355 × .295, measured on a grid. The pieces in the photo are about 15–20% of the wok's width.
- Source: Flow `gorengan-wok` scene-05-v2 (2720×1530), made with `wok.png` as the reference; trimmed to the wok (crop 80, 288, 2556×1242) and resized. scene-05-v1 is the other variant (nearly the same, slightly different pieces); not used.
  > The exact same photograph as the reference image, unchanged: the same black iron wok with its two handles, the same camera angle, size and position in the frame, the same hot oil, the same gorengan frying in it (bakwan sayur, tahu isi, tempe mendoan) in the same places, the same gas flames underneath, the same warm light. Change only one thing: remove all the smoke and steam above the wok. Photorealistic, sharp. Transparent background.

The woks below are no longer used (12 Dec 2026): the empty wok and the piled wok, with their front cuts.

**Empty wok for `hero-wok.html` (done 12 Dec 2026; not used since 12 Dec 2026).**
- `img/wok-empty.webp` (2000×972, 229 KB) is the whole wok with clear oil and no food.
- `img/wok-front.webp` (2000×498, 77 KB) is only what sits in front of the oil: the near rim, the side walls below the oil's middle line, and the flames. It is drawn over the gorengan so they sit inside the wok; it starts 48.7% down the wok box.
- The oil ellipse, as a fraction of the box, is centre (.5063, .4895), radii .3563 × .3096. It was fitted by eye.
- Source: Flow `gorengan-wok` scene-01-v1, made from `wok.png` as the reference. The cut is done by scratchpad `imgtool/wok.js`.

**Piled wok for `hero-wok.html` (done 12 Dec 2026; not used since 12 Dec 2026).** Was full to the rim with the six gorengan, no oil showing, flames under it.
- `img/wok-empty-full.webp` (2000×972, 265 KB) and `img/wok-front-full.webp` (2000×499, 82 KB, starts 48.7% down). Same framing as the empty wok (same bounding box in the source), so the same ellipse fit is used for the pile.
- `img/wok-empty-full2.webp` / `wok-front-full2.webp`: the second variant (more pieces, a little oil between them). Not used.
- Source: Flow `gorengan-wok` scene-03-v1 (and -v2), made with scene-01-v1 and a sheet of the six `img/g/*-1.webp` as references. Cut by scratchpad `imgtool/wok.js <src> -full`.
  > The exact same black iron wok as the first reference image: same camera angle, size, position, handles, gas flames and light. Change one thing: the wok is filled right up to its rim with freshly fried Indonesian gorengan like the pieces in the second reference image (bakwan sayur, tahu isi, tempe mendoan, pisang goreng, cireng and risoles), about 20 pieces packed close, so no oil can be seen anywhere. The top of the pile is level with the rim. Crisp, dry and golden: no oil, no greasy shine, no dripping. No smoke, steam, people or text. Transparent background.
- `img/wok-empty-nofire.webp` / `wok-front-nofire.webp` (Flow scene-02-v1, the empty wok with no flames) are no longer used.

**Torn newspaper strip (done 12 Dec 2026; not used since 12 Dec 2026: the hero went back to the blurred edge).** Was the edge between sections 1 and 2 in the "sobek" versions.
- `img/torn-strip.webp` (2400×300, 8:1, 142 KB, transparent above the tear). The tear runs between 18% and 54% of its height. The print is pulled halfway toward kertas (#F7EFE6) so it reads as faint newsprint.
- Source: Flow `gorengan-wok` "Torn newspaper strip on transparent" (5632×704), made with `img/newspaper.jpg` as the reference. Processed by scratchpad `imgtool/strip.js`.
  > A long horizontal strip of newspaper whose top edge has been torn by hand, seen flat and straight-on, filling the whole width. Ragged tear with soft paper fibres and a thin lighter rim. Old warm off-white newsprint (close to #F7EFE6) with faint, low-contrast grey columns of small text. Bottom cut straight by the image edge. Even light, no shadow. Transparent above the tear.

**Version A's wok (`wok.png`).** Used in the "Tentang kami" section of version A (hidden in B), and the source of `wok-oil.webp` above. It is 2.3 MB. If kept, regenerate it smaller.

**File:** `wok.png`, PNG, transparent, 1600×1200, keep it under 600 KB.

**Prompt:**
> Large black iron wok (wajan) full of bubbling hot oil with several gorengan frying, seen from a three-quarter angle above, glowing orange flame underneath, a few wisps of steam, isolated on a transparent background, warm street-stall light, photorealistic

## 7. Share image and icon (high priority before launch)

Orders come through WhatsApp, so the preview card that appears when the link is shared matters.

- **`og-image.jpg`**, 1200×630: the card WhatsApp/Instagram show for the link. Text is added in Figma afterwards: the name and "Pesan lewat WhatsApp".
  > Appetising overhead photograph of assorted Indonesian gorengan piled on oil-stained brown paper with green chilies, warm evening light, deep brown background, generous empty space on the left third for a title, no text
- **`favicon.png`**, 512×512: simplest is a single bakwan cutout on a chili-red circle, made from asset 1, so no prompt is needed.

## 8. Optional: drawn things that could become images

These are fine as code, so replace them only if they should match the photo look:

- **Paper bag** (the cart button and the green bag panel), `bag.png`, 256×256, transparent:
  > Small brown kraft paper food bag, top folded once, a faint oil spot, front view, isolated on a transparent background, warm light from the upper left, photorealistic
- **Smoke/steam:** drawn live in a canvas. No asset needed.
- **Review star:** SVG. Keep it.

## Delivery order

1. Gorengan variants (1)
2. Cart and wheel (2)
3. Share image (7)
4. Chilies (3)
5. Section 3 background (5)
6. Newspaper (4)
7. Wok (6)
8. Bag (8)

Drop finished files into `explore/img/` and tell me; I'll wire up variants, the cart image and spinning wheels.
