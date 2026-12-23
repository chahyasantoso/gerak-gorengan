// How far the page is scrolled against how far the finger went. A flick on a phone glides for about a
// screen or more, so there each stretch has its own length: the menu a short swipe per gorengan, with a stop at
// each, the reviews as on any page, and the rest somewhat longer than on a computer.
// `v` is the site's own measure, in hundredths of a screen; `far` is the page's.
import { BUNGKUS, INTRO, ITEMS, REVIEWS_AT, STEP, TOTAL } from "./content.js";

// Where the menu rests, one place for each gorengan: a swipe on a phone never flies past one.
export const RESTS = ITEMS.map((_, i) => INTRO + i * STEP);
// [up to this v, screens scrolled for each screen of v]
const STRETCHES = [
  [INTRO, 1.4],
  [RESTS.at(-1), 60 / STEP],
  [REVIEWS_AT, 1.4],
  [BUNGKUS, 1],
  [TOTAL, 1.4],
];

export function farOf(v, slow) {
  if (!slow) return v;
  let [far, from] = [0, 0];
  for (const [to, rate] of STRETCHES) {
    if (v <= to) return far + (v - from) * rate;
    far += (to - from) * rate;
    from = to;
  }
  return far;
}

export function placeOf(far, slow) {
  if (!slow) return far;
  let [left, from] = [far, 0];
  for (const [to, rate] of STRETCHES) {
    const long = (to - from) * rate;
    if (left <= long) return from + left / rate;
    left -= long;
    from = to;
  }
  return TOTAL;
}

export const lengthOf = (slow) => farOf(TOTAL, slow);
