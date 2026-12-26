// The zoom out. The camera backs away from the pile until it lies on the shelf of a cart. The cart is
// drawn in two layers, so that the heaps stand inside it: in front of its back posts, behind the front.
import { mix } from "gerak/moves";
import { CART, GEROBAK, HEAPS } from "./content.js";
import { WIPED, wayAt } from "./mampir.js";
import { CLOSER, across, growth, layout, standAt } from "./layout.js";
import { smooth } from "./opening.js";
import { CAPIT } from "./version.js";

// The cart's counter, from the pile's bottom edge: below it at first, then up to where the heaps'
// feet are on the shelf.
const FOOT = -26;
const foot = (out) => mix(20, FOOT, smooth(0, 0.3, out));
const first = HEAPS[0];
const end = HEAPS[HEAPS.length - 1];
const WINDOW = (CART.inside[2] - CART.inside[0]) * 0.985;
// The whole pile from side to side as it stands in the cart, and the size it has to shrink to to fit.
const reach = (e, scale) => {
  const left = 720 + (across(first.x, e) - 720) * CLOSER - first.w * 0.47 * growth(e);
  const right = 720 + (across(end.x, e) - 720) * CLOSER + end.w * 0.47 * growth(e);
  return { middle: (left + right) / 2, size: (WINDOW * scale) / (right - left) };
};

// The camera, as a pose: `k` the size of everything standing at the pile, (ox, oy) how far it has
// drifted, `out` 0 to 1 how far the zoom is, `roll` how far the cart has rolled at the end, in its picture's units.
export function cameraAt(v, room, open = 0) {
  const { h, e } = room;
  const { cart } = layout(h, e);
  const { middle, size } = reach(e, cart.scale);
  const near = Math.exp(Math.log(size) * smooth(GEROBAK, GEROBAK + 165, v));
  const out = (1 - near) / (1 - size); // straight in `near`, so the zoom keeps one still point
  const ox = (cart.x - 720 - (middle - 720) * size) * out;
  const oy = (cart.y - h - FOOT * size + open / 2) * out;
  // At the end the cart rolls off, and comes back smaller, onto the map: all goes along with its wheel.
  const { k, x, y, roll } = wayAt(v, room);
  return {
    k: near * k,
    out,
    roll,
    ox: x - 720 + k * (720 + ox - cart.x),
    oy: y + (open / 2) * out - h + k * (h + oy - cart.foot - (open / 2) * out),
  };
}
// The cart as the camera starts to back away: its size, and `x` its middle. It is nearer than the pile, so it comes in from
// further outside the screen. In the claw machine it is the machine's deck that turns out to be the cart, so it starts
// large enough for its posts and its roof to be out of sight.
export function cartNear({ h, e, s }) {
  const { cart, machine } = layout(h, e);
  const { middle, size } = reach(e, cart.scale);
  const same = cart.scale / size; // as near as the pile
  if (!CAPIT) return { x: middle, same, scale: 1.6 * same };
  const aside = 740 + s + Math.abs(middle - 720);
  return { x: middle, same, scale: Math.max(1.1 * same, aside / (WINDOW / 2), (h - machine.deck + 20) / (CART.counter - CART.inside[1])) };
}
export const RAIL = CART.inside[3] + 1 - CART.counter; // the top of its body, below the counter
const SHOWS = CAPIT ? 14 : 6; // over how much scrolling it appears

// In the claw machine the heaps stand behind the deck, `lift` higher. While the camera backs away the cart keeps to them:
// from where the deck is, its counter sinks to where their feet are.
function footInMachine({ h, e }, open, near, out) {
  const { deck, lift } = layout(h, e).machine;
  const high = 1 - standAt(e, out);
  return (open - lift) * high + mix(lift - deck - RAIL * near, FOOT, smooth(0, 0.3, out));
}

export const seen = (cam, h, x, y) => ({ x: 720 + (x - 720) * cam.k + cam.ox, y: h + (y - h) * cam.k + cam.oy });

export function gerobak({ engine, node, page, view, bar, cam }) {
  // The pasar malam: a strip across the page that opens behind the cart. The market is far away, so it
  // shrinks less as the camera backs away, and drifts more slowly when the cart drives off. Until it is seen it is
  // open, so that it can be drawn ahead (page.js).
  engine.derive(node("strip"), [page], ({ v }) => ({
    shut: v > GEROBAK + 14 ? 1 - smooth(GEROBAK + 14, GEROBAK + 120, v) : 0,
    opacity: v > GEROBAK + 14 && v < WIPED ? 1 : 0,
  }));
  engine.derive(node("market"), [cam], (c) => ({ x: -0.036 * c.roll, scale: 1.3 - 0.3 * c.out }));
  const front = engine.derive(node("cart"), [page, cam, view, bar], ({ v }, c, room, { open }) => {
    const { x, same, scale } = cartNear(room);
    const down = CAPIT ? footInMachine(room, open, scale, c.out) : foot(c.out);
    return {
      ...seen(c, room.h, x, room.h + down),
      scale: c.k * mix(scale, same, c.out),
      opacity: smooth(GEROBAK, GEROBAK + SHOWS, v),
    };
  });
  // The claw machine's deck hides the shelf inside, and the posts at the back are out of sight, until the camera backs away.
  const back = engine.derive(node("cart-back"), [front, cam], (f, c) => {
    const near = CAPIT ? 1 - smooth(0, 0.25, c.out) : 0;
    return { ...f, y: f.y + RAIL * near * f.scale, scale: f.scale * (1 + 0.35 * near) };
  });
  // The wheel turns as far as the cart has rolled: 232 is its radius in the picture.
  const wheel = engine.derive(node("wheel"), [cam], (c) => ({ rotate: (-c.roll / 232) * (180 / Math.PI) }));
  return { wheel, cart: front, shelf: back };
}
