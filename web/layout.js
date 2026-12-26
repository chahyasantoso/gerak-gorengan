// Where things stand, for the window's shape. `h` is the stage's height and `e` how far its layout is
// spread at each side of the middle 1440 units (see content.js). On a phone `e` is less than 0: only the
// middle 780 or so are on screen, and the page is laid out for a tall, narrow screen.
import { clamp, mix } from "gerak/moves";
import { CART, CLOSE, FLOAT, FOOD_Y, HEAPS, ITEMS, LINES, PICK_WORD, PRAISE, SHOP, STAGE, TITLE, TOWN, VISIT, WORD } from "./content.js";
import { lengthOf, setLine, sizeToFill } from "./type.js";

export const NARROW = { w: 780, low: 1250, shape: 0.9 }; // narrower than `shape` (width / height) is a phone
const MID = 0.356; // from a letter box's top to the middle of its capitals, as a share of the font size
export const CAPS = 0.68; // how tall the capitals are

const ABOVE = { mendoan: 300, risoles: 262, pisang: 225 }; // how far a piece reaches above its middle

const roomFor = (e) => STAGE.right - STAGE.left + 2 * e;
// On a phone a word is set tall and condensed, as big as its letters allow.
const CONDENSED = 62;
// How big the word is that fills the page from edge to edge with its letters this wide.
const sizeAt = (text, e, wdth) => roomFor(e) / lengthOf([...text], [...text].map(() => wdth), 1);
export const sizeOf = (text, e, wide, max = 400) => (e < 0 ? Math.min(max, sizeAt(text, e, CONDENSED)) : wide);
const at = (size, mid) => ({ size, mid, top: mid - MID * size });

// The cart with its wheel at `foot`, and the strip of pasar malam behind it: the cart's roof and wheel
// stand out of it above and below.
const standing = (x, foot, scale) => ({ cart: { x, y: foot - (CART.foot - CART.counter) * scale, scale, foot }, strip: { top: foot - CART.foot * scale + 84, bottom: foot - 76 } });

// The claw machine (capit.js, mesin.js). Along its foot runs a deck, `deck` tall, with the stick and the button at the left
// and the bag at the right. `idle` is where the claw's hinges hang, `size` how big it is, `home` where it waits and `from`,
// `to` how far it can go. The heaps make room for the bag and the deck: they fill `share` of the width, `lift` higher, `k` as big.
function machineAt(h, e) {
  const right = 1440 + e;
  if (e >= 0) {
    const bag = { x: right - 150, y: h - 34, scale: 0.62 };
    return {
      size: 0.82,
      idle: 150,
      deck: 164,
      home: 690,
      from: 60 - e,
      to: bag.x,
      bag,
      stick: { x: 40 - e + 72, y: h - 62, k: 1 },
      button: { x: 40 - e + 268, y: h - 68, k: 0.94 },
      share: (right + e - 230) / (right + e),
      lift: 92,
      k: 0.9,
    };
  }
  const tight = clamp((1550 - h) / 300, 0, 1);
  const deck = 218;
  const bag = { x: right - 142, y: h - 44, scale: 0.58 };
  return {
    size: mix(0.95, 0.8, tight),
    idle: mix(452, 330, tight),
    deck,
    home: 800,
    from: 90 - e,
    to: bag.x,
    bag,
    stick: { x: 40 - e + 76, y: h - 88, k: 1.05 },
    button: { x: 40 - e + 284, y: h - 92, k: 1.12 },
    share: 1,
    lift: deck,
    k: mix(1, 0.86, tight),
  };
}

// What stands beside the map: the hours fill it from edge to edge, whatever they are. `rows` is about how far down each row is.
const columnFor = ({ width, wdth, ...rest }) => ({ ...rest, width, hours: { width, size: width * sizeToFill(SHOP.times, wdth) } });

