# Handover: gorengan website

Read this first. The site is `web/`. How it looks, moves and speaks is in [DESIGN.md](../DESIGN.md). On 2026-12-23 everything it does not use was removed, at the user's wish: the site
before it (`site/`), the prototypes (`explore/`, `bold/`), their pictures and clips (`asset/`, `assets/`, `work/`), the old
scene plan, and the unbaked bag, cart and chilli pictures. All of it is in git at `45d400f`
(`git checkout 45d400f -- <path>` brings a file or folder back).

**2026-12-22: the site was restarted in `web/`** with a new, approved direction (flat spanduk colors, huge type the
gorengan knock around). Built there so far: the wok opening, the menu of six, the chilli section, the
pile with the paper bag, the zoom out to the cart (`gerobak.js`), the ending MAMPIR! (`mampir.js`, see below), and Bungkus, the page with
the order (`bungkus.js`). The shop's phone number (not shown now), address and hours are in `web/menu.json`: fillers, like the prices and reviews (the user decides them later; the number is null). The layout fits any window from 4:3 to ultrawide; narrower than 0.9 (width / height) it uses the phone layout (`layout.js`). Behind the cart stands BIKIN NAGIH, and filler reviews scroll up past it like a normal page (`reviews.js`, `REVIEWS` in `content.js`). A tap on the bag slides Bungkus in from the right over the whole screen (`panel.js` opens and closes it, `bungkus.js` moves it). The list has one row for each kind: a tap on a row makes its gorengan jump out of the bag, come close and drop back in (`show` in `page.js` and `pile.js`); the X at its end takes one piece out, which jumps out of the bag and is gone (`takeOut`, `leave`). "+ Ambil gorengan lagi" under the rows goes to the pile (the user chose this on 2026-12-24). The pasar malam photo (`img/market.webp`) is a full-width strip behind the cart, with the page's pink above and below it (`strip` and `market` in `gerobak.js`, its height in `layout.js`). The cart is drawn in two layers with the heaps between them. The page loads `web/vendor/gerak.browser.js`, gerak's own build (of 2026-12-24, gerak PR 54). To update it, run `npm run build` in gerak and copy `dist/gerak.browser.js` over it. For smoothness on phones, what moves has its own browser layer, shadows and masks are baked into the pictures (`*-lit.webp`, `cart-inside.webp`, `cart-front.webp`), and the cart and market are drawn ahead once the page rests at the pile, too faint to see (`tendMarket` in `page.js`, with gerak's `drawing`). On a phone each stretch has its own scroll length (`travel.js`; `v` in the code stays the same), and in the menu one swipe moves one gorengan: scroll snapping with a stop at each, and one tall stop before and one after the menu so the rest scrolls freely. A swipe over a gorengan always scrolls there; a finger that rests on it for 220 ms picks it up, and the picture follows a finger sooner than a wheel (`touch` in `motion.js`). `?rekam` in the address turns on a recorder of slow frames (`rekam.js`). New gerak findings go in [gerak-feedback.md](gerak-feedback.md), "Round 2".

**The floating bag** (the user chose this version on 2026-12-23). The bag is an icon at the bottom right, to the end of the page (about 70 px wide on a laptop, 65 on a phone) with only the number of pieces on it, 0 when empty, on a white disc that its top pokes out of (`FLOAT` in `content.js`, `bagFloat` in `layout.js`, `disc` in `pile.js`). At Bungkus it grows and the disc closes. On a short phone Bungkus has a tighter list and a lower word, so that the bag fits between them (`tight` in `layout.js`, `--tight` in `styles.css`), and the bag may cover much of the word, which the user finds fine (2026-12-24). The gorengan, the chillies and the bitten bakwan drift softly after the cursor, as the circle in motion5's `yuzu` piece does (same spring), after a swiping finger, and as a phone is tilted or shaken (`lookAt` in `page.js` and `motion.js`, on the `.drift` layers); a tilt only works on https or localhost, and Brave may block it. The menu's price stands above its story at the left, and SATU CABE. ends earlier on a computer, to keep clear of it. A tap on it slides Bungkus in from the right over the whole screen, from anywhere, with an X at its top right. "Ambil gorengan lagi" goes to the pile without a cut: the page jumps there under the lime, which then slides away (`toPile` in `page.js`). The page does not scroll while the panel is open (`panel.js`, `.has-panel` in `styles.css`).

