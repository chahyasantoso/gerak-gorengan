// The ending. The cart drives on to its place: yellow rolls in behind it, a street opens under its wheel, and the camera
// backs away until that street lies on a map of the neighbourhood and the cart is the pin on it. MAMPIR! pops up from behind
// the map, the sign that says whether the shop is open drops down on its string, and the stickers are slapped on (stickers.js).
// The cart and the heaps in it are moved by the camera (gerobak.js), so the map only has to keep the street under the wheel.
import { easeTo, kick, mix, springTo } from "gerak/moves";
import { MAMPIR, PARKED, TOWN, VISIT } from "./content.js";
import { CAPS, behind, layout, visitLine } from "./layout.js";
import { overshoot, smooth } from "./opening.js";
import { giveWay } from "./type.js";

export const WIPED = MAMPIR + 66; // the yellow lies over all that was there
const STREET_OPENS = [MAMPIR + 58, MAMPIR + 112];
const LETTERS = MAMPIR + 106;
const LANDED = MAMPIR + 168; // the last letter stands
const SIGN = [MAMPIR + 148, MAMPIR + 178];
const DETAILS = [MAMPIR + 146, MAMPIR + 176];

// How far the cart is on its way, and where that is on the screen: its wheel at (x, y), `k` times as big as in the cart's
// own scene. `zoom` is how much larger than at the end the map is seen.
export function wayAt(v, h, e) {
  const { cart, town } = layout(h, e);
  const on = smooth(MAMPIR + 10, PARKED, v);
  const k = (town.cart.scale / cart.scale) ** on;
  return { on, k, x: mix(cart.x, town.cart.x, on), y: mix(cart.foot, town.cart.foot, on), zoom: (town.zoom * k * cart.scale) / town.cart.scale };
}
// The road is not smooth: nine bumps, and none once it stands.
export const bumpAt = (on) => 5 * Math.abs(Math.sin(on * 9 * Math.PI));

// `pushers` are the stickers: the word gives way to them.
export function mampir({ engine, node, page, view, bar, raw, cam, wheel, pushers }) {
  engine.derive(node("field-mampir"), [page, view], ({ v }, { h, s, b }) => ({ x: mix(1500 + s, behind(h + b, s), smooth(MAMPIR, WIPED, v)) }));

  // The map's window stands still around the wheel, and opens from the line of the street.
  // Its top edge keeps its place under the word when a phone's browser opens up below; its foot goes along with the screen's.
  const frame = engine.derive(node("town"), [page, view, bar], ({ v }, { h, e, b }, { open }) => ({
    y: wayAt(v, h, e).y - layout(h, e).town.cart.foot,
    more: open - b,
    shut: 1 - smooth(...STREET_OPENS, v),
    opacity: v > STREET_OPENS[0] ? 1 : 0,
  }));
  engine.derive(node("peta"), [page, view, bar], ({ v }, { h, s, e }, { open }) => {
    const { on, x, zoom } = wayAt(v, h, e);
    const { top, cart } = layout(h, e).town;
    return { x: x + s - zoom * (TOWN.x + TOWN.drive * (1 - on)), y: cart.foot + open / 2 - top - zoom * TOWN.street, scale: zoom };
  });

  // Each letter pops up from behind the map's top edge, first the one nearest to where the cart comes from.
  const text = [...VISIT.word];
  const n = text.length;
  const word = text.map((c, j) => {
    const at = LETTERS + (n - 1 - j) * 4;
    return engine.derive(node(`visit-${j}`), [page, view, frame, ...pushers], ({ v }, { h, e }, { y }, ...others) => {
      const L = visitLine(h, e)[j];
      const { visit, town } = layout(h, e);
      const hidden = town.top + y + 30 - (visit.mid - (CAPS / 2) * visit.size);
      const up = overshoot((v - at) / (LANDED - LETTERS - (n - 1) * 4));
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
