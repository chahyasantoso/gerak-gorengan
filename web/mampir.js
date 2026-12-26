// The ending. The cart rolls off to the left and pulls yellow in behind it, with a map of the neighbourhood on it. All that
// stands there is uncovered by the cart as it goes: MAMPIR! pops up letter by letter right behind it, then the address, the
// hours and the buttons. The sign that says whether the shop is open drops down on its string and sways in the wind, and the
// stickers are slapped on (stickers.js). Then the cart comes in again from the right, now small, along the map's main street
// to its place: it is the pin on the map. The camera (gerobak.js) moves the cart, and all that lies in it, by `wayAt`.
import { clamp, easeTo, kick, oscillate, springTo } from "gerak/moves";
import { MAMPIR, PARKED, STAGE, TOWN, VISIT, WIPED } from "./content.js";
import { CAPS, layout, visitLine } from "./layout.js";
import { overshoot, smooth } from "./opening.js";
import { giveWay } from "./type.js";

const LANDED = WIPED + 14; // the last letter stands
const SIGN = [MAMPIR + 48, MAMPIR + 78];

const BACK = 720 + 330; // the back of the cart's roof, before it leaves
const OFF = 0.25; // it is at speed after this share of its way out, and keeps that speed
const pull = (t) => (t < OFF ? (t * t) / (2 * OFF) : t - OFF / 2) / (1 - OFF / 2);
const bend = (d) => 2600 * (1 - Math.sqrt(1 - Math.min(1, (d / 2200) ** 2))); // how far the yellow's round edge is back, `d` from its middle
const edgeAt = (h, s) => -s - 40 - bend(h / 2); // where it stands to cover the screen
// How far the cart has gone; beyond WIPED it is off the screen, and rolls on.
const leaving = (v, { h, s, b }) => (BACK - edgeAt(h + b, s)) * pull(Math.max(0, v - MAMPIR) / (WIPED - MAMPIR));
// The yellow's edge: it hurries in from the right, then stays just behind the cart.
const wake = (v, room) => BACK - leaving(v, room) + (1500 + room.s - BACK) * (1 - smooth(MAMPIR, MAMPIR + 45, v));
// Up to where the cart has rolled out what lies on the yellow, a little behind that edge.
const rolledTo = (v, room) => wake(v, room) + bend((room.h + room.b) / 2) + 60;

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

// `pushers` are the stickers: the word gives way to them, once they are there.
export function mampir({ engine, node, page, view, bar, raw, cam, wheel, pushers }) {
  engine.derive(node("field-mampir"), [page, view], ({ v }, room) => ({ x: Math.max(edgeAt(room.h + room.b, room.s), wake(v, room)) }));

  // The cart rolls out the map behind it, then the address, the hours and the buttons. The map's top edge keeps its place
  // under the word when a phone's browser opens up below; its foot goes along with the screen's.
  engine.derive(node("town"), [page, view, bar], ({ v }, room, { open }) => ({
    more: open - room.b,
    rolled: Math.max(0, rolledTo(v, room) - layout(room.h, room.e).town.left),
    opacity: v > MAMPIR ? 1 : 0,
  }));
  engine.derive(node("visit"), [page, view], ({ v }, room) => ({ rolled: Math.max(0, rolledTo(v, room) - STAGE.left + room.e) }));
  engine.derive(node("peta"), [view, bar], ({ h, e }, { open }) => {
    const { left, top, cart, zoom } = layout(h, e).town;
    return { x: cart.x - left - zoom * TOWN.x, y: cart.foot + open / 2 - top - zoom * TOWN.street, scale: zoom };
  });

  // Each letter pops up from behind the map's top edge, and at the same height beside it, as soon as the cart has cleared its place.
  const text = [...VISIT.word];
  const n = text.length;
  const word = text.map((c, j) => {
    return engine.derive(node(`visit-${j}`), [page, view, ...pushers], ({ v }, room, ...others) => {
      const { h, e } = room;
      const L = visitLine(h, e)[j];
      const { visit, town } = layout(h, e);
      const hidden = town.top + 30 - (visit.mid - (CAPS / 2) * visit.size);
      const u = clamp((L.x - bend(room.h / 2 - visit.mid) - wake(v, room)) / (e < 0 ? 200 : 330), 0, 1);
      const up = overshoot(u);
      const pose = { x: L.x, y: hidden * (1 - up), rotate: (j % 2 ? 16 : -16) * (1 - up), wdth: L.wdth, opacity: u > 0 ? 1 : 0 };
      for (const other of others) {
        const push = giveWay(L.x + L.w / 2, visit.mid, other.x, other.y, 300, other.opacity);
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
  engine.cross(raw, LANDED, (dir) => {
    if (calm || dir !== "forward") return;
    const now = engine.time().current;
    word.forEach((el, j) =>
      el.run(kick, { speed: { y: -400, rotate: (j % 2 ? 1 : -1) * 55 }, stiffness: 250, damping: 12 }, { lane: "land", at: now + (n - 1 - j) * 30 }),
    );
  });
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
  };
}
