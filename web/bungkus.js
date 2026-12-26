// Bungkus: a page over the page. A tap on the bag, anywhere, slides it in from the right over the whole screen, with an X
// that closes it. The bag comes out of its corner to the middle, next to the list of what is in it and the button that sends
// the order. Time drives it, not the scroll: `play` goes from 0 (closed) to 1, and a finger pushes it back out by `pull`.
import { easeTo, kick, mix, springTo } from "gerak/moves";
import { CLOSE } from "./content.js";
import { closeLine, layout } from "./layout.js";
import { overshoot, smooth } from "./opening.js";

export const OPEN = 950; // ms
export const SHUT = 560;
const STEP = 0.62; // the share of `play` at which the bag has arrived

// Where the lime's round edge stands to cover the screen, and how far it goes to be out of it.
const edgeAt = (h, s) => -s - 40 - 2600 * (1 - Math.sqrt(1 - Math.min(1, (h / 4400) ** 2)));
const wide = (h, s) => 1500 + s - edgeAt(h, s);
// Shutting, the list and the bag leave at once and the lime takes its time.
const slowing = (u) => 1 - (1 - u) * (1 - u);

// The lime's left edge.
const edge = (h, s, { play, pull }) => mix(1500 + s, edgeAt(h, s), smooth(0, 0.42, play)) + pull * wide(h, s);

// `hand` is the panel's: { play, pull }.
export function bungkus({ engine, node, view, bag, hand }) {
  engine.derive(node("field-bungkus"), [view, hand], ({ h, s, b }, hand) => ({ x: edge(h + b, s, hand) }));
  engine.derive(node("mark-bungkus"), [view, hand], ({ h, s, b }, hand) => ({ opacity: 1 - smooth(-30 - s, 40 - s, edge(h + b, s, hand)) }));

  const text = [...CLOSE.text];
  const n = text.length;
  const word = text.map((c, j) =>
    // From the right, as the lime uncovers their places.
    engine.derive(node(`close-${j}`), [view, hand], ({ h, s, e, b }, { play, pull }) => {
      const L = closeLine(h, e)[j];
      const up = overshoot((play - 0.3 - (n - 1 - j) * 0.03) / 0.29);
      return { x: L.x + pull * wide(h + b, s), y: (h + b - 60) * (1 - up), rotate: (j % 2 ? 22 : -22) * (1 - up), wdth: L.wdth };
    }),
  );

  // The list and the shop's details come in from the sides, the X rolls in.
  const come = (name, from, start, pose) =>
    engine.derive(node(name), [view, hand], ({ h, s, b }, { play, pull }) => {
      const u = smooth(start, start + 0.29, play);
      return { x: from * (1 - u) + pull * wide(h + b, s), ...pose(u) };
    });
  come("receipt", 90, 0.5, (u) => ({ opacity: u }));
  come("shop", -90, 0.55, (u) => ({ opacity: u }));
  come("shut", 150, 0.5, (u) => ({ rotate: 270 * (1 - u), shown: u }));

  // The bag is set down: it squashes, and the word jumps.
  let calm = false;
  const land = (now) => {
    bag.run(kick, { speed: { scaleY: -1.7, scaleX: 1.1 }, stiffness: 380, damping: 13 }, { lane: "hop", at: now });
    word.forEach((el, j) =>
      el.run(kick, { speed: { y: -420, rotate: (j % 2 ? 1 : -1) * 60 }, stiffness: 250, damping: 12 }, { lane: "land", at: now + 30 + Math.abs(j - 3) * 32 }),
    );
  };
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
export const leftAt = ({ play }) => smooth(0.14, STEP, play);

// Where the bag stands and how big it is: `corner` is its pose while Bungkus is closed, `L` the layout with its place in
// it. `more` is how much a phone's browser has opened up below, `h` the height to cover.
export function bagAt(corner, L, hand, more, h, s) {
  const open = L.bag;
  const m = leftAt(hand);
  const size = mix(corner.scale, open.scale, m);
  return {
    x: mix(corner.x, open.x, m) + hand.pull * m * wide(h, s),
    y: mix(corner.y, open.y + more / 2, m),
    rotate: -9 * Math.sin(Math.PI * m),
    scaleX: size,
    scaleY: size,
  };
}
