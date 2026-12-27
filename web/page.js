// Builds the page from content.js, maps node names to elements, and passes scroll and pointer to
// the motion module.
import { createEngine } from "gerak";
import {
  createCanvasWriter,
  createDomWriter,
  createFrameClock,
  ready,
  reducedMotion,
  routeWriters,
  scrollValue,
} from "gerak/dom";
import { OPEN, SHUT } from "./bungkus.js";
import { CRUMBS } from "./cabe.js";
import { CLAW_WORKS } from "./capit.js";
import { BAG, CART, CHILLIES, CLOSE, GEROBAK, HEAPS, ITEMS, LINES, MAMPIR, PICK_WORD, PILE, PILED, PINK, PRAISE, RED, REVIEWS, SHOP, STAGE, TITLE, TOTAL, VISIT, WIPED, rupiah } from "./content.js";
import { makeTown, makeVisit } from "./ending.js";
import { RESTS, farOf, lengthOf, placeOf } from "./travel.js";
import { cartNear } from "./gerobak.js";
import { NARROW, layout, lineSize, praiseSize, reviewWidth, rowOf } from "./layout.js";
import { allIn, fileUrl, inTurn, leave, pictureReady, pictureUrl } from "./loading.js";
import { makeMachine, runMachine } from "./mesin.js";
import { motion } from "./motion.js";
import { createOrdering } from "./ordering.js";
import { createPanel } from "./panel.js";
import { followLinks } from "./over/links.js";
import { BUNGKUS_PAGE, HOME, ORDERS_GROUND, isSheet } from "./over/paths.js";
import { createSheets } from "./over/sheets.js";
import { createStack } from "./over/stack.js";
import { saidOf } from "./shared/api.js";
import { busy } from "./shared/dom.js";
import { bag as kept } from "./shared/phone.js";
import { askRunning, onRunning } from "./shared/running.js";
import { QUICK_REST, REST, isPull } from "./touch.js";
import { advance } from "./type.js";
import { makeTicket } from "./unpaid.js";
import { wipe } from "./wipe.js";

const track = document.getElementById("track");
const stage = document.getElementById("stage");
const nodes = new Map();

function make(tag, className, parent, name) {
  const el = document.createElement(tag);
  el.className = className;
  if (name) {
    el.id = name;
    nodes.set(name, el);
  }
  parent.append(el);
  return el;
}

function letters(word, text, name) {
  [...text].forEach((c, j) => {
    const letter = make("span", "letter", word, `${name}-${j}`);
    letter.setAttribute("aria-hidden", "true");
    letter.textContent = c;
  });
}
// What the opening shows, and the bag, which can be opened from the start. The site opens once these are in, and the
// other pictures come after them, in the order of the page.
const OPENING = ["wok", "wok-front", "strainer", "strainer-front", "bag-back-lit", "bag-front-lit", ...ITEMS.flatMap(({ id }) => [id, `${id}-shadow`])];
const first = []; // promises
const later = []; // { name, start, there } of each that waits for its turn; start() begins it, and `there` resolves once it is in
const all = []; // the same, but nothing is taken off this list
function load(img, name, then = () => {}) {
  const start = () => {
    img.src = pictureUrl(name);
    return pictureReady(img).then(() => img.naturalWidth && then());
  };
  if (OPENING.includes(name)) first.push(start());
  else waits(name, start);
}
function waits(name, begin) {
  const job = { name };
  job.there = new Promise((resolve) => (job.start = () => begin().then(resolve)));
  later.push(job);
  all.push(job);
}
// The styles draw these two themselves. Loaded here as well, so that who is on the way to the claw machine can wait for them.
for (const name of ["capit-kabel", "meja"]) {
  waits(name, () => pictureReady(Object.assign(new Image(), { src: fileUrl(`img/${name}.webp`) })));
}
function picture(src, parent, className, name, w, h, x = 0, y = 0) {
  const img = make("img", className, parent, name);
  load(img, src);
  img.alt = "";
  img.draggable = false;
  Object.assign(img.style, { width: `${w}px`, height: `${h}px`, left: `${x}px`, top: `${y}px` });
  return img;
}

// The same, drawn once into a canvas. A phone draws an <img> again in pieces whenever it comes into view, and on
// a fast swipe the small shadow was ready before the food. A canvas is kept whole, so they appear together.
function drawn(src, parent, className, w, h, x, y) {
  const canvas = make("canvas", className, parent);
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, left: `${x}px`, top: `${y}px` });
  const img = new Image();
  const draw = () => {
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d").drawImage(img, 0, 0);
  };
  canvas.addEventListener("contextrestored", draw); // the phone may take a canvas back while the page is away
  load(img, src, draw);
  return canvas;
}

// The opening's page: lime, GORENGAN and two lines of copy.
const buka = make("section", "item", stage, "buka");
make("div", "field", buka).style.background = TITLE.field;
const title = make("h1", "word title", buka);
title.style.color = TITLE.ink;
make("span", "sr", title).textContent = "Gorengan";
letters(title, TITLE.word, "title");
make("span", "mark", buka).textContent = "gorengan.";
const lead = make("div", "lead", buka, "buka-copy");
make("p", "", lead).innerHTML = "Digoreng sedikit-sedikit,<br>dari sore sampai habis.";
make("p", "hint", lead).textContent = "Gulir, kita angkat.";

ITEMS.forEach((it, i) => {
  const box = make("section", "item", stage, `item-${it.id}`);
  box.setAttribute("aria-label", it.label);
  if (it.text) box.style.color = it.text;
  make("div", i ? "field is-round" : "field is-rising", box, `field-${it.id}`).style.background = it.field;
  const word = make("h2", "word", box);
  word.style.color = it.ink;
  make("span", "sr", word).textContent = it.label;
  letters(word, it.word, `letter-${it.id}`);
  const mark = make("span", "mark", box, `mark-${it.id}`);
  mark.textContent = "gorengan.";
  mark.setAttribute("aria-hidden", "true");
  const copy = make("div", "copy", box, `copy-${it.id}`);
  make("p", "story", copy).textContent = it.story;
  const price = make("p", "price", copy);
  price.textContent = rupiah(it.price);
  make("small", "", price).textContent = "per potong";
});

// The wok, back to front: the wok itself, the bubbles on its oil, then on one plate the strainer
// and the food (above every colour and word; see `z` in opening.js), and the wok's near rim.
const WOK = { w: 1180, x: 130, y: -118 };
const wok = make("div", "rest", stage, "wok");
picture("wok", wok, "", null, WOK.w, WOK.w * 0.485, WOK.x, WOK.y);
const oil = make("canvas", "", wok);
Object.assign(oil.style, { width: "1180px", height: "460px", left: `${WOK.x}px`, top: "-40px" });
const plate = make("div", "plate", stage, "kitchen");
const strainerParts = (name) => picture(name, make("div", "rest", plate, name), "", null, 680, 566.7, -212.5, -374.6);
const strainer = strainerParts("strainer");
strainerParts("strainer-front");
picture("wok-front", make("div", "rest", stage, "wok-front"), "", null, WOK.w, WOK.w * 0.248, WOK.x, WOK.y + WOK.w * (0.485 - 0.248));

