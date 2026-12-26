// The zoom out. The camera backs away from the pile until it lies on the shelf of a cart. The cart is
// drawn in two layers, so that the heaps stand inside it: in front of its back posts, behind the front.
import { mix } from "gerak/moves";
import { CART, GEROBAK, HEAPS, TOWN } from "./content.js";
import { WIPED, bumpAt, wayAt } from "./mampir.js";
import { CLOSER, across, growth, layout } from "./layout.js";
import { smooth } from "./opening.js";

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
export function cameraAt(v, h, e, open = 0) {
  const { cart } = layout(h, e);
  const { middle, size } = reach(e, cart.scale);
  const near = Math.exp(Math.log(size) * smooth(GEROBAK, GEROBAK + 165, v));
  const out = (1 - near) / (1 - size); // straight in `near`, so the zoom keeps one still point
  const ox = (cart.x - 720 - (middle - 720) * size) * out;
  const oy = (cart.y - h - FOOT * size + open / 2) * out;
  // At the end it backs away once more, now about the cart's wheel, which goes to its place on the map meanwhile.
  const { on, k, x, y } = wayAt(v, h, e);
  const { town } = layout(h, e);
  return {
    k: near * k,
    out,
    roll: (on * TOWN.drive * town.zoom) / town.cart.scale,
    ox: x - 720 + k * (720 + ox - cart.x),
    oy: y + (open / 2) * out - h + k * (h + oy - cart.foot - (open / 2) * out) - bumpAt(on),
  };
}
export const seen = (cam, h, x, y) => ({ x: 720 + (x - 720) * cam.k + cam.ox, y: h + (y - h) * cam.k + cam.oy });

export function gerobak({ engine, node, page, view, cam }) {
  // The pasar malam: a strip across the page that opens behind the cart. The market is far away, so it
  // shrinks less as the camera backs away, and drifts more slowly when the cart drives off. Until it is seen it is
  // open, so that it can be drawn ahead (page.js).
  engine.derive(node("strip"), [page], ({ v }) => ({
    shut: v > GEROBAK + 14 ? 1 - smooth(GEROBAK + 14, GEROBAK + 120, v) : 0,
    opacity: v > GEROBAK + 14 && v < WIPED ? 1 : 0,
  }));
  engine.derive(node("market"), [cam], (c) => ({ x: -0.03 * c.roll, scale: 1.3 - 0.3 * c.out }));
  // The cart is nearer than the pile, so it comes in from further outside the screen.
  const front = engine.derive(node("cart"), [page, cam, view], ({ v }, c, { h, e }) => {
    const { cart } = layout(h, e);
    const { middle, size } = reach(e, cart.scale);
    return {
      ...seen(c, h, middle, h + foot(c.out)),
      scale: cart.scale * (c.k / size) * (1.6 - 0.6 * c.out),
      opacity: smooth(GEROBAK, GEROBAK + 6, v),
    };
  });
  engine.derive(node("cart-back"), [front], (c) => ({ ...c }));
  // The wheel turns as far as the cart has rolled: 232 is its radius in the picture.
  const wheel = engine.derive(node("wheel"), [cam], (c) => ({ rotate: (-c.roll / 232) * (180 / Math.PI) }));
  return { wheel };
}
