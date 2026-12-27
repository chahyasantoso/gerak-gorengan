---
version: alpha
name: gorengan.
description: Street-spanduk colors, huge type that the food knocks around, and one scroll from wok to the cart on its street.
colors:
  primary: "#17120c"
  on-primary: "#c9f20a"
  paper: "#fffdf4"
  disc: "#ffffff"
  lime: "#c9f20a"
  red: "#e5200f"
  blue: "#1f2bff"
  yellow: "#ffd000"
  pink: "#ff5fa8"
  purple: "#6a1bd6"
  teal: "#007d6d"
  navy: "#12106b"
  pale-pink: "#ffb3d4"
typography:
  display-xl:
    fontFamily: Anybody
    fontSize: 398px
    fontWeight: 900
    lineHeight: 0.82
  display-lg:
    fontFamily: Anybody
    fontSize: 296px
    fontWeight: 900
    lineHeight: 0.82
  display-md:
    fontFamily: Anybody
    fontSize: 262px
    fontWeight: 900
    lineHeight: 0.82
  price:
    fontFamily: Anybody
    fontSize: 92px
    fontWeight: 900
    lineHeight: 0.82
    fontVariation: '"wdth" 74'
  total:
    fontFamily: Anybody
    fontSize: 58px
    fontWeight: 900
    lineHeight: 0.82
    fontVariation: '"wdth" 84'
  tag-price:
    fontFamily: Anybody
    fontSize: 40px
    fontWeight: 900
    lineHeight: 0.95
    fontVariation: '"wdth" 80'
  mark:
    fontFamily: Anybody
    fontSize: 22px
    fontWeight: 900
    lineHeight: 44px
    fontVariation: '"wdth" 120'
  quote:
    fontFamily: Schibsted Grotesk
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.22
  lead:
    fontFamily: Schibsted Grotesk
    fontSize: 23px
    fontWeight: 500
    lineHeight: 1.32
  body:
    fontFamily: Schibsted Grotesk
    fontSize: 22px
    fontWeight: 500
    lineHeight: 1.35
  list:
    fontFamily: Schibsted Grotesk
    fontSize: 21px
    fontWeight: 500
  button:
    fontFamily: Schibsted Grotesk
    fontSize: 22px
    fontWeight: 700
    lineHeight: 68px
  button-quiet:
    fontFamily: Schibsted Grotesk
    fontSize: 19px
    fontWeight: 700
    lineHeight: 46px
  label:
    fontFamily: Schibsted Grotesk
    fontSize: 15px
    fontWeight: 700
    lineHeight: 1.1
  sm:
    price:
      fontFamily: Anybody
      fontSize: 118px
      fontWeight: 900
      lineHeight: 0.82
      fontVariation: '"wdth" 74'
    mark:
      fontFamily: Anybody
      fontSize: 38px
      fontWeight: 900
      lineHeight: 80px
      fontVariation: '"wdth" 120'
    quote:
      fontFamily: Schibsted Grotesk
      fontSize: 40px
      fontWeight: 600
      lineHeight: 1.22
    lead:
      fontFamily: Schibsted Grotesk
      fontSize: 38px
      fontWeight: 500
      lineHeight: 1.32
    body:
      fontFamily: Schibsted Grotesk
      fontSize: 32px
      fontWeight: 500
      lineHeight: 1.3
    list:
      fontFamily: Schibsted Grotesk
      fontSize: 32px
      fontWeight: 500
    button:
      fontFamily: Schibsted Grotesk
      fontSize: 36px
      fontWeight: 700
      lineHeight: 104px
    button-quiet:
      fontFamily: Schibsted Grotesk
      fontSize: 32px
      fontWeight: 700
      lineHeight: 78px
rounded:
  none: 0px
  button-quiet: 27px
  button: 34px
  full: 9999px
spacing:
  edge: 40px
  mark-top: 32px
  copy-gap: 24px
  float-gap: 36px
  stage-width: 1440px
  stage-min-height: 900px
  max-spread: 260px
  sm:
    stage-width: 780px
    stage-min-height: 1250px
    bottom: 48px