const foods = ITEMS.map((it) => {
  const food = make("div", "food", plate, `food-${it.id}`);
  // The shadow's picture has 120 px of blur room on each side of a 640 px cut-out.
  const room = (240 / 640) * Math.max(it.w, it.h);
  const inner = make("div", "drift", food, `drift-food-${it.id}`);
  const place = (src, name, w, h) => drawn(src, inner, name, w, h, -w / 2, -h / 2);
  place(`${it.id}-shadow`, "shadow", it.w + room, it.h + room);
  place(it.id, "picture", it.w, it.h);
  return food;
});

// The chilli section lies over the menu, food and all.
const cabe = make("section", "item over", stage, "cabe");
make("div", "field is-round", cabe, "field-cabe").style.background = RED.field;
const satu = make("h2", "satu", cabe);
make("span", "sr", satu).textContent = "Satu gigit, satu cabe.";
LINES.forEach((line, k) => {
  const box = make("span", "word line", satu);
  box.style.color = line.ink;
  letters(box, line.text, `line-${k}`);
});
make("p", "beside", cabe, "copy-cabe").textContent = RED.copy;
const mark = (parent, name) => {
  const el = make("span", "mark", parent, name);
  el.textContent = "gorengan.";
  el.setAttribute("aria-hidden", "true");
};
mark(cabe, "mark-cabe");
const chillies = CHILLIES.map((c, k) => {
  const el = make("div", "point chili", cabe, `chili-${k}`);
  // Its shadow is in the picture, which has 100 px of room for it all round.
  const z = c.w / 480;
  const high = (c.w * 0.19) / z;
  picture(`rawit-${c.img}-lit`, make("div", "drift", el, `drift-chili-${k}`), "", null, 680 * z, (high + 200) * z, -340 * z, -(high / 2 + 100) * z);
  return el;
});

// The pile: pink, the strip of pasar malam, AMBIL, BIKIN NAGIH, the cart's inside, the back heaps, the front heaps.
const pile = make("section", "item over", stage, "pile");
make("div", "field is-rising", pile, "field-pile").style.background = PINK;
const pasar = make("img", "", make("div", "market", make("div", "strip", pile, "strip"), "market"));
load(pasar, "market");
pasar.alt = "";
const pick = make("h2", "word", pile);
pick.style.color = PICK_WORD.ink;
make("span", "sr", pick).textContent = "Ambil sendiri dari tumpukan";
letters(pick, PICK_WORD.text, "pick");
// The big word behind the cart.
const praise = make("section", "item", pile, "praise");
const nagih = make("h2", "word", praise);
nagih.style.color = PRAISE.ink;
make("span", "sr", nagih).textContent = "Bikin nagih";
letters(nagih, PRAISE.word, "praise");
// The ending's yellow, its word and the map come in behind the cart.
const { word: mampirWord } = makeTown({ make, letters, parent: pile, onLoad: (img, src) => waits(src, () => ((img.src = fileUrl(src)), pictureReady(img))) });
mark(pile, "mark-pile");
// The cart's inside, behind the heaps, and its shadow on the floor.
const [x0, y0, x1, y1] = CART.inside;
const inside = make("div", "point cart", pile, "cart-back");
make("div", "ground", inside);
picture("cart-inside", inside, "", null, x1 - x0, y1 - y0, x0 - CART.middle, y0 - CART.counter);
make("div", "shelf", inside);
const heaps = HEAPS.map((heap) => {
  const el = make("div", heap.front ? "point heap is-front" : "point heap", pile, `heap-${heap.id}`);
  picture(`heap-${heap.id}`, el, "", null, heap.w, heap.w * heap.tall, -heap.w / 2, -heap.w * heap.tall);
  return el;
});

// The bakwan of the chilli section falls onto its heap, so it lies above both.
const bite = make("div", "point", make("div", "plate", stage), "bite");
const biteIn = make("div", "drift", bite, "drift-bite");
drawn("bakwan-shadow", biteIn, "shadow", 400 + 150, 390 + 150, -275, -270);
drawn("bakwan", biteIn, "picture", 400, 390, -200, -195);
for (let k = 0; k < CRUMBS; k++) make("i", "point crumb", bite.parentElement, `crumb-${k}`);

// The price tags stand in front of the heaps, and of that bakwan.
const prices = make("section", "item over", stage);
prices.setAttribute("aria-label", "Harga");
const tags = HEAPS.map((heap, i) => {
  const el = make("div", "point tag", prices, `tag-${heap.id}`);
  const button = make("button", "", el);
  button.type = "button";
  button.style.background = heap.paper;
  button.setAttribute("aria-label", `Ambil satu ${ITEMS[i].label.toLowerCase()}, ${rupiah(ITEMS[i].price)} rupiah`);
  make("span", "", button).textContent = ITEMS[i].label;
  make("b", "", button).textContent = rupiah(ITEMS[i].price);
  return button;
});

const machine = makeMachine({ make, picture, stage });

// The cart stands in front of the pile, and of the bakwan on it.
const cart = make("div", "point cart", make("section", "item over", stage, "gerobak"), "cart");
picture("cart-front", cart, "", null, CART.w, CART.h, -CART.middle, -CART.counter);
make("div", "lamp", cart); // the light on what is inside
make("div", "well", cart); // what is seen between the spokes, over the still wheel of the picture
picture("wheel", make("div", "point axle", cart, "wheel"), "", null, 344, 344, -172, -172);

// The reviews scroll by in front of the cart and behind the bag.
const cards = make("section", "item over", stage, "ulasan");
cards.setAttribute("aria-label", "Kata pelanggan");
REVIEWS.forEach((r, k) => {
  const card = make("figure", "review", make("div", "point", cards, `review-${k}`));
  card.style.background = r.paper;
  const stars = make("div", "stars", card);
  stars.textContent = "★★★★★";
  stars.setAttribute("role", "img");
  stars.setAttribute("aria-label", "Lima bintang");
  make("blockquote", "", card).textContent = `“${r.quote}”`;
  make("figcaption", "", card).textContent = r.name;
});

// The ending, in front of the cart. What its buttons do is further down.
const visit = makeVisit({ make, letters, stage, on: { pick: () => toPile(), open: () => openBag(true), turns: (half) => input.turnSign(half) } });

// Bungkus: its lime and its word, over all of the above; then the bag, and over that the rest of it.
const ground = make("section", "item over ground-floor", stage);
const lime = make("div", "field is-round", ground, "field-bungkus");
lime.style.background = CLOSE.field;
const close = make("div", "word title", ground);
close.style.color = CLOSE.ink;
letters(close, CLOSE.text, "close");

