# Gorengan site: fresh-eyes audit

Reviewed on 12 Dec 2026: `explore/hero-menu.html` (version B), desktop 1280×800 and phone 375×812, against
[Tacos Aqui · Fiestas](https://tacosaquibali.com/fiestas), [Agrumea Farm](https://www.agrumeafarm.it/en) and
[Thunderbuns](https://thunder-buns.com/), plus the egg-shop screen recording in `asset/chicken.mp4` (studied in section 6).

---

## 1. The short version

The site has one genuinely ownable idea, the hero that shrinks into the gerobak and gets pushed away, and a good
ordering instinct (tap the pile, send it on WhatsApp). What it lacks is **a point of view outside the food**:

- **Everything is brown.** Brown background, golden-brown food, brown cart, brown newspaper, brown reviews section.
  Golden gorengan on dark brown has weak figure/ground contrast, so the hero reads as "moody restaurant at night"
  rather than "gerobak gorengan sore-sore". Every reference uses a light base, one loud signature colour and one
  acid accent, and the food pops against them.
- **No story and no place.** The site is a set of sections, not a journey. The egg-shop clip (section 6) shows the fix:
  one object travels from section to section, so scrolling feels like following the food from the wok to your hand.
  There's also no sense of *where*: no cart at dusk, no street. People aren't needed in front; they belong in the
  background, out of focus, as mood.
- **No cultural voice in the visuals.** Tacos Aqui borrows Mexican sign lettering and line drawings; Agrumea borrows
  Sicilian labels and a colour per product; Thunderbuns has its lightning zigzag. We have an untouched visual
  goldmine: **hand-painted gerobak lettering** (outlined, offset shadow, a different paint per panel), blue tarpaulin,
  red-and-white awnings, newspaper wrapping, enamel plates, hand-written price cards. None of it is on the site yet.
- **The stall's live state is buried.** For a street stall the first question is "is it open, is it hot, what's left".
  That answer is a 12 px pill in the corner.

---

## 2. What we learned from the references

| | Tacos Aqui | Agrumea Farm | Thunderbuns |
|---|---|---|---|
| Base | Blush pink `#FFDEDE` | Cream `#FDF3EB` | Cream `#FAF7EC` |
| Signature | One loud red `#EC1B26` for type, lines, drawings, frames | Wine `#762530` | Forest green `#12220F` |
| Accent | Yellow `#F8EF54` | Orange `#E94E1B`, plus **one colour per product** | Acid lime `#CFEA3D`, bubblegum `#F3C6DD` |
| Type | Condensed caps + blackletter + script mix | Elegant serif (Ivy Mode) + sans | Heavy condensed caps (Anton, Bowlby One) |
| Signature device | Red line illustrations, thin red frame around everything, "perfect for" stamps | Products rotating on a wheel, circular text | Zigzag lightning, ticker, big questions ("What's on the table?") |
| People | Flash photos of friends at the table | The farm, the hands | People eating, collab faces |
| Sells | Group packages ("Package A/B/C") | Products | Delivery, franchise |

Patterns worth taking:

1. **Two or three colours, used loudly.** Not more colours everywhere; fewer, braver ones.
2. **A colour per product** (Agrumea). Each gorengan gets its own paint, used on its label, price card and bag row.
3. **One drawn or graphic device repeated everywhere** (red line drawings, lightning). Ours: gerobak paint lettering.
4. **A sense of place.** The references use people; for us, the stall and the street at dusk, with people only
   as out-of-focus background.
5. **Group offers** (Tacos Aqui's packages): "Paket arisan", "Paket rapat kantor", "Satu tampah".

---

## 3. Design critique

### First impression (2 seconds)

- **The eye goes first to** the headline and the piles. That's right. The new photo pieces are appetising.
- **Emotional reaction:** "premium, dark, a bit serious." It should be "warm, hot, now, cheap, fun."
- **Is the purpose clear?** Mostly: "Gorengan hari ini" plus "Klik gorengan untuk pesan". But open/closed, prices and
  where the stall is aren't visible.

### Usability

| Finding | Severity | Recommendation |
|---|---|---|
| At 1280×800 the tallest piles cover "HARI INI" in the headline | 🔴 Critical | Cap pile height below the headline's baseline, or move the headline up when piles are tall. |
| Open/closed and hours are a tiny pill top-right; it's the first question a hungry visitor has | 🔴 Critical | Make the stall's state a hero line: "Buka · sampai 21.00 · bakwan baru diangkat" or "Tutup · buka lagi 14.00 — pesan dulu buat nanti". |
| Prices only appear on hover (desktop) or after adding to the bag; phones have no hover | 🟡 Moderate | Stick hand-written price cards ("Rp2.000") into each pile, like a real warung. |
| No list view of the menu: piles are the only way to see what's sold (not usable with keyboard or screen readers) | 🟡 Moderate | A simple "Daftar harga" list in the menu and the bag panel; piles stay the playful way. |
| Long pinned scroll (pile stops, zoom, roll, hold) before any information | 🟡 Moderate | Keep it, but give the menu links that jump straight to Lokasi/Ulasan (they do) and add a small "lewati ↓" on the hero. |
| No pickup time, no payment step: the WhatsApp message is an order with no "when" or "paid?" | 🟡 Moderate | Add "Ambil jam berapa?" and a QRIS step to the bag panel (see section 5). |
| Placeholder text ("Teks contoh", "Alamat contoh", sample reviews) visible everywhere | 🟡 Moderate | Expected at this stage; the real story, address and reviews are the biggest trust lever. |
| "COBA" dev bar is visible | 🟢 Minor | Hide before launch. |

### Visual hierarchy

- **Reading flow:** headline → piles → red CTA → (top-right) status, bag, menu. Three red elements compete:
  the CTA, the menu button and the bag badge.
- **Emphasis:** the food is emphasised, the stall isn't. Nothing tells me *who* is frying.
- **Section 2** is a well-built grid, but on the newspaper backdrop it reads like a business card: no picture,
  no place, no map.
- **Section 3** (reviews) is strong interaction-wise; visually it's a third shade of brown.

### Consistency

| Element | Issue | Recommendation |
|---|---|---|
| Colour | About 30 different hex values in the page, including 4 different near-black browns (`#160d07`, `#1a0e07`, `#2a170b`, `#120b06`) | One token set ([DESIGN.md](DESIGN.md)); sections pick from it. |
| Type | About 40 different `font:` declarations; sizes picked per element | A type scale of 7 steps. |
| Red | `--chili` is used for primary buttons, labels, numbers, menu button and badge | Red only for *action* (order, pay). |
| Radius | 12, 14, 16, 22, 999 px, chosen ad hoc | 3 radii: small 10, card 22, pill. |

### Accessibility

- **Colour contrast:**
  - Cream on the dark background passes easily.
  - The 12 px chili-red labels ("01", "02") on dark brown come out around **3.8:1**, which fails AA for small text.
    Use mustard or a lighter red for small labels on dark.
  - Cream on `#d7261e` buttons is around 4.3:1, just under AA for 13–15 px text. Use a deeper red such as `#C4261A`.
- **Text on texture:** body text in section 2 sits on the newspaper print. It's readable but noisy; darken the backdrop
  behind the text column, or give the text a solid panel.
- **Touch targets:** the bag, menu and review cards are fine. The piles are big targets, but tapping while scrolling
  can add pieces by accident on phones; worth testing on a real device.
- **Motion:** `prefers-reduced-motion` is respected throughout. Good.
- **Alt text:** pile pieces carry their names. The decorative backdrops are correctly hidden.

### What works well

- The gerobak transition is memorable and ownable: the hero *becomes* the cart and gets pushed off by an invisible seller.
- Tap-the-pile ordering is playful and maps to how people actually buy ("yang ini dua, yang itu satu").
- WhatsApp checkout fits how stalls really sell.
- The copy voice is right: "Lapar? Gunungannya masih ada." is the best line on the site.
- The new photo set is consistent in light, angle and finish.

### Priority recommendations

1. **A colour and identity system** with a light paper base, a bold signature colour that makes golden food pop, a
   colour per gorengan and gerobak-paint lettering. Draft in [DESIGN.md](DESIGN.md).
2. **Turn the sections into one story, and give it a place.** Follow one piece of gorengan from the wok to the paper
   wrap (section 6). End at the stall at dusk, with passers-by blurred in the background for mood, not as subjects.
3. **Make the stall's live state the headline.** Open/closed, what was just fried, what's running out.
4. **Price cards in the piles**, plus a plain price list.
5. **Finish the order loop:** pickup time, QRIS payment, a clear "pesananmu masuk" moment.
6. **Give people a reason to come back:** a stamp card, group packages, sharing.

---

## 4. The visitor's story

### Who opens this site

| | Rina, 27 | Pak Hadi, 52 | Dewi, 34 |
|---|---|---|---|
| Situation | On the KRL home, 17:10, hungry, phone in one hand | Neighbour, buys for the family most evenings | Office admin, ordering snacks for tomorrow's meeting |
| Arrives from | A WhatsApp status: "Bakwan baru angkat 🔥" + link | The stall's WhatsApp, or the link saved on his phone | A colleague: "pesen di sini aja" |
| Wants to know | Is it open? Still hot? How much? Can I grab it on my way? | Same as always, quickly | Can they do 50 pieces? By what time? How do I pay? |
| Feels | Tired, hungry, impatient | Routine, no patience for fiddly sites | Responsible: it has to work |

### The first second, as it should feel

> It's 17:10. Rina taps the link. Before anything has finished loading, the screen is warm: the sky behind the
> headline is the same late-afternoon orange as outside her train window. Gorengan drop onto the counter in piles,
> steam rising. One line under the headline tells her what she came for:
> **"Buka sampai 21.00 · bakwan baru diangkat 6 menit lalu."**
> Each pile has a little cardboard price card stuck in it. She taps the bakwan twice; two pieces jump into a paper
> bag in the corner, which crinkles. She smiles, because it's a little bit like being at the cart.

Today she gets the steam, the piles and the tap. She doesn't get the time-of-day sky, the "just fried" line, the
price cards or the bag that reacts.

### The whole visit

| Moment | Rina feels | She needs | Today | Should be |
|---|---|---|---|---|
| **0 · Before** (WA status) | Craving triggered | A reason to tap now | — | The seller posts "baru angkat" with the link; the link preview (og-image) shows hot food |
| **1 · First 2 s** | "Is this real, is it open?" | Warmth plus the stall's state | Dark, beautiful, the state is hidden | The state is the second line of the hero; the sky follows the clock (sore = orange, malam = night) |
| **2 · First 10 s** | Curious, playful | What's sold and how much | Piles, prices hidden | Price cards in the piles; each kind in its own colour |
| **3 · Choosing** | Having fun | Feedback that her taps counted | A count in the top bar | The piece flies into the paper bag; the bag fills up; total shown on the bag |
| **4 · Deciding** | "Is that enough? Is it worth it?" | Reassurance, a small nudge | Total in the bag | "Tambah 1 lagi jadi Rp10.000 pas" and "Gratis cabe rawit" nudges; a budget option ("uang jajan", see 5) |
| **5 · Ordering** | Wants it done | When to pick up, how to pay | WhatsApp message with items only | Pickup time, QRIS payment, then WhatsApp with everything in one message |
| **6 · After sending** | Slight worry: "did they get it?" | Confirmation | Nothing (she's in WhatsApp) | A "Pesananmu masuk" screen: what happens next, the stall's location with walking directions, "kita goreng pas kamu datang" |
| **7 · At the cart** | Satisfied | It's ready, hot | Offline | Name called, order ready (seller side) |
| **8 · Coming back** | "Enak, besok lagi" | A reason to choose this cart again | — | A stamp card ("10 kali pesan, gratis 2"), "pesan yang sama lagi" button, share with a friend |

### The emotional arc we're designing for

**lapar → penasaran → senang (main-main) → yakin (jelas & buka) → tenang (pesanan masuk) → kangen (balik lagi)**

Every section should move the visitor one step along that line. Today the site does *penasaran* and *senang* well,
and leaves *yakin*, *tenang* and *kangen* to chance.

### Engagement ideas, in order of value

1. **Live stall state**: open/closed, "baru diangkat", "tinggal sedikit". Highest value, and it can start as one
   setting the seller updates from their phone.
2. **Sky follows the clock**: the hero's light shifts from afternoon to night with the stall's hours.
3. **Price cards and per-kind colours** in the piles.
4. **The bag reacts**: pieces fly in, it fills, it crinkles (optional sound: a crunch on tap).
5. **"Uang jajan" mode**: set a budget, fill the bag up to it (see 5).
6. **Group packages**: "Paket arisan 30 pcs", "Paket rapat 50 pcs", order a day ahead.
7. **Stamp card** for regulars, kept on the phone.
8. **The place**: the stall at dusk, the street behind it, people only as blurred mood.

---

## 5. Payment: static QRIS and the deposit idea

### What static QRIS can and can't do

A static QRIS is one printed code. The customer scans it, **types the amount themselves**, and the seller sees the
payment in their merchant app (GoPay Merchant, DANA Bisnis, a bank app…).

- **Can't:** tell the website that a payment happened. There is no automatic confirmation for static codes, so someone
  (the seller) has to match payments by hand.
- **Phone problem:** a customer browsing on their phone can't scan a QR shown on that same phone. They have to save the
  image and choose "scan from gallery" in their wallet app. Most Indonesian wallets support this, but it needs a
  clear "Simpan QR" button and one line of instructions.

### Two ways to read "deposit whatever they input, buy only that much"

**A. Per order: "Uang jajan" (budget first).** Recommended; no backend needed.

The visitor types (or taps) how much they want to spend, say Rp10.000. The bag shows that budget as a strip that
fills as they tap piles; when it's full, they can't add more. Then they pay exactly that amount with the static QRIS
(which is how static QRIS already works: you type the amount) and send the screenshot in the WhatsApp message.

- It **fits static QRIS perfectly**: the amount they typed in is the amount they pay.
- It's **culturally familiar** (uang jajan) and a fun game: "what can I get for ten thousand?"
- Nothing is stored: no accounts, no balance, no regulation question.
- The seller still checks the payment notification against the screenshot, as they do today.

**B. Stored balance: top up once, spend over many visits.** Possible, but a different project.

What it needs:

1. A **backend and accounts** (WhatsApp number + PIN or OTP), and a ledger of every top-up and purchase. A static
   page can't hold this.
2. **Top-up verification:** with static QRIS, the seller must confirm every top-up by hand before the balance goes up.
   That's daily admin and "I already paid!" disputes. Automatic confirmation needs a **dynamic QRIS through a payment
   gateway** (Midtrans, Xendit, Duitku and similar), which needs merchant registration and charges a fee per payment.
3. **Rules:** in Indonesia, holding customers' money as a spendable balance is treated as e-money by Bank Indonesia.
   Very small closed-loop schemes have historically been exempt from licensing, but **check the current rules before
   holding anyone's money**. I can't confirm the exact thresholds that apply today.
4. **A reason for the customer:** pre-paying a street stall is a trust ask. It needs a bonus (top up Rp50.000, get
   Rp55.000) and a clear refund promise.

### Recommendation

1. **Now:** build **A, "uang jajan" plus static QRIS**, inside the bag panel:
   budget → fill the bag → QRIS with "Simpan QR" → "Sudah bayar" → WhatsApp message with items, pickup time,
   amount paid and the screenshot.
2. **If orders grow:** switch the payment step to a **dynamic QRIS from a payment gateway**, so payments confirm
   themselves and the seller stops matching by hand.
3. **For loyalty:** do a **stamp card** before any stored balance. It brings people back without holding their money.

---

## 6. Study: the egg-shop clip (`asset/chicken.mp4`)

A 19-second screen recording of a one-page egg shop, scrolled top to bottom. Frames studied at 2 per second, plus
close-ups at the two transitions.

### Beat by beat

| Time | What happens | Section colour |
|---|---|---|
| 0–1 s | Empty cream page. A glossy cartoon hen walks in from the left and stops on a straw nest. | Cream |
| 2 s | A speech bubble: "Bok bok!". A brown egg drops in from above, then a white one. | Cream |
| 3 s | Only now: logo, headline "Good eggs. Better mornings." (key words underlined in yolk yellow), one CTA. The hen slides right to make room. | Cream |
| 4–5 s | Scrolling: the hen stays, but **the two eggs come down with you** into the next section. | Cream → yolk yellow, torn-paper edge |
| 5–7 s | "Two shells. Same good egg." The eggs sit side by side with a big "&". **Handwritten notes with arrows** ("Warm, rich shell", "Natural freckles", "Smooth as can be"), paper name tags under each egg. | Yolk yellow |
| 7–8 s | The brown egg **drops out of that section** and lands under the next headline, "Pick your pack.", by a Brown/White toggle. | Yellow → cream |
| 8–10 s | Three pack cards (6, 10, 12 eggs) with prices and "Buy now". The toggle swaps every photo from brown to white. | Cream, torn edge into dark |
| 11–12 s | The middle carton **pulls out of its card, grows and falls** into the dark section below. | Cream → chocolate |
| 12–14 s | "Your eggs, boxed with care." The carton goes through three steps as you scroll: open with eggs → lid closed → sticker applied (with a handwritten "our sticker" arrow). A numbered step list tracks it. | Chocolate |
| 15–17 s | "Meet the farm behind the eggs." Two photos (barn outside, barn inside in golden light) with handwritten tags; they grow to full width. "Take the poultry tour". | Chocolate → yellow |
| 18 s | Footer: logo, three link columns, "Order eggs", and a handwritten sign-off. | Cream, dark strip |

### Why it's engaging

1. **Something happens before anything is said.** For three seconds there's no text: a character arrives, makes a
   sound and makes the product. The headline arrives as the punchline. You watch instead of read.
2. **One thing travels with you.** The eggs from the hero come down into section 2; one of them drops into the shop;
   a carton leaves the shop and becomes the packing scene. Every section starts with an object arriving from the
   one before. You're following the product, not scrolling past sections.
3. **One object, one sentence per section.** Big object, a short headline, very little body text.
4. **The scroll does work.** The packing steps happen *because* you scroll: open, closed, sealed.
5. **Hand-made touches stand in for people.** Handwritten notes, arrows and paper name tags make it feel made by a
   person without showing one. "Bok bok!" gives it a voice.
6. **Light-first rhythm.** Cream → yolk → cream → chocolate → yolk → cream, joined by torn-paper edges. The one dark
   section is a deliberate break for the packing moment.
7. **Colour comes from the product.** Yolk yellow, shell brown, kraft carton, chocolate. It's as warm as ours, but
   light-first, so it never feels heavy.
8. **The place, not the people.** The farm photos at the end answer "where does this come from?" with no faces.

### The same story for gorengan

The egg site follows **hen → egg → pack → box → farm**. Ours would follow **wajan → pile → paket → bungkus → gerobak**.

| # | Egg site | Gorengan version | Notes |
|---|---|---|---|
| 1 | Hen walks in, "Bok bok!", lays eggs, then the headline | **The wok is the hen.** Late-afternoon light, the oil shimmers, pieces slide in ("Sreeng!" bubble), the serok lifts them out and drops them onto the piles. Then the headline and live status: "Buka sampai 21.00 · baru diangkat". | About 2.5 s, plays once, skips on tap or scroll. The existing piles and cart transition stay. |
| 2 | The two eggs come down into "Two shells. Same good egg." with handwritten notes | **"Kenalan dulu."** One piece hops out of each pile and lands in a row, each with handwritten notes and arrows: bakwan "kol + wortel", "pinggirnya kriuk"; mendoan "setengah matang, lemes"; tahu isi "isi toge & wortel". Paper name tag in the kind's colour, price written like a warung card. | Replaces part of today's section 2 info grid. |
| 3 | An egg drops into "Pick your pack", Brown/White toggle, pack cards | **"Lima ribu dapet apa?"** Budget chips (Rp5.000 / Rp10.000 / Rp20.000 / isi sendiri) and paket cards ("Berdua", "Rapat kantor 50", "Satu tampah"). A "campur / pilih sendiri" toggle. | This *is* the uang jajan idea from section 5. |
| 4 | The carton flies into the dark "boxed with care", 3 steps | **"Dibungkus, masih panas."** The chosen paket flies down into the night section: pieces land on kertas nasi → cabe rawit tucked in → paper folds → karet and a stamp. | The newspaper we already have becomes the wrap. Night colours. |
| 5 | "Meet the farm", photos grow to full width | **"Mampir ke gerobak."** The stall at dusk, the street behind it, passers-by blurred. The photo grows to full width; map, hours, "Petunjuk arah". | Could be where the existing cart push lands. Reviews can sit here as paper notes. |
| 6 | Footer with a handwritten sign-off | Keep "Lapar? Gunungannya masih ada." Add a handwritten sign-off: "digoreng di pinggir jalan, minyaknya ganti tiap sore". | |

Sound words are our "Bok bok!": **"Sreeng!"** when a piece goes into the oil, **"Kriuk!"** when you tap a pile.

### What it would need

- **Images:** wajan with hot oil (three-quarter view, transparent), serok, a pile of cabe rawit, three or four
  kertas nasi wrapping stages (open sheet, with pieces, folded, tied with karet), a stall-at-dusk mood photo with
  blurred passers-by, and paper textures for the torn edges. Prompts can go into [ASSETS.md](ASSETS.md) in the same
  style as the gorengan set.
- **Type:** a handwriting face for the notes and price cards (see [DESIGN.md](DESIGN.md)).
- **Build:** the travelling object is the main engineering piece: one element handed from section to section on
  scroll. The site already does this once (hero → cart), so the pattern exists.