// The ending on a wide window: the word, and under it two columns. The map is the right one and runs off the page at the right
// and below; the left one has the address, the hours and the buttons (.visit in styles.css).
function ending(h, e) {
  // MAMPIR! is short: on a very wide window it is a little higher, so that it still reaches both edges.
  const size = Math.max(VISIT.size, sizeAt(VISIT.word, e, 140));
  const mid = 108 + (CAPS * size) / 2;
  const top = 128 + CAPS * size;
  const right = STAGE.w + e;
  const left = right - STAGE.left - TOWN.share * roomFor(e);
  const wide = right - left;
  const foot = h - 150;
  return {
    visit: at(size, mid),
    town: { zoom: Math.max(0.9, (foot - top) / 1000), left, top, bottom: h, cart: { x: left + 0.45 * wide, foot, scale: (0.56 * wide) / CART.w } },
    sign: { x: right - 176, y: top - 6, scale: 1 },
    column: columnFor({ left: STAGE.left - e, width: left - 48 - STAGE.left + e, wdth: 100, rows: { where: top + 50, hours: h - 180, go: h - 74 } }),
  };
}

function make(h, e) {
  const machine = machineAt(h, e);
  if (e >= 0) {
    const word = { size: WORD.size, mid: WORD.mid, top: WORD.top };
    return {
      machine,
      food: FOOD_Y + (h - 900) * 0.45,
      grow: 1,
      wok: { q: 1, toss: 1 },
      title: { size: TITLE.size, mid: TITLE.mid, top: TITLE.top },
      words: ITEMS.map(() => word),
      pick: word,
      close: { size: CLOSE.size, mid: TITLE.mid, top: TITLE.top },
      bite: { x: 735, y: 455 + (h - 900) / 2, scale: 1 },
      bag: { x: CLOSE.bag.x, y: h - CLOSE.bag.up, scale: CLOSE.bag.scale },
      ...standing(720, 862 + (h - 900) * 0.7, 0.405),
      ...ending(h, e),
    };
  }
  const across = 1440 + 2 * e;
  const grow = mix(1, 1.22, clamp((h - 1250) / 400, 0, 1));
  const food = Math.min(h * 0.53, h - 250 - 260 * grow);
  const words = ITEMS.map((it) => {
    const size = sizeOf(it.word, e);
    return at(size, food - (ABOVE[it.id] ?? 235) * grow + 40 - (CAPS * size) / 2);
  });
  const pick = sizeOf(PICK_WORD.text, e);
  const row = Math.min(300, (h - 430) / 4 / 0.8); // the chilli section's type, in four rows
  // The bag stands between BUNGKUS! and the list, which has room for all six kinds. A short phone has a tighter
  // list (`tight`, 0 to 1; see styles.css) and a lower word.
  const tight = clamp((1500 - h) / 200, 0, 1);
  const foot = h - mix(948, 800, tight);
  const close = sizeOf(CLOSE.text, e, 0, Math.min(400, (foot - 330) / CAPS));
  // There the bag stands well over the word, which is still easy to read, so that it does not get too small.
  const size = clamp((foot - 110 - CAPS * close * (1 - 0.75 * tight)) / 440, 0.42, 1.2);
  const visit = sizeOf(VISIT.word, e);
  const bottom = h - 470; // the map's foot; under it stand the address, the hours and the buttons
  return {
    machine,
    food,
    grow,
    wok: { q: 0.82, toss: 0.6 },
    title: at(sizeOf(TITLE.word, e), food - 400),
    words,
    pick: at(pick, 140 + (CAPS * pick) / 2),
    close: at(close, 140 + (CAPS * close) / 2),
    row,
    tight,
    bite: { x: 735, y: 150 + row * 0.8 * 2 - row * 0.06, scale: 1.12 },
    bag: { x: 712, y: foot, scale: size },
    ...standing(720, h - 420, Math.min(0.47, ((h - 550) * 0.66) / CART.foot)),
    visit: at(visit, 140 + (CAPS * visit) / 2),
    town: { zoom: 1, left: -e, cart: { x: 640, foot: bottom - 118, scale: 0.25 }, top: 176 + CAPS * visit, bottom },
    sign: { x: 940, y: 170 + CAPS * visit, scale: mix(1.15, 1.4, clamp((h - 1300) / 160, 0, 1)) },
    column: columnFor({ left: STAGE.left - e, width: 500, wdth: 74, rows: { where: h - 390, hours: h - 250, go: h - 100 } }),
  };
}
let last = {};
export function layout(h, e) {
  if (last.h !== h || last.e !== e) last = { h, e, made: make(h, e) };
  return last.made;
}