// The bag, back to front: its back, the pieces in it, its front with the total. A flying piece is
// above them all until it drops in.
const room = make("div", "plate bags", stage, "bags");
const bagPart = (name, src) => {
  const el = make("div", "point bag", room, name);
  // The picture has 110 px of room all round for its shadow.
  picture(src, el, "", null, 1120 * BAG.scale, 1220 * BAG.scale, -580 * BAG.scale, -1045 * BAG.scale);
  return el;
};
make("div", "point disc", room, "disc"); // the white disc behind it
bagPart("bag", "bag-back-lit");
const bagFront = bagPart("bag-front", "bag-front-lit");
const hit = make("button", "hit", bagFront); // the bag itself, to tap or to drop a piece on
hit.type = "button";
const label = make("div", "label", bagFront);
label.setAttribute("aria-hidden", "true"); // the button says it
// The panel's X.
const shut = make("button", "shut", stage, "shut");
shut.type = "button";
shut.setAttribute("aria-label", "Tutup");
shut.inert = true;
// The rest of Bungkus: the shop's details, the ticket of an unpaid order, the list, the buttons.
const end = make("section", "item over end", stage, "bungkus");
make("h2", "sr", end).textContent = "Bungkus";
mark(end, "mark-bungkus");
const shop = make("dl", "shop", end, "shop");
make("dt", "", shop).textContent = "Mangkal di";
make("dd", "", shop).textContent = SHOP.address;
make("dt", "", shop).textContent = "Buka";
make("dd", "", shop).textContent = SHOP.hours;
const receipt = make("div", "receipt", end, "receipt");
const tellTicket = makeTicket({ make, parent: receipt, onChange: (shown) => stage.classList.toggle("has-ticket", shown) });
const rows = make("ul", "", receipt);
const more = make("a", "more", receipt); // under the list, back to the pile
more.href = "#pile";
const sum = make("p", "sum", receipt);
const order = make("button", "order", receipt);
order.type = "button";
const top = make("a", "home", stage); // over the shop's name, which every section has in its own colour
top.href = "#buka";
top.setAttribute("aria-label", "Gorengan, kembali ke atas");
const panel = createPanel({
  shut,
  parts: [lime, receipt, shop],
  isTop: () => over.top() === BUNGKUS_PAGE,
  on: {
    leave: () => over.close(),
    slide,
    place,
    push: (share) => {
      if (share) cover(false);
      input.pushPanel(share);
    },
  },
});
const news = make("p", "sr", stage);
news.setAttribute("aria-live", "polite");

let unit = 1;
let height = 900;
let side = 0; // the room left and right of the middle 1440; less than 0 on a phone
let spread = 0;
let below = 0;
let slow = false; // a phone: the page is scrolled further for the same way (travel.js)
const probe = make("div", "probe", document.body); // as tall as what is seen now, with the browser's bars or without
const lowProbe = make("div", "probe is-low", document.body); // as tall as what is seen with all its bars showing
let open = 0; // how much of `below` is on screen now: 0 while the browser's bars show, all of it when they are gone
let range = 1; // how many px the page scrolls from start to end
let measured = "";
let now = 0; // how far the page is scrolled
const set = (word, { size, top }) => {
  word.style.fontSize = `${size}px`;
  word.style.setProperty("--top", `${top}px`);
};
function place(inPanel) {
  stage.classList.toggle("has-panel", inPanel);
}
// A swipe on a phone stops at each gorengan. A stop taller than the screen can be scrolled freely, so the
// first reaches back over the whole opening, and the last on to the end of the page.
const stopAt = (from, to) => Object.assign(make("i", "stop", track).style, { top: `${from}vh`, height: `${to - from + 100}vh` });
const rests = RESTS.map((v) => farOf(v, true));
stopAt(0, rests[0]);
for (const far of rests) stopAt(far, far);
stopAt(rests.at(-1), lengthOf(true) + 200); // past the end, so that a hard swipe rests there too
// A phone's page is laid out once, for the height with the browser's bars showing, and every colour and
// everything that waits below the screen reaches `below` further. So nothing changes when a bar slides away.
// Returns whether there was anything to do.
function measure() {
  const { clientWidth } = document.documentElement;
  const low = lowProbe.clientHeight;
  const narrow = clientWidth / low < NARROW.shape;
  const tall = narrow ? low : probe.clientHeight;
  const full = stage.parentElement.clientHeight;
  const shape = `${clientWidth} ${tall} ${full}`;
  if (shape === measured) return false;
  measured = shape;
  unit = narrow ? Math.min(clientWidth / NARROW.w, tall / NARROW.low) : Math.min(clientWidth / STAGE.w, tall / STAGE.low);
  side = (clientWidth / unit - STAGE.w) / 2;
  spread = Math.min(side, STAGE.spread);
  height = tall / unit;
  below = narrow ? Math.max(0, full - tall) / unit : 0;
  stage.classList.toggle("is-narrow", narrow);
  slow = narrow;
  document.documentElement.classList.toggle("is-phone", slow);
  track.style.height = `${100 + lengthOf(slow)}vh`;
  range = (full * lengthOf(slow)) / 100;
  // The words' sizes and places for this shape.
  const L = layout(height, spread);
  stage.style.setProperty("--rest", String(L.food));
  set(title, L.title);
  ITEMS.forEach((it, i) => set(nodes.get(`letter-${it.id}-0`).parentElement, L.words[i]));
  LINES.forEach((line, k) => set(nodes.get(`line-${k}-0`).parentElement, { size: lineSize(k, height, spread), top: 0 }));
  set(nagih, { size: praiseSize(height, spread), top: 0 });
  stage.style.setProperty("--review", String(reviewWidth(spread)));
  stage.style.setProperty("--strip-top", String(L.strip.top));
  stage.style.setProperty("--strip-bottom", String(L.strip.bottom));
  set(pick, L.pick);
  set(close, L.close);
  set(mampirWord, L.visit);
  set(visit.times, { size: L.column.hours.size, top: 0 });
  stage.style.setProperty("--town-top", String(L.town.top));
  stage.style.setProperty("--town-tall", String(L.town.bottom - L.town.top));
  stage.style.setProperty("--town-left", String(L.town.left));
  stage.style.setProperty("--tight", String(L.tight ?? 0));
  HEAPS.forEach((heap, i) => (heaps[i].style.zIndex = rowOf(heap, spread)));
  machine.fit(L.machine, cartNear({ h: height, e: spread, s: side }));
  stage.style.setProperty("--u", String(unit));
  stage.style.setProperty("--h", String(height));
  stage.style.setProperty("--b", String(below));
  stage.style.setProperty("--s", String(side));
  stage.style.setProperty("--e", String(spread));
  // The menu is as large as on the other pages, so it is no part of the stage.
  stage.parentElement.style.setProperty("--u", String(unit));
  return true;
}
measure();
// What stands at the page's bottom edge goes along with it, and what stands in the middle half as far: only
// shifted, so the page is not laid out again. styles.css and motion.js ease it.
const MIDDLE = 0.5;
const followers = new Map([
  ...[...stage.querySelectorAll(".lead p, .copy, .beside, .receipt, .shop, .visit")].map((el) => [el, 1]),
  ...[...stage.querySelectorAll(".item:not(.over) > .word, .rest, .food, .strip")].map((el) => [el, MIDDLE]),
]);
let pushed = 0; // units that Bungkus has pushed the parts of the page by (pushUnder)
// Both ways of an element that may go both.
const shift = (el, by) => (el.style.translate = by || followers.has(el) ? `${by}px ${open * (followers.get(el) ?? 0)}px` : "");
function followBar() {
  const screen = window.visualViewport;
  if (screen && screen.scale !== 1) return; // zoomed in with two fingers
  const seen = (screen?.height ?? probe.clientHeight) / unit;
  const to = Math.max(0, Math.min(below, seen - height));
  if (Math.abs(to - open) < 0.5) return;
  open = to;
  for (const el of followers.keys()) shift(el, el.parentElement === stage ? pushed : 0);
  input.bar(open);
}
addEventListener("resize", () => {
  refit();
  followBar();
});
window.visualViewport?.addEventListener("resize", followBar);
function refit() {
  const [was, v] = [slow, now];
  if (!measure()) return; // only a browser's bar came or went
  input.room(height, side, below);
  // Turned on its side, or back: stay at the same place in the story.
  if (slow !== was) scrollTo({ top: topOf(v), behavior: "instant" });
}

