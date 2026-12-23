// Where things stand, for the window's shape. `h` is the stage's height and `e` how far its layout is
// spread at each side of the middle 1440 units (see content.js). On a phone `e` is less than 0: only the
// middle 780 or so are on screen, and the page is laid out for a tall, narrow screen.
import { clamp, mix } from "gerak/moves";
import { BAG, CART, CLOSE, FLOAT, FOOD_Y, HEAPS, ITEMS, LINES, PICK_WORD, PRAISE, STAGE, TITLE, WORD } from "./content.js";
import { lengthOf, setLine } from "./type.js";

export const NARROW = { w: 780, low: 1250, shape: 0.9 }; // narrower than `shape` (width / height) is a phone
const MID = 0.356; // from a letter box's top to the middle of its capitals, as a share of the font size
const CAPS = 0.68; // how tall the capitals are

const ABOVE = { mendoan: 300, risoles: 262, pisang: 225 }; // how far a piece reaches above its middle

const roomFor = (e) => STAGE.right - STAGE.left + 2 * e;
// On a phone a word is set tall and condensed, as big as its letters allow.
const CONDENSED = 62;
export const sizeOf = (text, e, wide, max = 400) =>
  e < 0 ? Math.min(max, roomFor(e) / lengthOf([...text], [...text].map(() => CONDENSED), 1)) : wide;
const at = (size, mid) => ({ size, mid, top: mid - MID * size });

// The cart with its wheel at `foot`, and the strip of pasar malam behind it: the cart's roof and wheel
// stand out of it above and below.
const standing = (x, foot, scale) => ({ cart: { x, y: foot - (CART.foot - CART.counter) * scale, scale, foot }, strip: { top: foot - CART.foot * scale + 84, bottom: foot - 76 } });

// The Bungkus page as a panel over the pile: `edge` is where its lime starts, `left` to `right` its content.
// The lime's edge is round, so the content starts well inside it. The bag stands between the shop's
// details and the list, as it does on the page itself.
const LIST = 400;
const SHOPS = 220;
function panelAt(h, e, foot, scale) {
  const right = STAGE.right + e;
  if (e < 0) {
    const edge = STAGE.left - 40 - e + 92;
    const left = edge + 62;
    const size = (right - left) / lengthOf([...CLOSE.text], [...CLOSE.text].map(() => CONDENSED), 1);
    return { edge, left, right, word: at(size, 140 + (CAPS * size) / 2), bag: { x: (left + right) / 2, y: foot, scale } };
  }
  const edge = 214 - e;
  const left = edge + 86;
  const free = right - left - LIST - SHOPS;
  const word = { size: CLOSE.size, mid: TITLE.mid, top: TITLE.top };
  return { edge, left, right, word, bag: { x: left + SHOPS + free / 2, y: foot, scale: Math.min(scale, free / 400) } };
}

