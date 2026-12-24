// The huge word: it fills its line from edge to edge. The size comes first, then the letters' width fills the line.
import { make } from "./dom.js";

const NARROW = 62;
const WIDE = 150;

// `tallest` is the font size in px that it keeps to, unless even its widest letters would then leave room.
export function fitWord(el, tallest) {
  const room = el.clientWidth;
  const line = el.firstChild;
  const widthAt = (wdth) => {
    line.style.fontVariationSettings = `"wdth" ${wdth}`;
    return line.getBoundingClientRect().width;
  };
  line.style.fontSize = "100px";
  const size = Math.max(Math.min(tallest, (100 * room) / widthAt(NARROW)), (100 * room) / widthAt(WIDE));
  line.style.fontSize = `${size}px`;
  let [low, high] = [NARROW, WIDE];
  for (let i = 0; i < 8; i++) {
    const middle = (low + high) / 2;
    if (widthAt(middle) > room) high = middle;
    else low = middle;
  }
  widthAt(low);
}

// One box per letter, so that each can move. Returns the boxes; a screen reader hears the word.
export function setWord(el, text) {
  el.ariaLabel = text;
  const line = make("span", "line");
  line.ariaHidden = "true";
  const letters = [...text].map((c) => make("span", "letter", line, c === " " ? "\u00a0" : c));
  el.replaceChildren(line);
  return letters;
}