// Bubbles are drawn, not elements: a rim of light, and a glint at the top left.
const bubbles = createCanvasWriter({
  canvas: oil,
  draw: (c) => {
    c.arc(0, 0, 11, 0, 7);
    c.fillStyle = "rgba(255, 214, 120, 0.22)";
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "rgba(255, 236, 190, 0.75)";
    c.stroke();
    c.beginPath();
    c.arc(-4, -4, 2.4, 0, 7);
    c.fillStyle = "rgba(255, 255, 255, 0.9)";
    c.fill();
  },
});
const onOil = {
  ...bubbles,
  write: (node, pose) => bubbles.write(node, { ...pose, x: pose.x - WOK.x, y: pose.y + 40 }),
};
// Every new letter width makes the browser set and draw that letter again, which phones feel most. So the
// width moves in steps, and a sideways stretch of a few percent makes up the difference.
const WDTH_STEP = 8;
const dom = createDomWriter();
// The cart and the market would all have to be read and drawn in the frame they appear. So once the page rests at the
// pile they are drawn ahead for a moment, too faint to see. At opacity 0 they then cost nothing in a frame, and their
// `will-change: opacity` makes the browser keep the drawings, until `none` lets them go.
const market = new Map(["cart", "cart-back", "strip"].map((id) => [nodes.get(id), false])); // with whether each is seen
let unseen = "none"; // how those that are not seen are drawn
let rest = 0;
function drawUnseen(how) {
  unseen = how;
  for (const [node, seen] of market) if (!seen) dom.drawing(node, how);
}
function tendMarket(wait = 200) {
  if (now < PILE || now > MAMPIR || panel.isOpen()) {
    clearTimeout(rest);
    drawUnseen("none");
  } else if (now < GEROBAK && unseen === "none") {
    clearTimeout(rest);
    rest = setTimeout(() => {
      drawUnseen("ahead");
      rest = setTimeout(drawUnseen, 250, "auto");
    }, wait);
  }
}
// The menu's stripes are written in the color of the small text on the ground under them: that of the topmost one that has
// reached their corner. The first is always there.
const SMALL = { paper: true, ink: false }; // whether that is light
const grounds = new Map([
  [buka.querySelector(".field"), { light: SMALL.ink, there: true }],
  ...ITEMS.map((it) => [nodes.get(`field-${it.id}`), { light: !it.text, there: false }]),
  [nodes.get("field-cabe"), { light: SMALL.paper, there: false }],
  ...["field-pile", "field-mampir", "field-bungkus"].map((name) => [nodes.get(name), { light: SMALL.ink, there: false }]),
]);
let nav = null; // the menu, once it is there
const tone = () => nav?.el.classList.toggle("is-light", [...grounds.values()].findLast((its) => its.there).light);
// How far a round edge is behind its foremost point, `off` from its middle (see .field in styles.css).
const behind = (r, off) => r * (1 - Math.sqrt(1 - Math.min(1, off / 2200) ** 2));
function underMenu(node, { x, rise }) {
  const [cx, cy] = [1440 + side - 66, slow ? 72 : 54]; // where the stripes are
  const tall = height + below;
  const there = rise === undefined ? x + behind(2600, tall / 2 - cy) < cx : tall + 20 - rise * (tall + 330) + behind(2200, cx - 720) < cy;
  const its = grounds.get(node);
  if (its.there === there) return;
  its.there = there;
  tone();
}
// All that lies under the lime of Bungkus, which pushes it out to the left. `x` is the lime's foremost point: the page stays
// behind the ends of its round edge, so that no gap opens there.
const under = [...stage.children].filter((part) => !part.matches(".ground-floor, .bags, .end, .shut, .home, .sr"));
function pushUnder(x) {
  const room = x + behind(2600, (height + below) / 2) - (1440 + side);
  const by = Math.max(-1440 - 2 * side, Math.min(0, room));
  if (by === pushed) return;
  pushed = by;
  stage.classList.toggle("is-pushed", by < 0);
  for (const part of under) shift(part, by);
}
const onPage = {
  ...dom,
  write: (node, pose) => {
    // What cannot be seen takes no taps, and is not kept drawn.
    if (market.has(node)) {
      market.set(node, pose.opacity > 0);
      dom.drawing(node, pose.opacity > 0 ? "auto" : unseen);
    } else if (pose.opacity !== undefined) node.classList.toggle("is-unseen", pose.opacity === 0);
    if (grounds.has(node)) underMenu(node, pose);
    // The lime of Bungkus and its word wait beside the screen.
    if (node === lime) {
      ground.style.visibility = pose.x < 1500 + side - 1 ? "" : "hidden";
      pushUnder(pose.x);
    }
    if (pose.bite !== undefined) node.classList.toggle("is-bitten", pose.bite > 0);
    if (pose.wdth === undefined) return dom.write(node, pose);
    const wdth = Math.round(pose.wdth / WDTH_STEP) * WDTH_STEP;
    const size = parseFloat(node.parentElement.style.fontSize);
    const [is, should] = [advance(node.textContent, wdth, size), advance(node.textContent, pose.wdth, size)];
    dom.write(node, { ...pose, wdth, x: pose.x + (should - is) / 2, scaleX: should / is });
  },
};
const engine = createEngine({
  clock: createFrameClock(),
  writer: routeWriters((node) => node instanceof Element, onPage, onOil),
});
const input = motion({
  engine,
  touch: matchMedia("(pointer: coarse)").matches,
  // Helpers such as the driver are not on the page.
  node: (name) => nodes.get(name) ?? (name.startsWith("bubble") ? { name } : document.createElement("i")),
});
if (reducedMotion()) input.calm(true);
input.room(height, side, below);
followBar();

