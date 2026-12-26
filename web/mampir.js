// The ending. The cart rolls off to the left and pulls yellow in behind it. A street opens on a map of the neighbourhood, and
// along that street the cart comes in again from the right, now small, to its place: it is the pin on the map. MAMPIR! pops up
// from behind the map, the sign that says whether the shop is open drops down on its string and sways in the wind, and the
// stickers are slapped on (stickers.js). The camera (gerobak.js) moves the cart, and all that lies in it, by `wayAt`.
import { clamp, easeTo, kick, oscillate, springTo } from "gerak/moves";
import { MAMPIR, PARKED, TOWN, VISIT } from "./content.js";
import { CAPS, layout, visitLine } from "./layout.js";
import { overshoot, smooth } from "./opening.js";
import { giveWay } from "./type.js";

export const WIPED = MAMPIR + 150; // the cart has left, and the yellow lies over all that was there
const STREET_OPENS = [MAMPIR + 118, MAMPIR + 160];
const COMES = MAMPIR + 146; // the cart, from the right
const LETTERS = MAMPIR + 156;
const LANDED = MAMPIR + 238; // the last letter stands
const SIGN = [MAMPIR + 228, MAMPIR + 258];
const DETAILS = [MAMPIR + 226, MAMPIR + 256];

const BACK = 720 + 330; // the back of the cart's roof, before it leaves
// Where the yellow's round edge stands to cover the screen.
const edgeAt = (h, s) => -s - 40 - 2600 * (1 - Math.sqrt(1 - Math.min(1, (h / 4400) ** 2)));
const leaving = (v, { h, s, b }) => (BACK - edgeAt(h + b, s)) * smooth(MAMPIR, WIPED, v);

// Where the cart's wheel is seen, (x, y), and `k`, how many times as big as in the cart's own scene. It changes from its first
// place to the second while it is off the screen. `roll` is how far it has rolled in all, in its picture's units.
export function wayAt(v, room) {
  const { h, s, e } = room;
  const { cart, town } = layout(h, e);
  const gone = leaving(v, room);
  if (v < COMES) return { k: 1, x: cart.x - gone, y: cart.foot - 5 * Math.abs(Math.sin(gone / 90)), roll: gone / cart.scale };
  const { x, foot, scale } = town.cart;
  const way = 1440 + s - x + 960 * scale + 20; // from outside the screen
  const left = way * (1 - clamp((v - COMES) / (PARKED - COMES), 0, 1)) ** 2; // it slows down all the way
  return { k: scale / cart.scale, x: x + left, y: foot - 3 * Math.abs(Math.sin(left / 60)), roll: gone / cart.scale + (way - left) / scale };
}

