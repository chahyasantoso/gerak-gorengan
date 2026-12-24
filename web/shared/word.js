// The huge word: it fills its line from edge to edge. The size comes first, then the letters' width fills the line.
import { make } from "./dom.js";

const NARROW = 62;
const WIDE = 150;

// `tallest` is the font size in px that it keeps to, unless even its widest letters would then leave room.
// It tries sizes on a hidden copy: a word that is too wide, even for a moment, makes a phone jump to the page's top, and a phone
// asks for this in the middle of a scroll, when its address bar goes.
export function fitWord(el, tallest) {
  const room = el.clientWidth;
  const line = el.firstChild;
  const trial = make("span", "trial", el);
  const copy = trial.appendChild(line.cloneNode(true));
  const widthAt = (wdth) => {
    copy.style.fontVariationSettings = `"wdth" ${wdth}`;
    return copy.getBoundingClientRect().width;
  };
  copy.style.fontSize = "100px";
  const size = Math.max(Math.min(tallest, (100 * room) / widthAt(NARROW)), (100 * room) / widthAt(WIDE));
  copy.style.fontSize = `${size}px`;
  let [low, high] = [NARROW, WIDE];
  for (let i = 0; i < 8; i++) {
    const middle = (low + high) / 2;
    if (widthAt(middle) > room) high = middle;
    else low = middle;
  }
  trial.remove();
  line.style.fontSize = `${size}px`;
  line.style.fontVariationSettings = `"wdth" ${low}`;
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