let cut = false; // the next scroll happens behind a color: the scene need not ease after it
const scroll = scrollValue(engine, { section: track, span: "pin" });
let scrolledAt = -Infinity;
addEventListener("scroll", () => (scrolledAt = performance.now()), { passive: true });
const gliding = () => performance.now() - scrolledAt < 100; // a finger that lands now only stops the page
// What lies over the story: Bungkus, which is its own panel, and the order pages in their sheets.
const over = createStack({
  base: HOME,
  shows: (path) => path === BUNGKUS_PAGE || isSheet(path),
  first: BUNGKUS_PAGE,
  show: lay,
});
const sheets = createSheets(stage.parentElement, {
  calm: reducedMotion(),
  below: () => (nav ? [stage, nav.knob] : [stage]),
  on: {
    leave: () => over.close(),
    go: over.go,
    cover: (on) => {
      if (on) refill(); // an order may have taken what was in it
      if (!panel.isOpen()) cover(on);
    },
  },
});
let pickable = true; // the page is at the pile (tendPile)
let crane = null; // the claw machine at work (useCrane)
scroll.onChange(() => {
  // Its own share counts from the height seen now, so it would jump a little when a phone's bar comes or goes.
  const v = placeOf(Math.min(1, Math.max(0, scrollY / range)) * lengthOf(slow), slow);
  input.scroll(v, cut);
  now = v;
  tendMarket();
  stage.classList.toggle("at-pile", v > PILE + 40);
  tendReach();
});
// What is not on screen is out of reach, also for the keyboard. Bungkus covers all but itself.
function tendReach() {
  const open = panel.isOpen();
  pile.inert = prices.inert = open || now < PILE + 40;
  visit.section.inert = open || now < WIPED;
  end.inert = !open;
  hit.inert = top.inert = open;
  shut.inert = !open;
  tendPile();
}
// Gorengan are picked only where the pile is the scene. Later the same heaps lie in the cart, and there a touch on them is
// like one beside them: it scrolls.
function tendPile() {
  const [from, to] = CLAW_WORKS;
  const can = now >= from && now <= to && !panel.isOpen();
  if (can === pickable) return;
  pickable = can;
  for (const el of [...heaps, ...tags]) el.inert = !can;
  if (can) return;
  pile.classList.remove("can-pick");
  crane?.finish();
}
const topOf = (v) => (range * farOf(v, slow)) / lengthOf(slow);
// The menu of another page sent the visitor to a part of the story: the page opens there, and forgets that it was asked to.
const sent = { "#ke-ambil": PILED, "#ke-mampir": TOTAL }[location.hash];
if (sent) {
  history.replaceState(null, "", location.pathname + location.search);
  scrollTo({ top: topOf(sent), behavior: "instant" });
}
const go = (v) => scrollTo({ top: topOf(v), behavior: reducedMotion() ? "auto" : "smooth" });
const UNCOVER = 1100; // ms
const toPile = (e) => {
  e?.preventDefault();
  if (Math.abs(now - PILED) <= 60) return openBag(false);
  if (!panel.isOpen() || reducedMotion()) {
    openBag(false);
    return go(PILED);
  }
  // Bungkus covers the screen: the page goes to the pile under it, and then it slides away.
  requestAnimationFrame(() => {
    scrollTo({ top: topOf(PILED), behavior: "instant" });
    requestAnimationFrame(() => requestAnimationFrame(() => over.close(UNCOVER)));
  });
};
top.addEventListener("click", (e) => {
  e.preventDefault();
  go(0);
});
more.addEventListener("click", toPile);
order.addEventListener("click", (e) => (inBag.length ? busy(order, send) : toPile(e)));
// The bag becomes an order, and the page of that order takes over.
async function send() {
  order.textContent = "Sebentar...";
  try {
    const page = await placeOrder(bagItems());
    kept.empty();
    over.open(page);
  } catch (error) {
    order.textContent = "Belum terkirim. Coba lagi";
    news.textContent = saidOf(error);
  }
}