// BUNGKUS! across the page.
export function closeLine(h, e) {
  const key = `close ${h} ${e}`;
  if (!lines.has(key)) lines.set(key, setLine(CLOSE.text, STAGE.left - e, STAGE.right + e, layout(h, e).close.size));
  return lines.get(key);
}

// MAMPIR! across the page. A wide M begins a little inside its own box (`inside`), so there it starts that much sooner, to
// stand right above the column under it.
export function visitLine(h, e) {
  const key = `visit ${h} ${e}`;
  const { size } = layout(h, e).visit;
  if (!lines.has(key)) lines.set(key, setLine(VISIT.word, STAGE.left - e - (e < 0 ? 0 : VISIT.inside * size), STAGE.right + e, size));
  return lines.get(key);
}

// The chilli section's lines, letter by letter: { x, w, wdth, top, mid }. On a phone each word has its own row.
const lines = new Map();
export const lineSize = (k, h, e) => (e < 0 ? layout(h, e).row : LINES[k].size);
export function chilliLine(k, h, e) {
  const key = `${k} ${h} ${e}`;
  if (lines.has(key)) return lines.get(key);
  const line = LINES[k];
  let set;
  if (e < 0) {
    const { row } = layout(h, e);
    set = line.text.split(" ").flatMap((word, n) => {
      const top = 150 + (k * 2 + n) * row * 0.8 - (MID - CAPS / 2) * row;
      const letters = setLine(word, line.left > 40 ? 52 - e : 40 - e, STAGE.right + e, row).map((L) => ({ ...L, top, mid: MID * row }));
      return n ? letters : [...letters, { x: 0, w: 0, wdth: 50, top, mid: 0 }]; // the space between them
    });
  } else {
    set = setLine(line.text, line.left - e, line.right + e, line.size).map((L) => ({ ...L, top: line.top + (h - 900) / 2, mid: line.mid }));
  }
  if (lines.size > 40) lines.clear();
  lines.set(key, set);
  return set;
}

// The big word behind the cart, letter by letter: { x, w, wdth, top }. One line, or on a phone a row for each word.
export function praiseSize(h, e) {
  const { word } = PRAISE;
  if (e >= 0) return Math.min(330, sizeAt(word, e, CONDENSED));
  const { cart } = layout(h, e);
  const top = cart.foot - CART.foot * cart.scale;
  return Math.min(...word.split(" ").map((w) => sizeOf(w, e)), (top - 100) / 2 / 0.76);
}
export function praiseLine(h, e) {
  const key = `praise ${h} ${e}`;
  if (lines.has(key)) return lines.get(key);
  const { word } = PRAISE;
  const size = praiseSize(h, e);
  let set;
  if (e < 0) {
    set = word.split(" ").flatMap((part, n) => {
      const top = 135 + n * size * 0.78 - (MID - CAPS / 2) * size;
      const letters = setLine(part, STAGE.left - e, STAGE.right + e, size).map((L) => ({ ...L, top }));
      return n ? letters : [...letters, { x: 0, w: 0, wdth: 50, top }];
    });
  } else {
    const top = 226 + (h - 900) * 0.3 - MID * size;
    set = setLine(word, STAGE.left - e, STAGE.right + e, size).map((L) => ({ ...L, top }));
  }
  if (lines.size > 40) lines.clear();
  lines.set(key, set);
  return set;
}
// The reviews scroll up at the page's left and right edge in turn, on both sides of the cart.
export const reviewWidth = (e) => (e < 0 ? 540 : 345 + Math.min(e, 85));
export const reviewX = (k, e) => (k % 2 ? STAGE.right + e - reviewWidth(e) : STAGE.left - e);