function make(h, e) {
  if (e >= 0) {
    const word = { size: WORD.size, mid: WORD.mid, top: WORD.top };
    return {
      food: FOOD_Y + (h - 900) * 0.45,
      grow: 1,
      wok: { q: 1, toss: 1 },
      title: { size: TITLE.size, mid: TITLE.mid, top: TITLE.top },
      words: ITEMS.map(() => word),
      pick: word,
      close: { size: CLOSE.size, mid: TITLE.mid, top: TITLE.top },
      bite: { x: 735, y: 455 + (h - 900) / 2, scale: 1 },
      corner: { x: BAG.x + e, scale: 1 },
      bag: { x: CLOSE.bag.x, y: h - CLOSE.bag.up, scale: CLOSE.bag.scale },
      panel: panelAt(h, e, h - CLOSE.bag.up, CLOSE.bag.scale),
      ...standing(720, 862 + (h - 900) * 0.7, 0.405),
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
  const close = sizeOf(CLOSE.text, e);
  const foot = Math.max(500, h - 870); // the list has room for all six kinds below it
  const size = clamp((foot - 330) / 440, 0.42, 1.2);
  return {
    food,
    grow,
    wok: { q: 0.82, toss: 0.6 },
    title: at(sizeOf(TITLE.word, e), food - 400),
    words,
    pick: at(pick, 140 + (CAPS * pick) / 2),
    close: at(close, 140 + (CAPS * close) / 2),
    row,
    bite: { x: 735, y: 150 + row * 0.8 * 2 - row * 0.06, scale: 1.12 },
    corner: { x: 720 + across / 2 - 150, scale: 0.86 },
    bag: { x: 712, y: foot, scale: size },
    panel: panelAt(h, e, foot, size),
    ...standing(720, h - 420, Math.min(0.47, ((h - 550) * 0.66) / CART.foot)),
  };
}
let last = {};
export function layout(h, e) {
  if (last.h !== h || last.e !== e) last = { h, e, made: make(h, e) };
  return last.made;
}

// BUNGKUS! across the page, or across the panel.
export function closeLine(h, e, inPanel) {
  const key = `close ${inPanel} ${h} ${e}`;
  if (!lines.has(key)) {
    const { panel } = layout(h, e);
    const [left, right] = inPanel ? [panel.left, panel.right] : [STAGE.left - e, STAGE.right + e];
    lines.set(key, setLine(CLOSE.text, left, right, (inPanel ? panel.word : layout(h, e).close).size));
  }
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
  if (e >= 0) return Math.min(330, roomFor(e) / lengthOf([...word], [...word].map(() => CONDENSED), 1));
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
  bakwan: { x: 520, up: 430, w: 780, row: 0, tag: [-40, 268] },
  mendoan: { x: 950, up: 425, w: 680, row: 0, tag: [-10, 300] },
  cireng: { x: 490, up: 205, w: 780, row: 1, tag: [-30, 262] },
  tahu: { x: 930, up: 205, w: 780, row: 1, tag: [-100, 312] },
  pisang: { x: 440, up: -75, w: 780, row: 2, tag: [0, 180] },
  risoles: { x: 860, up: -75, w: 760, row: 2, tag: [-160, 180] },
};
export const CLOSER = 0.72;
const together = (x, out) => 720 + (x - 720) * mix(1, CLOSER, out);
export const rowOf = (heap, e) => (e < 0 ? STACK[heap.id].row : Number(heap.front));
export function heapAt(heap, h, e, b = 0, out = 0) {
  const wide = { x: together(across(heap.x, e), out), y: h + heap.drop * growth(e) * mix(1, 0.28, out), k: growth(e) };
  if (e >= 0) return wide;
  const s = STACK[heap.id];
  const share = (1440 + 2 * e) / NARROW.w;
  const m = clamp(out / 0.7, 0, 1);
  return {
    x: mix(720 + (s.x - 720) * share, wide.x, m),
    y: mix(h + b * 0.8 - s.up * clamp((h - 560) / 1000, 0.6, 1.1), wide.y, m),
    k: mix((s.w * share) / heap.w, 1, m),
  };
}
export function tagAt(heap, h, e, b = 0) {
  if (e >= 0) return { x: across(heap.tag[0], e), y: h + heap.tag[1] * growth(e), k: 1 };
  const [dx, up] = STACK[heap.id].tag;
  const p = heapAt(heap, h, e, b); // `b` moves the heaps, so their prices go along, down to the screen's edge
  return { x: p.x + dx, y: Math.min(p.y - up, h - 95), k: 1.55 };
}
// The top of a heap, where the bakwan of the chilli section lands.
export function heapTop(id, h, e, b, out) {
  const heap = HEAPS.find((p) => p.id === id);
  const p = heapAt(heap, h, e, b, out);
  return { x: p.x + heap.peak * heap.w * p.k, y: p.y - heap.tall * heap.w * p.k + 34 };
}

// The bag's place before the pile (and on a phone after it): floating above the bottom right corner. `open` is
// how much a phone's browser has opened up below.
export function bagFloat(h, e, s, open) {
  const scale = layout(h, e).corner.scale * FLOAT.share;
  return { x: 1440 - FLOAT.gap + s - (BAG.w / 2) * scale, y: h - FLOAT.gap + open, scale };
}
// Its place in the pile: in the corner, on the screen's edge. On a phone it stands in the middle, as at the end
// of the page, in the room between AMBIL and the heaps.
export function bagInPile(h, e, b, open) {
  const { corner, bag, pick } = layout(h, e);
  if (e >= 0) return { ...corner, y: h + open + BAG.drop };
  const back = HEAPS.filter((heap) => rowOf(heap, e) === 0).map((heap) => ({ ...heapAt(heap, h, e, b), heap }));
  const y = Math.min(...back.map((p) => p.y - p.heap.tall * p.heap.w * p.k)) + 16;
  const word = pick.mid + (CAPS * pick.size) / 2;
  return { x: bag.x, y, scale: clamp((y - word + 10) / BAG.mouth, 0.45, corner.scale) };
}

// Where a colour's round edge has to go to cover the screen, corners and all.
export const behind = (h, s) => Math.min(-170 - 1.3 * Math.max(0, s), -s - 30 - 2600 * (1 - Math.sqrt(1 - Math.min(1, (h / 4400) ** 2))));