// Drag a piece, or tap it. The point it was picked up by stays under the pointer. `restY` is where
// the motion module counts the piece's y from. On a phone a finger that rests on the piece picks it up; where
// `pulls()` says so it needs less rest, and a quick pull sideways does it too. Any other swipe scrolls.
// Returns what picks it up from elsewhere, for a pointerdown event there.
function draggable(food, restY, on, pulls = () => false) {
  const picture = food.querySelector(".picture");
  let held = null;
  let wait;
  const at = (e) => ({ x: e.clientX / unit - side, y: e.clientY / unit - restY() });
  const down = (e) => {
    if (e.button !== 0) return;
    if (e.pointerType === "touch" && gliding()) return;
    const box = food.getBoundingClientRect(); // a point: the piece's centre
    const p = at(e);
    held = { dx: box.left / unit - side - p.x, dy: box.top / unit - restY() - p.y, x0: e.clientX, y0: e.clientY, moved: false, free: e.pointerType !== "touch" };
    picture.setPointerCapture(e.pointerId);
    if (!held.free)
      wait = setTimeout(() => {
        if (!held) return;
        held.free = held.rested = true;
        food.classList.add("is-held");
        on.hold(p.x + held.dx, p.y + held.dy);
      }, pulls() ? QUICK_REST : REST);
  };
  picture.addEventListener("pointerdown", down);
  picture.addEventListener("pointermove", (e) => {
    if (!held) return;
    if (!held.free) {
      const [dx, dy] = [e.clientX - held.x0, e.clientY - held.y0];
      if (Math.hypot(dx, dy) <= 8) return;
      clearTimeout(wait);
      // The first move decides, before the browser starts to scroll.
      if (held.scrolls || !pulls() || !isPull(dx, dy)) {
        held.scrolls = true;
        return;
      }
      held.free = true;
    }
    if (!held.moved && Math.hypot(e.clientX - held.x0, e.clientY - held.y0) < 5) return;
    held.moved = true;
    food.classList.add("is-held");
    const p = at(e);
    on.hold(p.x + held.dx, p.y + held.dy);
  });
  const keep = (e) => held?.free && e.cancelable && e.preventDefault(); // the page stays where it is
  picture.addEventListener("touchmove", keep, { passive: false });
  picture.addEventListener("contextmenu", (e) => held && e.preventDefault());
  const end = (e) => {
    clearTimeout(wait);
    if (!held) return;
    if (held.moved || held.rested) on.drop();
    if (held.moved || held.scrolls) {
      // It was dragged, or the page was.
    } else if (e.type === "pointerup") on.poke(Math.max(-1, Math.min(1, -held.dx / 200)));
    held = null;
    food.classList.remove("is-held");
  };
  picture.addEventListener("pointerup", end);
  picture.addEventListener("pointercancel", end);
  return { down, keep };
}
const inWok = () => now < 200;
const grips = foods.map((food, i) =>
  draggable(
    food,
    () => layout(height, spread).food + open * MIDDLE,
    {
      hold: (x, y) => input.hold(i, x, y),
      drop: () => input.drop(i),
      poke: (side) => input.poke(i, side),
    },
    inWok, // in the menu a piece fills most of a phone, so there a swipe over it always scrolls
  ),
);
// The strainer's picture is a large see-through square, and it lies over the pieces that still fry. So a pointer
// that lands on it takes the piece seen there, if there is one; elsewhere a tap shakes the strainer.
function foodUnder(e) {
  let best;
  let least = 1;
  foods.forEach((food, i) => {
    const box = food.querySelector(".picture").getBoundingClientRect();
    const dx = (e.clientX - box.left - box.width / 2) / (box.width * 0.46);
    const dy = (e.clientY - box.top - box.height / 2) / (box.height * 0.46);
    if (Math.hypot(dx, dy) < least) [best, least] = [i, Math.hypot(dx, dy)];
  });
  return best;
}
strainer.addEventListener("pointerdown", (e) => grips[foodUnder(e)]?.down(e));
strainer.addEventListener("touchmove", (e) => grips.forEach((grip) => grip.keep(e)), { passive: false });
strainer.addEventListener("contextmenu", (e) => foodUnder(e) !== undefined && e.preventDefault());
strainer.addEventListener("click", (e) => foodUnder(e) === undefined && input.shake());
draggable(bite, () => 0, { hold: input.holdBite, drop: input.dropBite, poke: input.pokeBite });
// The sign swings away from a tap, and along with a finger or the cursor that brushes past it.
let brushed = null;
visit.sign.addEventListener("pointerenter", ({ clientX }) => (brushed = clientX));
visit.sign.addEventListener("pointermove", ({ clientX }) => {
  if (brushed === null || Math.abs(clientX - brushed) < 16) return;
  input.swing(clientX > brushed ? -190 : 190);
  brushed = null;
});
visit.sign.addEventListener("click", ({ clientX }) => {
  const box = visit.sign.getBoundingClientRect();
  input.swing(clientX < box.left + box.width / 2 ? -150 : 150);
});
// The food is alive: it drifts softly after the cursor wherever that is, after a finger while it swipes, and as a phone is
// tilted or shaken. A browser tells of the last only on https (or localhost), and some never do.
const lookAt = (x, y, quick) => now < PILE + 96 && input.lookAt(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)), quick);
const lookTo = (p) => lookAt((2 * p.clientX) / innerWidth - 1, (2 * p.clientY) / innerHeight - 1);
addEventListener("pointermove", (e) => e.pointerType !== "touch" && lookTo(e));
addEventListener("touchmove", (e) => lookTo(e.touches[0]), { passive: true });
for (const over of ["touchend", "touchcancel"]) addEventListener(over, () => input.lookAt(0, 0), { passive: true });
let level; // how the phone is usually held: it follows slowly
let last = [0, 0];
addEventListener("devicemotion", ({ accelerationIncludingGravity: a }) => {
  if (a?.x == null) return;
  level = level ? [level[0] + (a.x - level[0]) * 0.02, level[1] + (a.y - level[1]) * 0.02] : [a.x, a.y];
  const to = [(level[0] - a.x) / 4, (a.y - level[1]) / 4]; // 4 m/s2, or some 25 degrees, is all the way
  if (Math.hypot(to[0] - last[0], to[1] - last[1]) < 0.06) return; // a hand is never quite still
  last = to;
  lookAt(...to, true);
});
chillies.forEach((el, k) =>
  el.addEventListener("click", (e) => input.flick(k, e.clientX > el.getBoundingClientRect().left + el.querySelector("img").getBoundingClientRect().width / 2 ? -1 : 1)),
);

// Picking. What is in the bag, oldest first: { name, i }.
const inBag = [];
let made = 0;
const placeOrder = createOrdering();
const bagItems = () => Object.fromEntries(ITEMS.map(({ id }, i) => [id, inBag.filter((p) => p.i === i).length]).filter(([, n]) => n));
const priceOf = (i) => ITEMS[i].price;
more.textContent = "+ Ambil gorengan lagi";
function tell(message = "") {
  const total = inBag.reduce((sum, p) => sum + priceOf(p.i), 0);
  label.replaceChildren();
  label.dataset.n = inBag.length;
  make("span", "", label).textContent = inBag.length ? `${inBag.length} potong` : "Masih kosong";
  make("b", "", label).textContent = inBag.length ? rupiah(total) : "Ambil dulu";
  hit.setAttribute("aria-label", inBag.length ? `Buka kantong, ${inBag.length} potong` : "Buka kantong, masih kosong");
  // The list, one line for each kind, in menu order.
  const kinds = ITEMS.map((it, i) => ({ it, n: inBag.filter((p) => p.i === i).length, i })).filter((k) => k.n);
  rows.replaceChildren();
  // A tap on a line shows its gorengan; its X takes one out.
  for (const { it, n, i } of kinds) {
    const line = make("li", "", rows);
    const row = make("button", "row", line);
    row.type = "button";
    row.setAttribute("aria-label", `${n} ${it.label.toLowerCase()}, ${rupiah(n * priceOf(i))} rupiah. Lihat`);
    const icon = make("img", "", row);
    icon.src = pictureUrl(`${it.id}-1`);
    icon.alt = "";
    make("span", "", row).textContent = `${it.label} ×${n}`;
    make("span", "", row).textContent = rupiah(n * priceOf(i));
    row.addEventListener("click", () => show(i));
    const out = make("button", "out", line);
    out.type = "button";
    out.dataset.kind = i;
    out.setAttribute("aria-label", `Keluarkan satu ${it.label.toLowerCase()}`);
    out.addEventListener("click", () => takeOut(i));
  }
  sum.replaceChildren();
  make("span", "", sum).textContent = kinds.length ? "Total" : "Kantongnya masih kosong.";
  if (kinds.length) make("b", "", sum).textContent = rupiah(total);
  more.hidden = !kinds.length;
  order.textContent = kinds.length ? "Pesan" : "Ambil gorengan dulu";
  visit.tell({ pieces: inBag.length });
  kept.keep(bagItems());
  if (message) news.textContent = `${message} ${inBag.length} potong, ${rupiah(total)} rupiah.`;
}

