// Setting the display type by its real letter widths. No browser globals here.
import { clamp, mix } from "gerak/moves";
import { ADVANCE } from "./metrics.js";
import { WORD } from "./content.js";

export const WMIN = 50; // the font's narrowest and widest settings
export const WMAX = 150;
const TIGHT = 0.985; // letter spacing, as a share of each advance

export function advance(letter, wdth, size = WORD.size) {
  const table = ADVANCE[letter];
  const at = clamp((wdth - WMIN) / 10, 0, table.length - 1);
  const i = Math.min(table.length - 2, Math.floor(at));
  return mix(table[i], table[i + 1], at - i) * size * TIGHT;
}
export const lengthOf = (word, widths, size) => word.reduce((sum, c, i) => sum + advance(c, widths[i], size), 0);
// The font size at which a text that the browser sets itself is as long as its box, as a share of that box's width.
export const sizeToFill = (text, wdth) => TIGHT / lengthOf([...text], [...text].map(() => wdth), 1);

// The setting that makes `word` exactly `target` long, all letters alike.
export function fit(word, target, size) {
  let lo = WMIN;
  let hi = WMAX;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (lengthOf(word, word.map(() => mid), size) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// `text` set from `left` to `right`: { x, w, wdth } for each letter.
export function setLine(text, left, right, size) {
  const word = [...text];
  const wdth = fit(word, right - left, size);
  let x = left;
  return word.map((c) => {
    const w = advance(c, wdth, size);
    x += w;
    return { x: x - w, w, wdth };
  });
}

// The same line for any spread `e` of the stage, worked out once for each. `size` may depend on `e`.
export function spreadLine(text, left, right, size) {
  const known = new Map();
  return (e) => {
    if (!known.has(e)) known.set(e, setLine(text, left - e, right + e, typeof size === "function" ? size(e) : size));
    return known.get(e);
  };
}

// How a letter whose middle is (x, y) gives way to a piece at (px, py): `loose` 0 to 1 says how
// readily, `reach` how near is near.
export function giveWay(x, y, px, py, reach, loose) {
  const dx = x - px;
  const dy = y - py;
  const u = clamp(1 - Math.hypot(dx, dy) / reach, 0, 1);
  const push = u * u * (3 - 2 * u) * loose;
  const side = dx / (Math.abs(dx) + 70);
  return { x: side * push * 210, y: (dy / (Math.abs(dy) + 70)) * push * 170, rotate: side * push * 34, push };
}