motion:
  panel-enter:
    duration: 950ms
    delay: 0ms
    timingFunction: linear
  panel-exit:
    duration: 560ms
    delay: 0ms
    timingFunction: cubic-bezier(0.5, 1, 0.89, 1)
  heap-to-bag:
    duration: 640ms
    delay: 0ms
    timingFunction: linear
  row-hover:
    duration: 180ms
    delay: 0ms
    timingFunction: ease
components:
  button-order:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    height: 68px
  button-order-hover:
    backgroundColor: "{colors.red}"
    textColor: "{colors.paper}"
  button-more:
    textColor: "{colors.primary}"
    typography: "{typography.button-quiet}"
    rounded: "{rounded.button-quiet}"
  button-more-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.lime}"
  button-round:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.lime}"
    rounded: "{rounded.full}"
    size: 44px
  button-round-hover:
    backgroundColor: "{colors.red}"
    textColor: "{colors.lime}"
  price-tag-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    padding: 11px 16px 10px
  price-tag-yellow:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.primary}"
  price-tag-lime:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.primary}"
  review-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    typography: "{typography.quote}"
    rounded: "{rounded.none}"
    padding: 26px 26px 24px
  bag-label:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    width: 216px
  bag-disc:
    backgroundColor: "{colors.disc}"
    rounded: "{rounded.full}"
    size: 500px
---

# DESIGN.md: gorengan.

How the site in `web/` looks, moves and speaks, as built on 2026-12-24, with the ending of 2026-12-26. Read it before you design or change anything a
visitor sees. For why the site exists, read `PRODUCT.md`; for how the code works, `docs/handover.md`.

The code is the source of the values. The colors and huge words are in `web/content.js`, the
names, stories, prices, reviews and shop details in `web/menu.json`, the small type and the
controls in `web/styles.css`, the places for each window shape in `web/layout.js`. The loading screen has its own copy of
the colors in `web/index.html`. When a value changes there, change it here in the same commit.

**`px` in this file means a stage unit, not a screen pixel** (see Layout). The groups named `sm` are the phone.

## Overview

A gorengan cart with the ambition of a flagship brand. The look comes from the **spanduk**, the painted cloth banner of an
Indonesian street stall: flat loud colors, fat letters, nothing shy.

Three ideas carry every screen:

1. **One flat color, one huge word, one piece of food.** The word runs from edge to edge. The food is a photo-real
   cut-out lying over it.
2. **The food is heavy and alive.** It rolls, falls, gets picked up and thrown, and the letters give way to it.
3. **One continuous scroll tells the story.** Nothing fades to a new page; each scene pushes the last one out.

It should feel cheerful, cheeky and hungry. It should never feel like a delivery app, a newspaper or a generic "Asian
food" template.

| Scene | Word | Ground | What happens |
|---|---|---|---|
| Loading | SABAR, LAGI DIGORENG, then MATANG! | pink, with yellow oil rising; red drop | A pale bakwan turns golden as the files arrive, then jumps into the wok |
| Buka and Angkat | GORENGAN | lime | A full wok; the strainer lifts the six pieces and tosses them |
| Menu | the name of each gorengan | one color each | Pieces roll in from the right and shove the old word out |
| Cabe | SATU GIGIT, SATU CABE. | red | Small green cabe rawit fly in; a bakwan falls and gets bitten |
| Tumpukan | AMBIL | pink | A claw machine: six heaps with price tags behind a green deck. Tap one, and the claw brings a piece to the bag. Only here: in the cart the same heaps are part of the picture |
| Gerobak | BIKIN NAGIH | pink, with a strip of pasar malam | The claw rides off, the camera backs away, and the deck turns out to be a cart with the heaps inside; reviews scroll past |
| Mampir | MAMPIR! | yellow, with a street map | The cart rolls off to the left and uncovers the word, the map, the address and the buttons right behind it; it comes in again from the right, small, and parks on the map as its pin |

**Bungkus** is no scene but a page of its own over the story, opened by the bag: BUNGKUS! on lime, the bag, the list and the order button.

## Colors

Colors are flat and full strength. A scene has one ground and one color for its word. All small text is ink or paper.