// Where a heap is seen now: its middle, and its size (1 at the pile, small in the cart).
// Where a place on the screen is on the page, in units, and back: also while the menu or another page pushes it aside.
const across = (px) => (px - stage.getBoundingClientRect().left) / unit - pushed;
const onScreen = (x) => (x + pushed) * unit + stage.getBoundingClientRect().left;
function heapSeen(i) {
  const box = heaps[i].firstChild.getBoundingClientRect();
  const k = Math.min(1, box.width / unit / HEAPS[i].w);
  return [across(box.left + box.width / 2), (box.top + box.height * 0.6) / unit, k];
}
function piece(i, look, parent) {
  const name = `ambil-${made++}`;
  const el = make("div", "point ambil", parent, name);
  const img = make("img", "", el);
  img.src = pictureUrl(look);
  img.alt = "";
  img.draggable = false;
  img.style.cssText = "transform: translate(-50%, -50%) rotate(calc(var(--turn, 0) * 1deg)); width: auto; height: auto; zoom: 0.66";
  return name;
}
function take(i, x, y) {
  const look = `${HEAPS[i].id}-${1 + (made % 3)}`;
  const name = piece(i, look, room);
  input.take(name, i, x, y, heapSeen(i)[2]);
  return { name, i, look };
}
function forget({ name }, after) {
  setTimeout(() => {
    input.forget(name);
    nodes.delete(name);
  }, after);
}
function toBag(p) {
  input.bag(p.name);
  inBag.push(p);
  // Pieces this deep are out of sight behind the bag's front.
  const deep = inBag.length - 9;
  if (deep >= 0 && !inBag[deep].buried) {
    inBag[deep].buried = true;
    forget(inBag[deep], 1500);
  }
  tell(`${ITEMS[p.i].label} masuk kantong.`);
}
// Pieces that lie too deep are not drawn. This draws one again, at its own place among the others.
function dig(p) {
  if (!p.buried) return;
  const at = inBag.indexOf(p);
  p.buried = false;
  p.name = piece(p.i, p.look, room);
  const above = inBag.slice(at + 1).find((q) => !q.buried);
  if (above) room.insertBefore(nodes.get(p.name), nodes.get(above.name));
  input.nest(p.name, p.i, inBag.length - 1 - at);
}
// Puts in the bag what the phone remembers, without a show: when the page opens, or is come back to from an order.
function refill() {
  const items = kept.items();
  if (made && JSON.stringify(items) === JSON.stringify(bagItems())) return;
  for (const p of inBag.splice(0)) if (!p.buried) forget(p, 0);
  ITEMS.forEach(({ id }, i) => {
    for (let n = items[id] ?? 0; n > 0; n--) inBag.push({ i, look: `${id}-${1 + (n % 3)}`, buried: true });
  });
  input.filled(inBag.length);
  inBag.slice(-9).forEach(dig);
  tell();
}
refill();
addEventListener("pageshow", ({ persisted }) => persisted && refill());
const lastOf = (i) => inBag.findLast((p) => p.i === i);
// A tap on a line of the list: the last piece of that kind jumps out of the bag, comes close, and drops back in.
const SHOWN = 1250; // ms
let shown = null;
let showing = 0;
function hide() {
  clearTimeout(showing);
  if (shown) input.show(shown.name, false);
  shown = null;
}
function show(i) {
  const p = lastOf(i);
  if (p === shown) return;
  hide();
  dig(p);
  shown = p;
  input.show(p.name, true);
  showing = setTimeout(hide, SHOWN);
}
// The last piece of kind `i` that went in jumps out of the bag and is gone.
function takeOut(i) {
  const p = lastOf(i);
  if (p === shown) {
    clearTimeout(showing);
    shown = null;
  }
  dig(p);
  inBag.splice(inBag.indexOf(p), 1);
  input.leave(p.name);
  forget(p, 1100);
  // With less on them, pieces from deeper down come into sight again.
  inBag.slice(-9).forEach(dig);
  tell(`${ITEMS[i].label} dikeluarkan.`);
  // The list is written anew: the keyboard stays on the same line, or on what is left.
  (rows.querySelector(`[data-kind="${i}"]`) ?? rows.querySelector(".out") ?? order).focus({ preventScroll: true });
}
let laid = Promise.resolve(); // done once what lies over the story stands still
// Puts on the screen what lies over the story.
function lay(paths, ms) {
  const pages = paths.filter(isSheet);
  const bag = paths.includes(BUNGKUS_PAGE);
  if (paths.length) scrollTo({ top: scrollY, behavior: "instant" }); // a page on its way somewhere stops here
  if (bag) {
    refill(); // "Pesan lagi" may have put more in it
    sheets.warm();
  }
  // Bungkus is not seen to move while an order page covers it, or leaves it.
  const covered = pages.length > 0 || sheets.any();
  hold("sheet", pages.length > 0);
  if (bag !== panel.isOpen()) panel.set(bag, covered ? 0 : ms);
  laid = sheets.set(pages, ms);
  askRunning();
  // The keyboard goes on from the X of Bungkus or from the menu's stripes, once these are in sight again.
  if (covered && !pages.length) laid.then(() => over.top() === null ? nav?.focus() : over.top() === BUNGKUS_PAGE && shut.focus({ preventScroll: true }));
}
const openBag = (to, ms) => (to ? over.open(BUNGKUS_PAGE, ms) : over.close(ms));
let covering = 0;
const cover = (on) => under.forEach((part) => dom.drawing(part, on ? "none" : "auto"));
// The panel opens or closes, by whatever way: what is under it is out of reach.
function slide(open, ms) {
  input.openPanel(open, ms);
  // An app's own browser has little memory for what it has drawn, and leaves out what does not fit. So the cart and
  // the market give theirs back while the panel is open, and so does the page once the lime covers it.
  clearTimeout(covering);
  if (open) covering = setTimeout(cover, (ms ?? OPEN) * 0.44, true);
  else cover(false);
  tendMarket(1500 + (ms ?? SHUT));
  tendReach();
  (open ? shut : hit).focus({ preventScroll: true });
}
hit.addEventListener("click", () => openBag(true));
followLinks(stage, isSheet, over.open);
// What lies over the page takes the pointer and the keyboard from it: the menu, or an order page.
const holds = new Set();
function hold(who, on) {
  if (on) holds.add(who);
  else holds.delete(who);
  stage.inert = holds.size > 0;
}