**The ending, MAMPIR!** (2026-12-26). The user's words on the trial: "it needs different ending... rn it is bungkus. maybe something like a map
location, keterangan buka, links to socmed, buttons for ordering, existing orders?" They approved a sketch of it. Built with simulated tests and
still pictures only. The user tried it on a preview page the same day and said "Looks right", of the ending and, later, of the new menu.

- **The way in:** `MAMPIR` (2170), `WIPED`, `PARKED` and `TOTAL` in `content.js`. The cart rolls off to the left with yellow behind it, and rolls in from the
  right, small, to its place. Since the evening of 2026-12-26 all else comes in right behind the leaving cart, since the user found that it "came late". It is one and the same cart: `wayAt` in `way.js` says where its wheel is and how large it is, and changes sides while it is off the
  screen; the camera (`cameraAt` in `gerobak.js`) moves cart and heaps by it. In a first version the camera backed away from the cart instead; the user
  missed the slide ("i still like the gerobak being sliden by transition").
- **How the rest comes in** (the user, of a first version that the cart only uncovered: "every other elements is just... revealed... they dont feel alive
  with the scroll"): everything goes by the place of the cart's back, in `way.js`. `cleared` says how far something has come up since the cart passed
  it, `towed` how far something it pulls is still from its place. `mampir.js` moves the map, the word and the sign with them, `visit.js` the column beside the map.
- **Gorengan are picked only at the pile** (the user, 2026-12-26: "the gorengan pile tap must not be working other than pile section"). `tendPile` in `page.js`
  switches the heaps and prices off (`inert`) outside `CLAW_WORKS`, so a touch on the parked cart only scrolls.
- **The layout** (same day; the user: the map "looks too wide, like a strip", the text "looks kind of just being there") is two columns under the word: `ending` in `layout.js`
  has the map and the sign, and how wide the left column is; `.visit` in `styles.css` has the column. The hours fill their column, whatever they are (`sizeToFill` in `type.js`).
  The user had the ink lines above the rows taken out, and each label put right above its address or hours.
  For that `metrics.js` also has the digits. On a phone the address has room for one line of about 27 letters: a longer real one needs the map's foot (`bottom` in `layout.js`) higher. The plain page has the same two columns.
- **The map** is one picture, `web/img/peta.svg`, drawn by `web/make/peta.py` (needs `fonttools`, `brotli` and `shapely`). The user wants it to look like a real
  map and not a sketch, of a place that is made up. Main streets, river and railway are drawn by hand in the script; it cuts the rest into blocks, plots and houses by itself, always the same way. The main street takes its name from
  the address in `menu.json`, so draw the map again when that changes. It has nothing to do with the shop's real address; "Rute" (`routeOf` in `content.js`) asks Google Maps for the way to the address in `menu.json`.
- **What stands in front** is made in `ending.js`: address, hours, the sign, the links to the accounts and one big button. The button is the bag when something
  is in it, else the newest running order, else a start at the pile.
- **The sign** sways by itself (`wind` in `mampir.js`), only while it can be seen. It goes by `hours` in `menu.json`, in `hours.timeZone`, never by the visitor's clock (`hours.js`). It looks again every 15 seconds. It also knows days off and
  closing after midnight.
- **The places on the map** are a picture of their own, `web/img/tempat.svg`, since each pops up by itself. `peta.py` draws it too, and writes `web/places.js`, which says where each is.
- **The links to the accounts** come from `socials` in `menu.json`. The accounts are fillers ("@namaakun") and the links go to the
  networks' front pages, until the user gives the real ones: change `account` and `url`, and build. They were stickers that could be thrown; the user
  had them taken out ("make it normal"), here and in the menu.
- **Heights:** when a phone's bar hides, the map keeps its top edge and its foot goes along with the screen's (`--more`), so nothing jumps.

**The ticket of an unpaid order** (2026-12-26, also the user's wish) stands above the list in Bungkus: `unpaid.js`. It is a link to the order's page, or to
Pesanan when there are several. `shared/running.js` is the one place that asks the server how this phone's orders stand; the ticket, the ending's button
and the menu listen to it. The time it cancels itself comes from the server (`cancelsAt` in `server/src/rules/order.js`), so page and server cannot disagree. No change to the database.

**The claw machine** is how gorengan are picked at AMBIL (2026-12-26, asked for by the user: "make another version of section ambil", and chosen the same day over the pile they were
dragged from by hand, which is in git before pull request 15). A tap on a heap or its price sends a claw down on a cord, which takes that piece and drops it in the bag.
The joystick and the red button do the same by hand, and with a mouse the idle claw hangs above the cursor.

- The pictures (`capit-*`, `tuas*`, `tekan*`) are made with Blender by `make/capit.py`.
- `capit.js` moves the claw, `mesin.js` makes the parts and says in which order the claw works, `machineAt` in `layout.js` has the places. However often a heap
  is tapped, the claw grabs once: more taps join in until it lets go (asked for by the user), and three pieces at most are seen in it. When the page
  leaves the pile or Bungkus opens, what was still asked for flies into the bag at once, so no tap is lost.
- The deck is the gerobak's own body, cut from `cart-front` by `make/meja.py`. The user did not want the row of lights that was there first.
- The deck turns out to be the cart, so the gorengan always stand on something (the user saw them float in between): the cart comes in with its rail and slats right on the
  deck's (`cartNear`, `--plank`), its posts and roof still out of sight, and `counterAt` in `gerobak.js` keeps its counter at the heaps' feet.
- The claw rides in from the left once the pile is nearly ready and out to the right before the zoom out; the cart itself has no claw (both asked for by the user). It picks in between only
  (`CLAW_WORKS`).
- With reduced motion the claw stays still and a tapped piece is in the bag at once.

**The loading screen** (2026-12-24, asked for by the user: at first the site showed only once everything was there; since the same day it waits for the opening only). It is written into `web/index.html` itself, with a
small cut of the Anybody font inside, so that it shows before any other file has come in: SABAR, LAGI DIGORENG, and a pale bakwan that turns
golden on the oil as the files arrive. `web/loading.js` counts the opening's files (pictures, fonts), then a red drop with MATANG! wipes the screen away
while the bakwan flies to its place in the wok, where it becomes the opening's own (`wokSpot` in `page.js`). Nobody gets stuck: a picture that
fails is asked for once more and then left out; after 9 seconds a button "Masuk duluan" lets the visitor in; after 15 seconds with no new file the
page opens by itself; when a script fails there is "Coba lagi". `#lambat` at the end of the address plays it slowly (7 seconds). The fonts now
come with the site (`web/font/`), not from Google. In `index.html` the import map must stay before the module preloads, and a new module needs a
line there.

**Without JavaScript** (2026-12-24, asked for by the user: the site must also work without it, and be as it was with it).
`web/index.html` holds two pages. `.polos` is the plain page: the whole site as ordinary HTML and CSS. Since the
order flow of 2026-12-24 (evening) you cannot order from it: it says so, and shows the menu, prices, address and hours. A small script in the head puts `js` on `<html>` when the browser can run the site proper; only then do the
loading screen, the modules and the animated site come. The plain page is removed once the site opens. When a script fails,
the loading screen offers "Lihat menunya" beside "Coba lagi", which shows the plain page. `?polos` in the address shows it too.

**The shop's content is `web/menu.json`**: names, stories, prices (plain numbers), reviews, address, hours, social accounts. `content.js` has the
design. After a change in `menu.json`, or to a color or word in `content.js`, run `node web/make/build.mjs`. It writes `menu.js` (what
the modules read) and the parts of `index.html` between the `isi:` marks; do not edit those by hand. The page itself is made by
`render(html, menu)` in `web/make/render.js`, which only handles strings, so that a server can call it when a dashboard comes.

**Search engines and link previews.** `site` in `menu.json` has the title and description. While `real` is false, search
engines are told to stay away (`noindex`), because the details are fillers. When they are real: set `url` (with a slash at the end)
and `real`, and build. That adds the address, the preview picture (`img/bagikan.jpg`, 1200 x 630) and the shop's data for Google.

**Pictures and speed.** The site shows AVIF; run `python web/make/avif.py <name>` after changing a `.webp`. The loading screen waits
for the opening's pictures and the bag (`OPENING` in `page.js`; the same list is asked for early in the head of `index.html`), and
the rest come after it in the order of the page. After a reload it waits for all, since the page may open anywhere.

**The cut-off list** (2026-12-24). In the Claude app's preview, not in Brave on the same phone, the first opening of the Bungkus panel
showed the list, the total and the order button cut off. An app's own browser (WebView) has little memory for what it has drawn, and
leaves out the blocks that do not fit. Start Chromium with `--force-gpu-mem-available-mb=56` to see the same thing. So when the panel opens,
the cart and market that were drawn ahead give their memory back, and what lies under the lime is hidden once it is covered (`slide`,
`tendMarket` and `cover` in `page.js`, all with `drawing` of gerak's DOM writer, which owns the inline `visibility`: the page hides with the
class `.is-unseen`); the lime of Bungkus is hidden while it waits beside the screen. With 40 MB the list is whole.
After closing, the pile still has holes below about 56 MB. Do not take the list's browser layer away: that flickered on the phone.

**Measuring.** Lighthouse takes the loading screen for the page, so do not go by its LCP. The site marks when it opens itself:
`performance.getEntriesByName("situs-terbuka")[0].duration`, also under "User Timing" in Lighthouse and DevTools. Run Lighthouse on
`?polos` for the plain page. On 2026-12-24, simulated phone with a 4x slower processor, until the loading screen was gone: slow 4G
(1.6 Mbit/s) 16.0 s before and 6.4 s after, 4G (9 Mbit/s) 5.7 s and 3.8 s.

## Ordering, as in an app

Asked for by the user on 2026-12-24 ("like the KFC app"), without WhatsApp for now ("it may come back later").

- **Pages:** the story `/`, the bag `/bungkus`, one order `/p/<id>` and the phone's own orders `/pesanan`.
- **On the story they all lie over it, and nothing is loaded anew** (2026-12-26, the user's wish: "back" and the X behave alike, without the loading
  screen). They have an X and no menu. `web/over/`:
  - `stack.js` keeps the list of what lies over a page, e.g. `["/bungkus", "/p/<id>"]`, in step with the address and the browser's back button. The X, Esc and
    "back" take the top one away. Each step in the history remembers its list, so "forward" works too. `server/test/over.test.js` tests it.
  - `sheets.js` slides the order pages in from the right and out again, and pushes what is there along (`below`): only `translate` moves, so that each
    keeps its own `transform`. Bungkus does the same with `pushUnder` in `page.js`, frame by frame, as a finger can hold it. Bungkus is not a sheet but the story's own panel (`panel.js`, `bungkus.js`); `lay` in
    `page.js` puts both on the screen. "Pesan lagi" closes the sheets and shows Bungkus under them.
  - `mount.js` builds an order page (`web/order/view.js`, `web/pesanan/view.js`) in a shadow root, so that its styles and the story's do not meet.
    A view gets a `signal` that ends its timers, listeners and live line when the page closes.
  - `frame.js` is what a page has around it before it is there: ground, X, "Sebentar...", and "Coba lagi" when its files do not come. That loads the page
    anew, because a browser may remember that a script failed. What fails later (the orders themselves) is told by the view, which also asks again by itself.
  - **Slow networks and hasty taps** (2026-12-27, the user's wish). The menu tells `choose` in `page.js` at once what was tapped: an order page is
    made out of sight (`prepare` in `sheets.js`, `is-early`), and for Ambil or Mampir the pictures of that place are fetched first and waited for behind the
    color, at most 5 seconds. A sheet that slides in waits at most 250 ms (`PATIENCE`), then comes with what it has. After the first tap in the menu all others
    are dropped until the visitor is there. A sheet that has not landed takes no taps but on its X, back or X halfway turns it round, and one that opens
    waits for one that closes. A question to the server is given up after 15 seconds (`api.js`).
  - By its own link, or loaded again, an order page stands alone in `over/index.html` (`alone.js`), without the weight of the story. Its X goes back to where the
    visitor came from, or else to the story: only then is the loading screen seen.
- **Pictures' addresses** on the story are counted from `loading.js` (`fileUrl`), because the page's own address changes while an order lies over it.
- **Bungkus** opens from the bag, no longer from the menu, and not by scrolling: the story ends at MAMPIR!. `web/_redirects` serves `/bungkus`.
- **"Pesan"** (`send` in `page.js`, `web/ordering.js`) makes a random id, saves the order, empties the bag and opens the order's page. A
  second try after a lost signal sends the same id, so that it stays one order.
- **There are no accounts.** The phone remembers its bag and its last 20 orders (`web/shared/phone.js`, localStorage). Whoever has
  the link of an order can see it, pay it and cancel it.
- **How to pay** is chosen on the order's page. QRIS sends the order to the wok at once; "Bayar di gerobak" waits for the seller's
  "Terima". Until one of them is chosen the order is not certain: the dashboard keeps it in a closed list, "Belum pasti", without a
  sound, and it is cancelled after an hour. One that the seller does not answer is cancelled after three hours.
- **The customer can cancel** until the order is accepted or paid (`possible` in `server/src/rules/order.js`, the one place with these rules).
- **The menu** (`web/nav.js`, `nav.css`; since 2026-12-27 a sheet that hangs from the top, after thunder-buns.com, which the user gave as an example) is on the story only: Ambil,
  Pesanan, Mampir. Only Pesanan shows a status (`statusOf` in `shared/words.js`), and only while an order is under way: the user wants none at the other links.
  - It moves with CSS transitions of `transform` and `opacity` only. They can turn round halfway and run beside the page's own work.
  - Opening it adds an entry to the browser's history, so that "back" closes it. A link takes that entry out again.
  - While it is open the page behind scrolls as always but takes no taps (`inert`). In a very short window `.nav-roll` scrolls first. From a tap in it until
    the visitor is there nothing scrolls.
  - After a tap (`follow`) `travel` in `page.js` takes over: `web/wipe.js` lets the color rise, which pushes the menu out, and changes what lies behind it.
    `PLACES` says where each link leads and on which color. The scene jumps there without easing (`cut`) to a little before the place, and goes the last bit
    by itself. The menu's step in the history goes only once all is covered, so that "back" meanwhile does not leave the site.
  - Its foot has the sign (`signOf` in `hours.js`), the address and the accounts as plain links.
  - Ambil and Mampir have an address, `/#ke-ambil` and `/#ke-mampir`, for a new tab. `page.js` goes there before it shows, and takes the end off the address.
  - The stripes' color follows the field behind them (`underMenu` in `page.js`). A new field needs nothing, unless its text color does not suit the stripes.
- **Between documents** (the dashboard, an order page alone, the story) the browser's own view transitions run (`web/shared/base.css`). The pages' scripts have
  `blocking="render"`: without it Chrome skips the transition.
- The seller cannot reach a customer now, since there is no WhatsApp message and nobody is asked for a number.

## The server (orders, order page, dashboard)

Built on 2026-12-24 at the user's wish. Online at https://gorengan.chahya-santoso.workers.dev, as a demo. The plan with its reasons is the PRD
(https://claude.ai/artifact/XPNwmvEvaPLe5xeYHGj3U6). `server/` is one Cloudflare Worker that serves `web/` and an API, with a D1
database and one Durable Object class for live updates. The user's standing rules for it: security first, readable code, KISS,
SOLID, DRY, clean architecture.

- **Its pages:** one order is `/p/<id>` (`web/order/`), the phone's orders are `/pesanan` (`web/pesanan/`, with the wheel of receipts in `wheel.js`: a native sideways scroller, whose receipts are placed on an arc for how far it is scrolled); both come in `web/over/index.html`. The dashboard is `/contoh`, the open demo with sample orders, and `/dapur`, the seller's own (`web/desk/`). What the
  pages share is in `web/shared/`.
- **Layers in `server/src/`,** each knows only those before it: `rules/` (what an order may do; no web, no database), `actions/` (what the
  system does), `connections/` (database, payment, live updates, login), `web/` (addresses, guards, headers). `index.js` puts
  them together.
- **Payment is pretend** (`connections/contoh.js`): it signs and sends a notification as a real company does. For a real
  one, write a file with the same `name`, `create` and `read`, choose it in `index.js`, and set `PAYMENT` and its key. Nothing else changes.
  The pretend company is refused together with the real dashboard.
- **Safety:** the server takes prices from the menu, never from the page. Changes only come from our own pages. `/dapur`
  needs the Cloudflare Access login, which the server checks again itself, and is shut while that is not set up. An order holds no name, number or address.
  Limits are per visitor and minute. Pages may only load our own files, so no inline script or style there.
- **Run it:** in `server/`: `npm install`, copy `.dev.vars.example` to `.dev.vars` and fill it in, `npm run dev`, then http://localhost:8787/ and
  http://localhost:8787/contoh. `npm test` runs the tests in Cloudflare's own runtime.
- **It goes online by itself:** Cloudflare builds and publishes every merge into `main` (Workers Builds on the Worker "gorengan": root
  directory `server`, `npx wrangler deploy`). So merging means publishing. A new file in `migrations/` is not applied by that: run
  `npx wrangler d1 migrations apply gorengan --remote` first. Secrets are set with `npx wrangler secret put <name>`. From a
  cloud session these work, but `wrangler deploy` does not: it cannot upload the site's files there.
- **To open the real dashboard** (needs the user's yes): turn on Cloudflare Zero Trust, protect `/dapur` and `/api/dapur` with a self-hosted Access application by
  hostname and path (the Worker's own Access switch breaks WebSockets), fill in `ACCESS_TEAM` and `ACCESS_AUDIENCE`, set the secret `SELLERS`, and change
  `DESK` to `dapur` and `PAYMENT` to `""` or a real company. Then check that the login covers both addresses and leaves the rest
  open. The site's main page still has inline scripts, so its policy is looser
  than that of the other two.

## Run it

- `python -m http.server 8777` in the repo root (launch config "site"), then http://localhost:8777/web/. Another server on port
  8778 serves `web/` to the user's phone.
- The server sends no cache header, so a normal reload can run old modules: hard reload.
- The user looks in Brave on a laptop with a short, wide page area (test 1280x592) and on a Poco X6 5G (406x807).

## Checks (gerak)

gerak is the user's own library at `C:\Data\dev\gerak`, linked by npm (`"gerak": "file:../gerak"`), so `npx gerak` runs here.
From `web/`: `npx gerak check motion.js check/motion.json`. From the repo root:
`npx gerak check . web/index.html web/check/page.json --sheet <picture>`. Read the sheet as well as the report. The page check
needs gerak with [PR 55](https://github.com/chahyasantoso/gerak/pull/55): an older one stops at the loading screen. When the
timeline changes, the scroll steps in both files change too. The module check reports the cart, its heaps and the camera as jumping
once at the ending: that is the cart changing sides, off the screen. `web/make/` has the Blender scripts of the bag, the strainer,
the cart's wheel and the small green cabe rawit (`rawit.py`, which runs with `pip install bpy pillow`, no Blender needed).

## Flow (new pictures)

- Images are free; videos cost credits. Tell the user the cost before any video job.
- For food, pass references as local file paths, never `asset:` titles: Flow then adds a "CHARACTER LOCK" clause.
- To change a picture without moving it: pass it as `reference_images` with "exact 1-to-1 reference ... do not move,
  re-center, enlarge, rotate or crop ... The only change: ...".
- If Flow answers "fetch failed", restart its service (`node C:\Users\chahy\flow-mcp\dist\studio.js`), then reopen the
  project in its Chrome.

## Still open

- Real reviews, prices, address, hours and social accounts (now fillers), and the site's name.
- The user's verdict on the ticket of an unpaid order. MAMPIR! and the menu look right to them (2026-12-26, on a preview page), and they said yes to publishing it all with pull request 14.

## How the user works

- Show a short plan and wait for an OK before editing files or generating images; fold new asks into a revised plan.
- Work in small steps with a progress line each.
- Stills first: every frame must look good as a still before it moves.
- Write and edit files with the Write and Edit tools, not shell heredocs.
- Do not commit or push unless asked.