- **Ink (`primary`, #17120c):** small text on light grounds, buttons, lines. A warm near-black, never pure black.
- **Paper (#fffdf4):** small text on dark grounds, tags, cards. The bag's disc is the only pure white.
- **Lime (#c9f20a):** the opening and Bungkus. It is also the text and icons on ink buttons.
- **Red (#e5200f):** the chillies, the word on lime and yellow, the ticket's edge, and the hover color of ink buttons.
- **Blue (#1f2bff):** the word on pink, and the first menu page.
- **Yellow (#ffd000):** the oil, the ending, the word on blue and purple, tags and cards.
- **Pink (#ff5fa8):** the pile and the cart, so that brown food stands out.
- **Purple, teal, navy, pale pink:** the menu only.

Use these pairs; do not invent new ones without looking at them as a still first. Contrast is of the ground against the
word and against the small text.

| Where | Ground | Word | Small text | Word contrast | Text contrast |
|---|---|---|---|---|---|
| Opening, Bungkus | lime | red | ink | 3.6 | 14.4 |
| Pisang | blue | yellow | paper | 5.0 | 7.2 |
| Bakwan | red | lime | paper | 3.6 | 4.5 |
| Cireng | teal | pale pink | paper | 3.1 | 5.0 |
| Tahu isi | purple | yellow | paper | 5.2 | 7.5 |
| Risoles | lime | blue | ink | 5.7 | 14.4 |
| Mendoan | navy | pink | paper | 5.7 | 15.7 |
| Cabe | red | paper, then lime | paper | 4.5, 3.6 | 4.5 |
| Tumpukan, Gerobak | pink | blue | ink | 2.6 | 6.6 |
| Mampir | yellow | red | ink | 3.1 | 12.7 |

Small text needs 4.5. The huge words may go lower: they are repeated as text for screen readers.

## Typography

Two typefaces, both shipped with the site in `web/font/`.

- **Anybody, weight 900**, for words, prices, numbers and the shop's name. Its width axis (`wdth`, 50 to 150) is the heart
  of the look: letters squeeze and stretch when something pushes them.
- **Schibsted Grotesk**, 500 for reading, 600 for quotes, 700 for labels and buttons.

Rules for the huge word:

- It is always in capitals and always fills the line from the left edge to the right edge. Pick the size, then let the
  width axis fill the line (`setLine` in `web/type.js`). Never letter-space it or scale it sideways to fit.
- On a wide window it is wide: `display-xl` for the menu and AMBIL, `display-lg` for the Cabe lines, `display-md` for
  GORENGAN, BUNGKUS! and MAMPIR!, up to 330 for BIKIN NAGIH.
- On a phone it is tall and condensed: width about 62, as big as the line allows, at most 400. SATU GIGIT, SATU CABE. gets
  one row per word, BIKIN NAGIH gets two.
- One huge word or phrase per scene. Everything else is small. There is no middle size of heading.

On a small laptop a unit is well under a pixel, so on a wide window the smallest type has a floor of **12 real pixels**
(`--least` in `web/styles.css`). Give new small type there the same floor.

## Layout

The page is a **stage** that is scaled to the window, so sizes are in stage units.

- **Wide:** the stage is 1440 units wide and at least 900 tall. On wider windows it gains room at the sides, and the words
  and edges spread into it, by at most 260 units per side.
- **Phone:** any window narrower than 0.9 (width / height). The stage shows about 780 units and is at least 1250 tall. One
  unit is about half a pixel, so small type is set about twice as large.

Where things stand:

- The shop's name, `gorengan.`, is at the top left on every scene after loading.
- The huge word is at the top on a wide window. In the phone's menu it stands just above the food.
- The food is in the middle, over the lower part of the word.
- Copy is at the bottom left, on the `edge` margin: the price first, the story under it.
- The bottom right belongs to the floating bag. Keep words and copy clear of it.
- Bungkus on a wide window: shop details left, bag in the middle, list right. On a phone: word, bag, list, details. The ticket of an
  unpaid order stands above the shop details on a wide window. On a phone it stands above the list, and the details make room for it.
- Mampir on a wide window: the word, and under it two columns. The right one, 58% of the page, is the map, which runs off the page
  at the right and below. The left one is as tall as the map: the address with "Rute" level with the map's top, and at its foot the
  hours and the big button, all from edge to edge of the column. Each label stands right above what it names, with no lines between. The
  links to the accounts stand across from "Buka setiap hari", under "Rute". On a phone: word, map from edge to edge, then the same rows, with the button beside the bag.
  The sign hangs over the map's top right corner on both.

Check every scene at **1280 x 592** (chahya's laptop: short and wide) and **406 x 807** (chahya's phone). The short laptop
is where things get clipped.

## Elevation & Depth

The grounds and the type are flat. Only real things cast shadows.

- **Food, bag, chillies and cart** have soft shadows made with the pictures: baked in (`*-lit.webp`) or a picture of their
  own (`*-shadow.webp`). Do not add CSS filter shadows; they are slow on phones.
- **Price tags** have a hard shadow straight down, like stiff card: `0 6px 0 rgba(23, 18, 12, 0.28)`.
- **The bag's disc** has one soft shadow: `0 14px 50px rgba(38, 16, 4, 0.22)`.
- **Review cards and buttons** have none.

Depth comes from what lies over what: ground, word, food, then tags and cards, then the bag. The heaps stand inside
the cart, between its back and its front.

The pasar malam photo is the only photo with a background. It is a full-width **strip** behind the cart, never the whole
screen: pink stays above and below it, and the roof and wheel stand out of it.

## Shapes

- **Paper is square.** Tags, cards and the bag's label have sharp corners. Tags and the label are tilted 3 to 5 degrees, as
  if stuck on by hand; review cards are straight.
- **What you press to act is round.** The order button and "+ Ambil gorengan lagi" are pills; the X buttons are circles.
- **New colors arrive with a round edge**, a very large circle rolling in from the side or rising from below. The oil has a
  wave. Colors never come in as a straight wipe or a fade.
- Lines are 2 units thick, in ink.

## Motion & Micro-interaction

The scroll drives the story and springs give it weight. Every frame must also look good as a still.

- **Cause and effect.** A letter moves because something pushed it. The next gorengan shoves the old word out; a landing bag
  makes the word jump. No movement without a reason you can see.
- **Weight.** Things overshoot a little and settle, squash when they land, and turn as far as they roll.
- **Letters go one after another**, about 25 to 45 ms apart, never as one block.
- **Alive at rest.** Menu pieces, the bitten bakwan and the chillies drift softly after the cursor, a finger or a tilted
  phone. The heaps lie still.
- **Everything can be touched.** Gorengan can be dragged and poked, at the pile the claw takes them, chillies spin, the strainer shakes, the open sign swings.
- **The cart stays the hero of the ending.** It rolls out at the left and in at the right, never two at a time, and brakes with a hop. What
  comes with it goes by the scroll and has weight. The map hangs at its back like a sheet, a little askew, slides on when the cart lets go and
  settles; all the while it is looked at from less near, and the places on it pop up one after another. The word, the names and the address
  pop up letter by letter as the cart clears their place; the hours are pulled in, packed tight, and open up; "Rute" pops out; the big button comes up
  from below the screen. Nothing is only uncovered or faded in. There is never an empty yellow page. When the cart brakes, hours, button and
  places jump. It works the same way backwards.
- **The open sign sways** by itself, a few degrees, slowly and unevenly, as in a light wind. It hangs still with reduced motion, out of sight and under Bungkus.
- **Into the bag:** a piece flies in an arc and the bag squashes. **Out of the bag:** it jumps up and is gone; it does not fly
  anywhere. A tap on its row makes it jump out, come close and drop back in.
- **What comes, pushes.** Pesanan, the order page and Bungkus slide in from the right and push the page that is there out to the left, edge
  to edge and at the same speed (the user's wish, 2026-12-26). Going, they pull it back. Only the menu
  hangs over a page that stays where it is.
- **From the menu, a color carries the visitor.** The color of the place that was chosen rises from below with a round edge, as the red drop does at
  the end of the loading screen, and pushes the menu out at the top. Behind it the place changes. Then the color goes on up, or it stays as the
  ground of Pesanan, whose word and receipts come up from below. The user asked for the site's own transition here (2026-12-27).
- **Bungkus as a panel** also leaves by a push of the finger.
- **On a phone**, one swipe moves one gorengan in the menu. A swipe always scrolls; a finger that rests picks up. Reviews
  scroll like an ordinary page.
- **Reduced motion:** `calm` in the code turns off the kicks, drifting and boiling and makes timed moves instant. What the
  scroll drives still moves. New motion must respect it.
- **No sound.**

The tokens are the timed moves. Most motion is springs, which have no fixed length; their values are in the code (`gerak`,
chahya's own motion library). Move `transform` and `opacity` where you can, so that
phones keep up; the letters' width is the main exception.

## Voice & Content Strategy

All copy that visitors see is in **Bahasa Indonesia**, in the warm, plain and slightly teasing voice of a neighbourhood
seller. Short sentences, everyday words.

- **Sounds like us:** "Cabe rawitnya gratis. Ambil secukupnya, jangan sok kuat." "Digoreng sedikit-sedikit, dari sore sampai
  habis."
- **Not like us:** marketing words, English, formal "Anda".
- **Terms:** *ambil* (pick), *kantong* (the bag), *bungkus* (the order), *potong* (a piece), *cabe rawit*.
- **BIKIN NAGIH is the only tagline.**
- **Capitals** only for the huge words and the shop's name. Everything else is in sentence case.
- **Buttons say what happens:** "Pesan", "+ Ambil gorengan lagi", "Masuk duluan".
- **Empty and error states stay in character and offer a way on:** "Kantongnya masih kosong." with "Ambil gorengan dulu";
  "Sinyalnya pelan, ya?" with "Masuk duluan"; "Kompornya tidak mau menyala." with "Coba lagi".
- **The open sign** says BUKA or TUTUP and what comes next: "sampai 21.00", "buka besok jam 15.00".
- **Prices** use a dot and no "Rp": 2.000. Times use a dot: 15.00–21.00.
- **Fillers:** the prices, reviews, address, hours, social accounts and the names on the map are made up until chahya decides them. Never present
  them as real.

## Components

- **Floating bag.** At the bottom right on every scene from the pile's way in to the end: a paper bag whose top pokes out of a white disc, with only the number of
  pieces on its label, 0 when empty. About 70 px wide on the laptop, 65 on the phone. A tap opens Bungkus. There it grows,
  the disc closes, and the label shows pieces and total.
- **Price tag.** Name small, price in `tag-price`. The whole tag is a button that puts one piece in the bag. Neighbours get
  different papers: paper, yellow or lime. While the claw fetches, an ink pill on the tag's corner counts what is on its way: "×3".
- **Claw machine.** A chrome claw with a yellow head on a black coiled cord. It rides in from the left once the pile is nearly ready, swings as
  it goes, and pushes the letters of AMBIL aside. However often a heap is tapped, it grabs once and brings them all. It is gone at the right before the
  camera backs away; the cart has no claw. The deck is the cart's own green rail and slats, with a red-topped joystick, a red button "CAPIT", and the bag. No
  row of lights.
- **Order list.** One row per kind: small picture, name and count, price, X. The row shows the piece; the X takes out one.
  An ink line stands above each row and above the total.
- **Under the list**, in this order: "+ Ambil gorengan lagi" (outlined pill), the total, "Pesan" (ink pill). The
  ink pill is the one main action. With an empty bag the outlined pill is gone and the ink one says "Ambil gorengan dulu".
- **Ticket of an unpaid order.** In Bungkus, above the list, also when the bag is empty: a square paper strip with a red edge
  at its left. "Belum dibayar", the order's code and total, when it cancels itself, and behind a dashed line, like a stub to tear off, "Bayar" in red. It is tilted 3 degrees on a wide
  window. All of it is one link to that order. Several unpaid
  orders share one ticket, "2 pesanan", which opens Pesanan. None once "Bayar di gerobak" is chosen. The old order never mixes with the new bag.
- **Map.** It looks like a real street map, of a neighbourhood that does not exist: bent streets with edges, side streets and lanes, houses, a
  river, a railway, parks, names along the streets and places with a round sign. Like the pasar malam photo it is a picture, so it has tones of its own:
  a pale sand ground with darker houses, white streets, the main street in the site's yellow, soft blue water and light green. The
  signs and names use the site's blue, red, teal and purple. No map company's look, logo or pin: the cart is the pin. The names are made up, many of them after
  frying ("Kali Minyak", "Gg. Serok"); the main street has the name in the shop's address.
- **Open sign.** A board on a string, tilted 3 degrees, teal when open and ink when shut. It turns over by itself when the hour comes.
- **The ending's buttons.** One ink pill for what this visitor most likely wants: "Buka kantong, 3 potong", else "Bayar pesanan K7P4" or
  "Lihat pesanan K7P4", else "Pesan sekarang" ("Ambil gorengan dulu" while the shop is shut). Beside it "Rute", an outlined pill.
- **Links to the accounts.** Plain underlined words in ink, "Instagram" and "TikTok", red on hover. No stickers, circles or logos: chahya wants them plain.
- **Menu button.** Three stripes at the top right of the story, with no ground of their own. They take the color of the
  text on the field behind them, ink or paper. They turn into the X that closes the menu. A small red dot with a paper edge stands beside them
  while an order is not paid yet. Bungkus, Pesanan and the order page have no menu, only the X button.
- **Menu.** A yellow sheet that hangs from the top, only as tall as what is in it, with round corners below. On a phone it is as wide as the screen; on a
  wider window it is a card of at most 440 px at the right. The page behind gets darker and still scrolls (the user's wish); a tap there closes the menu. Three ink words, as
  wide as the sheet allows: AMBIL, PESANAN, MAMPIR. In a very short window they stay at least 56 px and the menu itself scrolls, under its X. The word under the cursor, and the one that was tapped, gets a red marker from the left edge. The
  shop's name stays at the top left and leads to the start, so there is no link for that. Only PESANAN can have a status, a small
  red label under it ("K7P4 belum dibayar"), and only while an order is under way.
- **The menu's foot.** An ink block: BUKA in lime or TUTUP in pink, in the huge typeface, until when or from when, and the address. At its right
  Instagram and TikTok as plain underlined links: the user does not want them as stickers here.
- **How the menu moves.** It drops from the top, a little too far, and settles. The words swing up one by one, each from behind its own line. Closing is
  the same way back in about half the time. After a tap on a word its marker shows for a moment, then the color comes (see Motion). Where the
  visitor is already, the menu only closes. With reduced motion everything is simply there.
- **Waiting.** An order page answers a tap within a quarter of a second, whatever the network does: it slides in with its ground and its X. What has not
  come yet is said in one line in the middle, "Sebentar...", and only after 0.4 seconds, so that a quick page never flashes it. Without a signal it says
  so, with one button, "Coba lagi". The X works all the while.
- **X button.** An ink circle with a lime X, red on hover. 44 units to close the panel (80 on a phone), 46 px on Pesanan and the order page, where it stays in sight; 28 in the list (44 on
  a phone), where what a finger can hit is larger than what is seen.
- **Review card.** Five ink stars, the quote, the name. Cards come up left and right of the cart in turn, on paper, yellow and
  lime.
- **Doneness tag.** On the loading screen: "Matang" and a percentage, in the shape of a price tag.
- **Focus:** a 4-unit ink outline, 3 units away.

### Pictures

- Food is a photo-real cut-out, crisp and golden, lit softly, with every crumb sharp. No illustration, icons or emoji for
  food.
- The six are pisang, bakwan, cireng, tahu isi, risoles and mendoan, in this order in the menu and
  the list.
- Chillies are **small green cabe rawit with blunt tips**, not large, red or needle-pointed.
- The cart is green, lit warmly from inside, with one large wheel. The bag is brown paper with oil stains.
- Pictures are in `web/img/`, each as `.avif` (shown) and `.webp` (for old browsers). `web/make/avif.py` makes the first
  from the second.

## The plain page

Without JavaScript the visitor gets the same shop as one ordinary, still page: `.polos` in `web/index.html`, seen with
`?polos` after the address. The same rules hold, with these differences:

- One section per scene, in the story's order. The pile and the cart are one section, BIKIN NAGIH. The prices (BUNGKUS!) come before MAMPIR!, which ends the page.
- Each section has its ground, the shop's name, the huge word from edge to edge and the food over the word's foot.
- The buttons are real links from the start: "Harga dan alamat" and "Lihat menunya".
- You cannot order there. Under the prices it says so, and sends you to the cart.
- Nothing moves. Its sizes are in real pixels and in shares of the window's width, not in stage units.

A change to a scene's color, word or copy must show on both.

## The order page, Pesanan and the dashboard

Three screens beside the story: the customer's order (`/p/...`, `web/order/`), their list (`/pesanan`, `web/pesanan/`) and the seller's orders (`/contoh` and `/dapur`, `web/desk/`).
Same colors, type, voice and shapes, with these differences:

- They are tools, so they scroll like ordinary pages, and sizes are in real pixels, not stage units (`web/shared/base.css`).
- One ground and one huge word for each status. Food lies in what it is in: the customer's own gorengan, in the wok or the bag.

| Status | Word | Ground | Word's color | Small text |
|---|---|---|---|---|
| How to pay is not chosen | SATU LAGI | blue | yellow | paper |
| Waiting for the seller | TUNGGU YA | blue | yellow | paper |
| Being fried | DIGORENG | lime | red | ink |
| Ready | SIAP! | pink | blue | ink |
| Finished | SELESAI | lime | blue | ink |
| Cancelled | BATAL | navy | pink | paper |
| No such order | LHO? | navy | pink | paper |
| Pesanan, the customer's list | PESANAN | lime | red | ink |
| Dashboard | PESANAN | pink | blue | ink |

- When the status changes, the new ground rises from below with its round edge, the letters jump one after another, and the gorengan drop in.
  A new order drops onto the dashboard and makes PESANAN jump.
- **Pesanan.** One calm lime ground and one huge red word; the orders on it are paper. An order under way is a receipt, torn off in teeth at the bottom: code and time, its
  pieces with their prices between dashed lines, total, one ink pill ("Bayar" or "Lihat"). The status is a stamp at the top right, but level, not tilted (the user's wish): red while it is not
  paid, ink while it waits, blue while it fries, solid blue when it is ready. The receipts are the page's
  centerpiece, as the wok is the opening's: they stand on a big wheel, the one in the middle level and in front, one on each side close behind it, tilted and a tenth smaller, and they may reach over the
  word. Each has up to four of its own gorengan spread behind it; these turn a little further than the receipts. The wheel follows a finger, a mouse or the scroll wheel freely and rests wherever it is let
  go: no steps, no dots, no arrows (the user wants it not to be a carousel, 2026-12-27). A tap brings a receipt at the side to the middle; the one in the middle opens. Orders that have ended are slips under "YANG SUDAH LEWAT",
  two lines each, with "Pesan lagi" as underlined text and "Batal" in red. With no orders at all an empty bag and a way back.
- **Cancelled:** the bag has fallen over and up to three of its pieces lie before it, so the page has the same layout as the others. An unknown order has the bag, empty.
- On the dashboard an order is a paper card, square and straight, with a colored tag: yellow "Belum dibayar" and "Menunggu", red "Digoreng",
  lime "Siap diambil". Orders that have ended are lines, not cards.
- Whoever still has to choose how to pay finds that first, above the steps. A pill with two lines says what comes of it.
- Over the story, Pesanan and the order page push the page out to the left as they come, and bring it back by their X or "back", like Bungkus. Between documents the new page rises from below, like the grounds.
- One ink pill for the next step, an outlined pill for "Sudah dibayar". "Batal" is only underlined text and asks "Yakin batal?" first.
- On blue and navy the ink pill turns to paper.
- Whatever is pretend says so: "Contoh" at the top, "(contoh)" on the button.

## Do's and Don'ts

- Do keep the pile you pick from. It is the showpiece.
- Do fill the wok: big gorengan, no empty oil.
- Do let food cover part of a word, as long as the word can still be read.
- Do look at a new scene as a still, at both check sizes, before you make it move.
- Don't use gradients, tints, glass or outlines on the grounds and words. The map's tones stay on the map.
- Don't bring in a third typeface or a middle heading size.
- Don't put the food or small copy in boxes. Only tags, reviews and the bag's label are paper.
- Don't add a header, a menu bar or a footer. The shop's name, the menu's three stripes (or the X) and the bag are the only fixed things.
- Don't let the pasar malam photo fill the screen.

### Known gaps

This is how the site is today, not a rule to copy.

- `#fff`, `#c9f20a` and `#e5200f` are written out in `web/styles.css` instead of being named there like ink and paper.