// `pushers` are the stickers: the word gives way to them.
export function mampir({ engine, node, page, view, bar, raw, cam, wheel, pushers }) {
  // It hurries in from the right, then stays just behind the cart.
  engine.derive(node("field-mampir"), [page, view], ({ v }, room) => ({
    x: BACK - leaving(v, room) + (1500 + room.s - BACK) * (1 - smooth(MAMPIR, MAMPIR + 62, v)),
  }));

  // The map's window opens from the line of the street. Its top edge keeps its place under the word when a phone's browser
  // opens up below; its foot goes along with the screen's.
  engine.derive(node("town"), [page, view, bar], ({ v }, { b }, { open }) => ({
    more: open - b,
    shut: 1 - smooth(...STREET_OPENS, v),
    opacity: v > STREET_OPENS[0] ? 1 : 0,
  }));
  engine.derive(node("peta"), [view, bar], ({ h, s, e }, { open }) => {
    const { top, cart, zoom } = layout(h, e).town;
    return { x: cart.x + s - zoom * TOWN.x, y: cart.foot + open / 2 - top - zoom * TOWN.street, scale: zoom };
  });

  // Each letter pops up from behind the map's top edge, first the one nearest to where the cart comes from.
  const text = [...VISIT.word];
  const n = text.length;
  const word = text.map((c, j) => {
    const at = LETTERS + (n - 1 - j) * 6;
    return engine.derive(node(`visit-${j}`), [page, view, ...pushers], ({ v }, { h, e }, ...others) => {
      const L = visitLine(h, e)[j];
      const { visit, town } = layout(h, e);
      const hidden = town.top + 30 - (visit.mid - (CAPS / 2) * visit.size);
      const up = overshoot((v - at) / (LANDED - LETTERS - (n - 1) * 6));
      const pose = { x: L.x, y: hidden * (1 - up), rotate: (j % 2 ? 16 : -16) * (1 - up), wdth: L.wdth, opacity: v > at ? 1 : 0 };
      for (const other of others) {
        const push = giveWay(L.x + L.w / 2, visit.mid, other.x, other.y, 300, 1);
        pose.x += push.x;
        pose.y += push.y;
        pose.rotate += push.rotate;
      }
      return pose;
    });
  });

  const side = engine.element(node("sign-side"), { turned: 1 }); // 1 seen from the front, 0 from the side
  const sign = engine.derive(node("sign"), [page, view, side], ({ v }, { h, e }, { turned }) => {
    const at = layout(h, e).sign;
    return { x: at.x, y: at.y - 700 * (1 - overshoot((v - SIGN[0]) / (SIGN[1] - SIGN[0]))), rotate: 3, scaleX: at.scale * turned, scaleY: at.scale };
  });
  engine.derive(node("visit"), [page], ({ v }) => {
    const u = smooth(...DETAILS, v);
    return { x: -110 * (1 - u), opacity: u };
  });

  let calm = false;
  const swing = (speed) => !calm && sign.run(kick, { speed: { rotate: speed }, stiffness: 46, damping: 2.2 }, { lane: "swing" });
  // A light wind: two slow swings that never quite meet, so that it does not look like a clock. It only blows while the sign
  // can be seen, so that otherwise nothing is drawn.
  const WIND = { wind: { by: { rotate: 3.4 }, ms: 3400 }, gust: { by: { rotate: 1.7 }, ms: 5300 } };
  let hangs = false;
  let covered = false;
  let blows = false;
  function wind() {
    const on = hangs && !covered && !calm;
    if (on === blows) return;
    blows = on;
    for (const [lane, params] of Object.entries(WIND)) {
      if (on) sign.run(oscillate, params, { lane });
      else sign.release(lane, { ms: 400 });
    }
  }
  engine.cross(raw, SIGN[0], (dir) => {
    hangs = dir === "forward";
    wind();
  });

  // It brakes: the cart hops, and what is in it with it. Then the word lands, and the sign swings from its fall.
  engine.cross(raw, PARKED, (dir) => {
    if (calm || dir !== "forward") return;
    cam.run(kick, { speed: { oy: -210 }, stiffness: 420, damping: 13 }, { lane: "hop" });
    wheel.run(kick, { speed: { rotate: -190 }, stiffness: 90, damping: 9 }, { lane: "hop" });
  });
  const land = (at = engine.time().current) =>
    calm ||
    word.forEach((el, j) =>
      el.run(kick, { speed: { y: -400, rotate: (j % 2 ? 1 : -1) * 55 }, stiffness: 250, damping: 12 }, { lane: "land", at: at + (n - 1 - j) * 30 }),
    );
  engine.cross(raw, LANDED, (dir) => dir === "forward" && land());
  engine.cross(raw, SIGN[1] - 4, (dir) => dir === "forward" && swing(130));

  return {
    word,
    calmEnd: (on) => {
      calm = on;
      wind();
    },
    // Bungkus lies over it.
    coverEnd: (on) => {
      covered = on;
      wind();
    },
    // A flick sets the sign swinging; `speed` in degrees a second.
    swing,
    // It is turned round, and `half()` is called while it is seen from the side.
    turnSign: (half) => {
      if (calm) return half();
      const now = engine.time().current;
      side.run(easeTo, { to: { turned: 0 }, ms: 170 });
      side.run(springTo, { to: { turned: 1 }, stiffness: 210, damping: 13 }, { at: now + 180 });
      setTimeout(half, 172);
    },
    // A piece lands in the bag here too, and the word jumps.
    jump: land,
  };
}