// The heaps at the pile. A wide window spreads them and makes them a little bigger; a phone stacks them
// in three rows. `out` is how far the camera has backed away: in the cart they always stand side by side,
// close together and almost in one line, so that they fit on its shelf.
export const growth = (e) => 1 + (Math.max(0, e) / 720) * 0.5;
export const across = (x, e) => 720 + (x - 720) * (1 + Math.max(0, e) / 720);
const STACK = {
  bakwan: { x: 520, up: 325, w: 780, row: 0, tag: [-40, 268] },
  mendoan: { x: 950, up: 330, w: 680, row: 0, tag: [-10, 300] },
  cireng: { x: 490, up: 110, w: 780, row: 1, tag: [-30, 262] },
  tahu: { x: 930, up: 90, w: 780, row: 1, tag: [-100, 312] },
  pisang: { x: 440, up: -110, w: 780, row: 2, tag: [0, 180] },
  risoles: { x: 860, up: -110, w: 760, row: 2, tag: [-160, 180] },
};
export const CLOSER = 0.72;
const together = (x, out) => 720 + (x - 720) * mix(1, CLOSER, out);
export const rowOf = (heap, e) => (e < 0 ? STACK[heap.id].row : Number(heap.front));
// Until the camera backs away they make room for the machine: closer together, further to the left and over the deck.
const beside = (x, e, { share }) => (x + e) * share - e;
// How far the heaps have come from where they stand at the pile to where they stand in the cart.
export const standAt = (e, out) => (e < 0 ? clamp(out / 0.7, 0, 1) : out);
const inMachine = (p, h, e, out) => {
  const M = layout(h, e).machine;
  return { x: mix(beside(p.x, e, M), p.x, out), y: p.y - M.lift * (1 - out), k: p.k * mix(M.k, 1, out) };
};
export function heapAt(heap, h, e, b = 0, out = 0) {
  const wide = { x: together(across(heap.x, e), out), y: h + heap.drop * growth(e) * mix(1, 0.28, out), k: growth(e) };
  if (e >= 0) return inMachine(wide, h, e, out);
  const s = STACK[heap.id];
  const share = (1440 + 2 * e) / NARROW.w;
  const m = standAt(e, out);
  const stacked = { x: 720 + (s.x - 720) * share, y: h + b * 0.8 - s.up * clamp((h - 560) / 1000, 0.6, 1.1), k: (s.w * share) / heap.w };
  const p = inMachine(stacked, h, e, 0);
  return { x: mix(p.x, wide.x, m), y: mix(p.y, wide.y, m), k: mix(p.k, 1, m) };
}
export function tagAt(heap, h, e, b = 0) {
  if (e >= 0) {
    const M = layout(h, e).machine;
    const [dx, up] = heap.id === "pisang" ? [120, 84] : [0, 0]; // clear of the stick
    return { x: beside(across(heap.tag[0], e), e, M) + dx, y: h - M.deck - 62 - up + (heap.tag[1] + 92) * growth(e) * 0.82, k: 1 };
  }
  const [dx, up] = STACK[heap.id].tag;
  const p = heapAt(heap, h, e, b); // `b` moves the heaps, so their prices go along, down to the screen's edge
  const lowest = h - 95 - layout(h, e).machine.deck - (heap.id === "pisang" ? 60 : -20);
  return { x: p.x + dx, y: Math.min(p.y - up, lowest), k: 1.55 };
}
// Where the bakwan of the chilli section lands: not on the peak but down the heap's right slope, in among the others
// and clear of the price. `NEST` is how far right of the peak and how far below its top, in the heap's own units.
const NEST = { x: 140, y: 106 };
export function heapSpot(id, h, e, b, out) {
  const heap = HEAPS.find((p) => p.id === id);
  const p = heapAt(heap, h, e, b, out);
  return { x: p.x + (heap.peak * heap.w + NEST.x) * p.k, y: p.y - (heap.tall * heap.w - NEST.y) * p.k };
}

// The bag's place until the end. `open` is how much a phone's browser has opened up below.
export function bagFloat(h, e, s, open) {
  const scale = e < 0 ? FLOAT.narrow : FLOAT.wide;
  return { x: 1440 + s - FLOAT.gap - FLOAT.r * scale, y: h + open - FLOAT.gap - (FLOAT.r - FLOAT.up) * scale, scale };
}

// Where a colour's round edge has to go to cover the screen, corners and all.
export const behind = (h, s) => Math.min(-170 - 1.3 * Math.max(0, s), -s - 30 - 2600 * (1 - Math.sqrt(1 - Math.min(1, (h / 4400) ** 2))));
