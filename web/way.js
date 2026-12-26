// The cart's way through the ending: it rolls off to the left with yellow right behind it, and comes in again from the right,
// now small, along the map's main street to its place. All that comes in with it goes by the place of its back.
import { clamp } from "gerak/moves";
import { MAMPIR, PARKED, WIPED } from "./content.js";
import { layout } from "./layout.js";
import { smooth } from "./opening.js";

const BACK = 720 + 330; // the back of the cart's roof, before it leaves
const OFF = 0.25; // it is at speed after this share of its way out, and keeps that speed
const pull = (t) => (t < OFF ? (t * t) / (2 * OFF) : t - OFF / 2) / (1 - OFF / 2);
const bend = (d) => 2600 * (1 - Math.sqrt(1 - Math.min(1, (d / 2200) ** 2))); // how far the yellow's round edge is back, `d` from its middle
const edgeAt = (h, s) => -s - 40 - bend(h / 2); // where it stands to cover the screen
// How far the cart has gone; beyond WIPED it is off the screen, and rolls on.
const leaving = (v, { h, s, b }) => (BACK - edgeAt(h + b, s)) * pull(Math.max(0, v - MAMPIR) / (WIPED - MAMPIR));
// The yellow's edge: it hurries in from the right, then stays just behind the cart.
const wake = (v, room) => BACK - leaving(v, room) + (1500 + room.s - BACK) * (1 - smooth(MAMPIR, MAMPIR + 45, v));
export const yellow = (v, room) => Math.max(edgeAt(room.h + room.b, room.s), wake(v, room));

// The x of the cart's back at the height `y`.
const backAt = (v, room, y) => wake(v, room) + bend(room.h / 2 - y);
// How far something at (x, y) has come out, 0 to 1, since the cart cleared its place.
export const cleared = (v, room, x, y) => clamp((x - backAt(v, room, y)) / (room.e < 0 ? 200 : 330), 0, 1);
// How far something that the cart pulls in is still from its place at (x, y). There the cart lets go of it: it slides on by
// up to `slack`, and settles.
export function towed(v, room, x, y, slack) {
  const far = backAt(v, room, y) + 60 - x;
  return far > 0 ? far : far * Math.exp(far / (slack * Math.E));
}

// Where the cart's wheel is seen, (x, y), and `k`, how many times as big as in the cart's own scene. It changes from its first
// place to the second while it is off the screen. `roll` is how far it has rolled in all, in its picture's units.
export function wayAt(v, room) {
  const { h, s, e } = room;
  const { cart, town } = layout(h, e);
  const gone = leaving(Math.min(v, WIPED), room);
  if (v < WIPED) return { k: 1, x: cart.x - gone, y: cart.foot - 5 * Math.abs(Math.sin(gone / 90)), roll: gone / cart.scale };
  const { x, foot, scale } = town.cart;
  const way = 1440 + s - x + 960 * scale + 20; // from outside the screen
  const left = way * (1 - clamp((v - WIPED) / (PARKED - WIPED), 0, 1)) ** 2; // it slows down all the way
  return { k: scale / cart.scale, x: x + left, y: foot - 3 * Math.abs(Math.sin(left / 60)), roll: gone / cart.scale + (way - left) / scale };
}
