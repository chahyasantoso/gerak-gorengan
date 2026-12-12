# Gorengan design system (v3 · Latte)

One source of truth for colour, type, shape and imagery. **Status: applied 12 Dec 2026** (`hero-menu.html`). The comparison of the options
on the real food photos is in [palettes.html](palettes.html) (http://localhost:8765/explore/palettes.html).

---

## 0. History

- **v1** changed the whole style (outlines, hard shadows, painted lettering, handwriting, a blue sky, a cartoon
  cart). Rejected: only the colour needed fixing.
- **v2** kept the style but swapped brown for deep green. Feedback (12 Dec 2026): *brown is fine, make it modern and
  more pastel; section 2 lighter.*
- **v3 (this):** keep the original style, keep brown, but **light, soft and warm**, like a café latte: pastel
  browns with butter and peach accents and a terracotta action colour. Everything drawn becomes a real photo.

---

## 1. Keep: the original style

- Real photographed food, cut out, with soft drop shadows (on a light ground they read like a product shoot).
- Big headline in Bricolage Grotesque 800 caps, with the heat haze. DM Sans for everything else.
- Pill buttons with no outline. The logo badge tilted −3° and the control pill (bag + menu).
- Green chilies flying past (now real photos).
- Soft rounded cards (22 px) with soft shadows. Newspaper as the texture of section 2.
- All motion, layout and interactions as they are.

**Not used:** outlines on everything, hard offset shadows, painted lettering, handwriting fonts, drawings,
dark-brown fills, saturated fire-engine red.

---

## 2. Colour: Latte

| Token | Name | Value | Use |
|---|---|---|---|
| `--latte` | Latte | `#F4E8DA` | Page and hero (top of the gradient) |
| `--latte-2` | | `#EAD5BF` | Hero (bottom of the gradient), the street under the cart |
| `--lampu` | Lampu | `rgba(255,206,140,.55)` | Warm glow behind the piles |
| `--susu` | Susu | `#FFF9F1` | Badges, pills, cards, type on dark |
| `--kertas` | Kertas | `#F7EFE6` | The paper wash of section 2 |
| `--mocha` | Mocha | `#93675A` | Reviews section, bag panel |
| `--kopi` | Kopi | `#3B2A20` | Text, thin borders, footer |
| `--kopi-2` | | `#5C4A3E` | Body text on light grounds |
| `--bata` | Bata | `#B4432A` | Buttons and other things you press, question marks, section numbers |
| `--mentega` | Mentega | `#F3D98B` | Ticker, stars, footer tagline |
| `--persik` | Persik | `#E0866A` | Small accents: the dot in the wordmark |
| `--wa` | | `#25D366` | WhatsApp only |

### Contrast (WCAG 2.1)

| Text / background | Ratio | OK for |
|---|---|---|
| kopi on latte | ~11:1 | everything |
| kopi-2 on kertas | ~8:1 | everything |
| susu on bata | ~5.3:1 | everything |
| bata on latte | ~4.6:1 | everything |
| kopi on mentega | ~10:1 | everything |
| susu on mocha | ~4.6:1 | everything |
| mentega on kopi | ~10:1 | everything |

### Rules

- **Brown is light or it's text.** Backgrounds are latte, paper and mocha. The only dark brown is `--kopi`: text,
  thin borders and the footer.
- **Warmth is light:** the `--lampu` glow, never a darker fill.
- **Terracotta is for pressing:** buttons, the bag count, the menu. Small terracotta accents on paper (question marks,
  numbers) are fine.
- Shadows on light grounds are brown, not black: `rgba(59,42,32,…)`.

---

## 3. Section by section

| Part | Background | Notes |
|---|---|---|
| Hero | `--lampu` glow over `--latte` → `--latte-2` | `--kopi` headline, `--bata` CTA, susu control pill |
| Cart transition | Same; the street is a soft `--latte-2` → `#D9BFA4` floor | The cart is a real photo (section 6) |
| Ticker | `--mentega` | `--kopi` caps |
| Section 2 (siapa · di mana · kapan) | Newspaper under a `--kertas` wash (print still visible) | `--kopi` text, `--bata` question marks and numbers, bright blurred gorengan |
| Reviews | `--mocha` | Large `--susu` heading, `--susu` cards with soft brown shadows |
| Footer | `--kopi` | `--mentega` tagline, susu wordmark with a `--persik` dot |
| Bag panel | `--mocha` | Susu text on cards, susu "Kirim pesanan" button |
| Menu panel | `--bata` | As before |
| Version A wok stage | `--kopi` with the fire's glow | The one dark scene, lit by the fire |

---

## 4. Type

Unchanged: **Bricolage Grotesque 800**, uppercase, tight tracking, for headlines; **DM Sans 400/500/700** for the rest.

| Token | Size | Use |
|---|---|---|
| `--t-1` | `min(17vw, 16.7svh)` | Hero headline |
| `--t-2` | `clamp(34px, 4.6vw, 72px)` | Section headlines |
| `--t-3` | `clamp(22px, 2.2vw, 30px)` | Sub-heads, card names |
| `--t-body` | `clamp(16px, 1.1vw, 18px)` | Paragraphs |
| `--t-small` | `14px` | Notes |
| `--t-label` | `12px`, caps, `.16em` tracking | Labels, numbers |

---

## 5. Shape, depth, motion

| Token | Value | Use |
|---|---|---|
| `--r-pill` | `999px` | Buttons, status pill, control pill |
| `--r-card` | `22px` | Cards, panels (panels use 36 px) |
| `--r-badge` | `20px` | Logo badge |
| `--shadow-ui` | `0 8px 22px rgba(59,42,32,.18)` | Badge, control pill, hover label |
| `--shadow-card` | `0 14px 30px rgba(59,42,32,.16)` | Cards, panels |
| `--garis-tipis` | `3px solid var(--kopi)` | Only the logo badge and control pill, as before |

Motion is unchanged: `cubic-bezier(.16,1,.3,1)` for reveals, `cubic-bezier(.7,0,.2,1)` for panels, 1100 ms eased
moves for the review cards. `prefers-reduced-motion` stays respected.

---

## 6. Imagery: everything real

| Thing | Source | File |
|---|---|---|
| Gorengan pieces (18) | Nano Banana 3 cutouts | `img/g/<kind>-<n>.webp` |
| **Gerobak** | Nano Banana 3, a real wooden cart: cream planks, natural wood, cream and terracotta canopy (it already matches this palette) | `img/cart.webp` |
| **Cart wheel** | Separate photo of the same cart's wheel, so it can turn as the cart rolls | `img/cart-wheel.webp` |
| **Chilies** | Three photographed green cabe rawit | `img/chili-<n>.webp` |
| Newspaper | Photo | `img/newspaper.jpg` |
| People | None; only ever out-of-focus background mood | — |

The cart photo is fitted to the page's cart artboard: 600×916, glass window 480×360.6 at (60, 214.83), body right
edge 591, wheels r 76 centred at x 128 and 472, ground at 912 (the `ART` object and the `.cart` CSS). Only the glass
band of the photo was stretched (to make it 4:3); the hole is cleared in `cart.webp`, and the glass haze is its own
layer, `cart-glass.webp`, which fades in (up to 55%) as the camera pulls back. The wordmark on the blank sign is page
text multiplied into the wood. Processing scripts: `cart.js`, `chili.js` in the session scratchpad `imgtool`.

---

## 7. Voice

Indonesian, casual, "kamu". Short sentences, like the seller talking. Prices in full ("Rp2.000").

---

## 8. Tokens as CSS

```css
:root{
  --latte:#F4E8DA; --latte-2:#EAD5BF; --lampu:rgba(255,206,140,.55);
  --susu:#FFF9F1; --kertas:#F7EFE6; --mocha:#93675A; --kopi:#3B2A20; --kopi-2:#5C4A3E;
  --bata:#B4432A; --mentega:#F3D98B; --persik:#E0866A; --wa:#25D366;
  --hero:radial-gradient(70% 50% at 50% 100%,var(--lampu),rgba(255,206,140,0) 70%),linear-gradient(180deg,var(--latte),var(--latte-2));
  --t-1:min(17vw,16.7svh); --t-2:clamp(34px,4.6vw,72px); --t-3:clamp(22px,2.2vw,30px);
  --t-body:clamp(16px,1.1vw,18px); --t-small:14px; --t-label:12px;
  --r-pill:999px; --r-card:22px; --r-badge:20px;
  --shadow-ui:0 8px 22px rgba(59,42,32,.18); --shadow-card:0 14px 30px rgba(59,42,32,.16);
  /* old names, so the existing CSS keeps working */
  --ink:var(--kopi); --cream:var(--susu); --chili:var(--bata);
}
```

---

## 9. Applying it

1. Start from the page as it was before v1 (`hero-menu.bak11.html` in the session scratchpad); the v1 page is kept
   as a backup.
2. Swap colours only: dark-brown fills → latte/paper/mocha, cream text on dark → kopi text on light, red → bata.
3. Put in the real cart, wheel and chilies.
4. Update the colour line at the top of [ASSETS.md](ASSETS.md).