// Which heap is under the pointer: the pictures overlap, so their own see-through parts decide.
const shapes = heaps.map(() => null);
function readShapes() {
  heaps.forEach((el, i) => {
    const c = document.createElement("canvas");
    c.width = 110;
    c.height = 64;
    const pen = c.getContext("2d");
    if (!el.firstChild.naturalWidth) return; // it never came
    pen.drawImage(el.firstChild, 0, 0, 110, 64);
    shapes[i] = pen.getImageData(0, 0, 110, 64).data;
  });
}
function heapUnder(e) {
  const depth = (i) => rowOf(HEAPS[i], spread);
  const byDepth = HEAPS.map((heap, i) => i).sort((a, b) => depth(b) - depth(a) || b - a);
  return byDepth.find((i) => {
    const box = heaps[i].firstChild.getBoundingClientRect();
    const x = Math.floor(((e.clientX - box.left) / box.width) * 110);
    const y = Math.floor(((e.clientY - box.top) / box.height) * 64);
    return x >= 0 && x < 110 && y >= 0 && y < 64 && shapes[i]?.[(y * 110 + x) * 4 + 3] > 90;
  });
}
// The claw machine: a tap on a heap or on its price sends the claw there.
function useCrane() {
  const down = (py) => py / unit;
  const middle = (el) => {
    const box = el.getBoundingClientRect();
    return { x: across(box.left + box.width / 2), y: down(box.top + box.height / 2) };
  };
  const place = () => layout(height, spread).machine;
  const lowest = () => height - place().deck - 70;
  // Heap `i` where it is highest.
  const top = (i) => {
    const box = heaps[i].firstChild.getBoundingClientRect();
    return { i, x: across(box.left + (0.5 + HEAPS[i].peak) * box.width), y: down(box.top) + 74 };
  };
  crane = runMachine({
    parts: machine,
    claw: input.claw,
    place,
    on: {
      picture: pictureUrl,
      at: middle,
      pluck: (i) => input.pluck(i, 1),
      waits: (i, n) => (n ? (tags[i].dataset.waits = n) : delete tags[i].dataset.waits),
      under: (x) => {
        for (let y = 0; pickable && y < lowest(); y += 12) {
          const i = heapUnder({ clientX: onScreen(x), clientY: y * unit });
          if (i !== undefined) return { i, x, y: Math.min(y + 74, lowest()) };
        }
      },
      drop: ({ i, look, x, y, turn, size }, falls) => {
        const name = piece(i, look, room);
        const { bag } = place();
        if (falls) input.letFall(name, i, { x, y, turn, size, far: bag.y - BAG.mouth * bag.scale - y });
        else input.take(name, i, x, y, heapSeen(i)[2]);
        toBag({ name, i, look });
      },
    },
  });
  const ask = (spot) => (reducedMotion() ? toBag(take(spot.i, spot.x, spot.y)) : crane.ask(spot));
  pile.addEventListener("click", (e) => {
    const i = pickable && e.target.closest(".heap") ? heapUnder(e) : undefined;
    if (i !== undefined) ask({ i, x: across(e.clientX), y: Math.min(down(e.clientY), lowest()) });
  });
  tags.forEach((button, i) => button.addEventListener("click", () => ask(top(i))));
  const point = (e) => {
    if (e.pointerType === "touch" || !pickable || down(e.clientY) >= height - place().deck) return;
    crane.follow(across(e.clientX));
    pile.classList.toggle("can-pick", e.target.closest(".heap") !== null && heapUnder(e) !== undefined);
  };
  for (const el of [pile, prices]) el.addEventListener("pointermove", point);
  addEventListener("pagehide", () => crane.finish());
}
useCrane();

const everyLetter = TITLE.word + ITEMS.map((it) => it.word).join("") + LINES.map((l) => l.text).join("") + PICK_WORD.text + CLOSE.text + VISIT.word;
// What is only seen later: the pieces that are picked from the heaps, which the list shows too.
for (const { id } of HEAPS) for (const n of [1, 2, 3]) load(new Image(), `${id}-${n}`);
const fonts = [document.fonts.load('900 100px "Anybody"', everyLetter), document.fonts.load('500 20px "Schibsted Grotesk"')];
first.push(...fonts.map((font) => font.catch(() => {})));
// A page that is loaded again, or come back to, may open anywhere, and the browser has most files already: it waits for all.
const anew = performance.getEntriesByType("navigation")[0]?.type === "navigate" && !sent;
const opened = allIn(anew ? first : [...first, ...later.map(({ start }) => start())]);
opened.then(() => (anew ? inTurn(later) : Promise.all(first))).then(readShapes);

// The bakwan of the loading screen becomes the one in the wok, which is not shown until then.
const fried = foods[ITEMS.findIndex((it) => it.id === "bakwan")];
function wokSpot() {
  if (now > 20 || panel.isOpen()) return undefined;
  fried.firstChild.style.visibility = "hidden";
  const box = fried.getBoundingClientRect(); // a point: its centre
  const { a } = new DOMMatrix(getComputedStyle(fried).transform);
  const { w } = ITEMS.find((it) => it.id === "bakwan");
  return { x: box.left, y: box.top, rotate: parseFloat(fried.style.getPropertyValue("--turn")) || 0, width: w * a * unit };
}
// Where the menu leads in the story: `at` its place, on its `ground`. The visitor comes in a little before it (`from`), so that the
// scene ends its own way. `shows`: its pictures, which then come before all others.
const PLACES = {
  [HOME]: { at: 0, from: 0, ground: TITLE.field, shows: /^$/ },
  "/#ke-ambil": { at: PILED, from: PILE + 90, ground: PINK, shows: /^(heap|capit|tuas|tekan|meja)/ },
  "/#ke-mampir": { at: TOTAL, from: WIPED + 6, ground: VISIT.field, shows: /^(img|heap|cart|wheel)/ },
};
const LONGEST = 5000; // ms that its pictures are waited for
// Two frames on: what was changed has been drawn.
const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Fetches what is behind something in the menu. False: the visitor is there already.
function choose(address) {
  const place = PLACES[address];
  if (!place) sheets.prepare(address);
  else if (Math.abs(now - place.at) < 12) return false;
  else later.sort((a, b) => place.shows.test(b.name) - place.shows.test(a.name));
  return true;
}
function pictures({ shows }) {
  const wanted = all.filter(({ name }) => shows.test(name)).map(({ there }) => there);
  return Promise.race([Promise.all(wanted), wait(LONGEST)]);
}
async function arrive({ at, from }) {
  cut = true;
  scrollTo({ top: topOf(from), behavior: "instant" });
  await frames();
  cut = false;
  if (at) go(at);
  else input.enter();
}
function travel(address, { push, gone }) {
  const place = PLACES[address];
  return wipe(stage.parentElement, {
    color: place?.ground ?? ORDERS_GROUND,
    push,
    calm: reducedMotion(),
    behind: async () => {
      if (place) await pictures(place);
      await gone();
      if (place) return void (await arrive(place));
      over.open(address, 0);
      await laid;
      sheets.arrive();
      return true;
    },
  });
}
// The menu comes once the site is there.
async function addNav() {
  const { createNav } = await import("./nav.js");
  nav = createNav(stage.parentElement, { travel, on: { cover: (on) => hold("menu", on), open: sheets.warm, choose } });
  tone();
}
ready(
  opened.then(() => {
    over.start();
    return leave({
      engine,
      wokSpot,
      onOpen: () => {
        performance.measure("situs-terbuka", { start: 0 }); // how long the visitor waited for the site itself
        document.getElementById("polos").remove();
        addNav();
        visit.tend();
        onRunning((orders) => {
          tellTicket(orders);
          visit.tell({ order: orders[0] ?? null });
        });
        input.enter();
      },
      onLand: () => {
        fried.firstChild.style.visibility = "";
        input.light();
        if (now < 20) input.shake();
      },
    });
  }),
);

const rekam = new URLSearchParams(location.search).get("rekam");
if (rekam !== null) import("./rekam.js").then(({ record }) => record({ where: () => ({ v: now, panel: panel.isOpen() }), version: rekam || "baru" }));
