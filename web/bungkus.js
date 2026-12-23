// The end. The cart rolls off to the left and pulls the last review away with it; lime follows. The bag
// comes to the middle, next to the list of what is in it and the button that sends the order.
// There is one such page, and two ways to it: the scroll brings it at the end, and a tap on the bag, anywhere
// before that, slides it in from the right as a sidebar, with a strip of the page still in view, an X that
// closes it and AMBIL that goes to the pile. Then time drives it, not the
// scroll: `play` goes from 0 (closed) to 1, and a finger pushes it back out by `pull`.
import { clamp, ease, easeTo, kick, mix, springTo } from "gerak/moves";
import { BUNGKUS, CLOSE } from "./content.js";
import { behind, closeLine, layout } from "./layout.js";
import { smooth } from "./opening.js";

const BACK = 720 + 330; // the back of the cart's roof as it stands
const OPEN = 950; // ms
export const SHUT = 400;
const STEP = 0.62; // the share of `play` at which the bag has arrived

// How far the cart has rolled, in stage units; `h` is the height to cover, `s` the room at each side.
export const rollAt = (v, h, s) => Math.max(1290 + 1.4 * s, BACK - behind(h, s)) * smooth(BUNGKUS, BUNGKUS + 170, v);
// The left edge of the lime: it hurries in from the right, then stays just behind the cart.
export function limeAt(v, h, s) {
  return BACK - rollAt(v, h, s) + (1500 + s - BACK) * (1 - smooth(BUNGKUS, BUNGKUS + 62, v));
}
// How far the bag has come from its corner to the middle.
export const packed = (v) => smooth(BUNGKUS + 70, BUNGKUS + 172, v);
const wide = (h, e) => layout(h, e).panel.right + 40 - layout(h, e).panel.edge;

// `hand` is the panel's: { play, pull }.
export function bungkus({ engine, node, page, view, raw, bag, hand }) {
  engine.derive(node("scrim"), [hand], ({ play, pull }) => ({ opacity: smooth(0, 0.4, play) * (1 - 0.8 * pull) }));
  engine.derive(node("field-bungkus"), [page, view, hand], ({ v }, { h, s, e, b }, { play, pull }) => ({
    x: play > 0 ? mix(1500 + Math.max(s, e), layout(h, e).panel.edge, smooth(0, 0.42, play)) + pull * wide(h, e) : limeAt(v, h + b, s),
  }));
  engine.derive(node("mark-bungkus"), [page, view], ({ v }, { h, s, b }) => ({ opacity: 1 - smooth(-30 - s, 40 - s, limeAt(v, h + b, s)) }));

  const text = [...CLOSE.text];
  const n = text.length;
  const word = text.map((c, j) => {
    // From the right, as the lime uncovers their places.
    const at = BUNGKUS + 84 + (n - 1 - j) * 8;
    return engine.derive(node(`close-${j}`), [page, view, hand], ({ v }, { h, e, b }, { play, pull }) => {
      const L = closeLine(h, e, play > 0)[j];
      const u = clamp(play > 0 ? (play - 0.3 - (n - 1 - j) * 0.03) / 0.29 : (v - at) / 54, 0, 1) - 1;
      const up = 1 + 2.3 * u * u * u + 1.3 * u * u;
      return { x: L.x + pull * wide(h, e), y: (h + b - 60) * (1 - up), rotate: (j % 2 ? 22 : -22) * (1 - up), wdth: L.wdth };
    });
  });

  const come = (name, from, at, start) =>
    engine.derive(node(name), [page, view, hand], ({ v }, { h, e }, { play, pull }) => {
      const u = play > 0 ? smooth(start, start + 0.3, play) : smooth(at, at + 34, v);
      return { x: from * (1 - u) + pull * wide(h, e), opacity: u };
    });
  come("receipt", 90, BUNGKUS + 140, 0.5);
  come("shop", -90, BUNGKUS + 150, 0.55);

  // The sidebar's own buttons: AMBIL slides in, and the X rolls in after it, where the small bag was.
  const only = (name, from, turn, start) =>
    engine.derive(node(name), [view, hand], ({ h, e }, { play, pull }) => {
      const u = smooth(start, start + 0.28, play);
      return { x: from * (1 - u) + pull * wide(h, e), rotate: turn * (1 - u), shown: u };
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
    openPanel: (on) => {
      const now = engine.time().current;
      hand.run(easeTo, { to: { play: on ? 1 : 0 }, ms: calm ? 1 : on ? OPEN : SHUT, ease: ease.linear });
      // A push by a finger is taken back at once, or once the panel is gone.
      if (on) hand.run(springTo, { to: { pull: 0 }, stiffness: 300, damping: 32 });
      else hand.run(easeTo, { to: { pull: 0 }, ms: 1 }, { at: now + SHUT });
      if (on && !calm) land(now + OPEN * STEP + 100);
    },
    // A finger pushes it back out, `pull` 0 to 1: it follows exactly.
    pushPanel: (pull) => hand.run(easeTo, { to: { pull }, ms: 1 }),
  };
}

// Where the bag stands and how big it is: `corner` is its pose until the end (`small` is 1 while it hangs at the top), `L` the layout with its
// place at the end and in the panel. `more` is how much a phone's browser has opened up below.
export function bagAt(corner, L, v, { play, pull }, more = 0) {
  const open = play > 0;
  const end = open ? L.panel.bag : L.bag;
  const m = open ? smooth(0.14, STEP, play) : packed(v);
  const size = mix(corner.scale, end.scale, m);
  return {
    x: mix(corner.x, end.x, m) + (open ? pull * m * (L.panel.right + 40 - L.panel.edge) : 0),
    y: mix(corner.y, end.y + more / 2, m) - (open ? 0 : 90 * Math.sin(Math.PI * m)),
    rotate: corner.rotate * (1 - m) - 9 * Math.sin(Math.PI * m),
    scaleX: size,
    scaleY: size,
    small: corner.small * (1 - m), // its label shows when this is 0, its count when it is 1
  };
}
