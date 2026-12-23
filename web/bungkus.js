// The end. The cart rolls off to the left and pulls the last review away with it; lime follows. The bag
// comes to the middle, next to the list of what is in it and the button that sends the order.
// There is one such page, and two ways to it: the scroll brings it at the end, and a tap on the bag, anywhere
// before that, slides it in from the right over the whole screen, with an X that closes it and AMBIL that goes to
// the pile. Then time drives it, not the scroll: `play` goes from 0 (closed) to 1, and a finger pushes it back
// out by `pull`. Open, it looks just like the page at the end, so that one can stand in for the other.
import { clamp, easeTo, kick, mix, springTo } from "gerak/moves";
import { BUNGKUS, CLOSE } from "./content.js";
import { behind, closeLine, layout } from "./layout.js";
import { smooth } from "./opening.js";

const BACK = 720 + 330; // the back of the cart's roof as it stands
const OPEN = 950; // ms
export const SHUT = 560;
const STEP = 0.62; // the share of `play` at which the bag has arrived

// How far the cart has rolled, in stage units; `h` is the height to cover, `s` the room at each side.
export const rollAt = (v, h, s) => Math.max(1290 + 1.4 * s, BACK - behind(h, s)) * smooth(BUNGKUS, BUNGKUS + 170, v);
// The left edge of the lime: it hurries in from the right, then stays just behind the cart.
export function limeAt(v, h, s) {
  return BACK - rollAt(v, h, s) + (1500 + s - BACK) * (1 - smooth(BUNGKUS, BUNGKUS + 62, v));
}
// How far the bag has come from its corner to the middle.
export const packed = (v) => smooth(BUNGKUS + 70, BUNGKUS + 172, v);
// Open as a panel: where its lime's round edge stands to cover the screen, and how far it goes to be out of it.
const edgeAt = (h, s) => -s - 40 - 2600 * (1 - Math.sqrt(1 - Math.min(1, (h / 4400) ** 2)));
const wide = (h, s) => 1500 + s - edgeAt(h, s);
// Shutting, the list and the bag leave at once and the lime takes its time.
const slowing = (u) => 1 - (1 - u) * (1 - u);

// The lime's left edge, whichever way it came.
const edge = (v, h, s, { play, pull }) =>
  play > 0 ? mix(1500 + s, edgeAt(h, s), smooth(0, 0.42, play)) + pull * wide(h, s) : limeAt(v, h, s);

// `hand` is the panel's: { play, pull }.
export function bungkus({ engine, node, page, view, raw, bag, hand }) {
  engine.derive(node("field-bungkus"), [page, view, hand], ({ v }, { h, s, b }, hand) => ({ x: edge(v, h + b, s, hand) }));
  engine.derive(node("mark-bungkus"), [page, view, hand], ({ v }, { h, s, b }, hand) => ({ opacity: 1 - smooth(-30 - s, 40 - s, edge(v, h + b, s, hand)) }));

  const text = [...CLOSE.text];
  const n = text.length;
  const word = text.map((c, j) => {
    // From the right, as the lime uncovers their places.
    const at = BUNGKUS + 84 + (n - 1 - j) * 8;
    return engine.derive(node(`close-${j}`), [page, view, hand], ({ v }, { h, s, e, b }, { play, pull }) => {
      const L = closeLine(h, e)[j];
      const u = clamp(play > 0 ? (play - 0.3 - (n - 1 - j) * 0.03) / 0.29 : (v - at) / 54, 0, 1) - 1;
      const up = 1 + 2.3 * u * u * u + 1.3 * u * u;
      return { x: L.x + pull * wide(h + b, s), y: (h + b - 60) * (1 - up), rotate: (j % 2 ? 22 : -22) * (1 - up), wdth: L.wdth };
    });
  });

  const come = (name, from, at, start) =>
    engine.derive(node(name), [page, view, hand], ({ v }, { h, s, b }, { play, pull }) => {
      const u = play > 0 ? smooth(start, start + 0.3, play) : smooth(at, at + 34, v);
      return { x: from * (1 - u) + pull * wide(h + b, s), opacity: u };
    });
  come("receipt", 90, BUNGKUS + 140, 0.5);
  come("shop", -90, BUNGKUS + 150, 0.55);

  // The panel's own buttons: AMBIL slides in, and the X rolls in after it.
  const only = (name, from, turn, start) =>
    engine.derive(node(name), [view, hand], ({ h, s, b }, { play, pull }) => {
      const u = smooth(start, start + 0.28, play);
      return { x: from * (1 - u) + pull * wide(h + b, s), rotate: turn * (1 - u), shown: u };
    });
  only("pill", 150, 0, 0.44);
  only("shut", 150, 270, 0.5);

  // The bag is set down: it squashes, and the word jumps.
  let calm = false;
  const land = (now) => {
    bag.run(kick, { speed: { scaleY: -1.7, scaleX: 1.1 }, stiffness: 380, damping: 13 }, { lane: "hop", at: now });
    word.forEach((el, j) =>
      el.run(kick, { speed: { y: -420, rotate: (j % 2 ? 1 : -1) * 60 }, stiffness: 250, damping: 12 }, { lane: "land", at: now + 30 + Math.abs(j - 3) * 32 }),
    );
  };
  engine.cross(raw, BUNGKUS + 168, (dir) => dir === "forward" && !calm && land(engine.time().current + 120));
  return {
    calmClose: (on) => {
      calm = on;
    },
    // `ms` is how long it takes, 0 for at once.
    openPanel: (on, ms = on ? OPEN : SHUT) => {
      const now = engine.time().current;
      hand.run(easeTo, { to: { play: on ? 1 : 0 }, ms: calm ? 1 : Math.max(1, ms), ease: on ? (u) => u : slowing });
      // A push by a finger is taken back at once, or once the panel is gone.
      if (on) hand.run(springTo, { to: { pull: 0 }, stiffness: 300, damping: 32 });
      else hand.run(easeTo, { to: { pull: 0 }, ms: 1 }, { at: now + (calm ? 1 : ms) });
      if (on && ms && !calm) land(now + OPEN * STEP + 100);
    },
    // A finger pushes it back out, `pull` 0 to 1: it follows exactly.
    pushPanel: (pull) => hand.run(easeTo, { to: { pull }, ms: 1 }),
  };
}

// How far the bag has left its corner, 0 to 1.
export const leftAt = (v, { play }) => (play > 0 ? smooth(0.14, STEP, play) : packed(v));

// Where the bag stands and how big it is: `corner` is its pose until the end, `L` the layout with its
// place at the end. `more` is how much a phone's browser has opened up below, `h` the height to cover.
export function bagAt(corner, L, v, hand, more, h, s) {
  const open = hand.play > 0;
  const end = L.bag;
  const m = leftAt(v, hand);
  const size = mix(corner.scale, end.scale, m);
  return {
    x: mix(corner.x, end.x, m) + (open ? hand.pull * m * wide(h, s) : 0),
    y: mix(corner.y, end.y + more / 2, m) - (open ? 0 : 90 * Math.sin(Math.PI * m)),
    rotate: -9 * Math.sin(Math.PI * m),
    scaleX: size,
    scaleY: size,
  };
}
