// The ending. The cart rolls off to the left and pulls yellow in behind it, and a map of the neighbourhood that slides on a
// little and settles. MAMPIR! pops up letter by letter right behind the cart, and so does all that stands beside the map
// (visit.js). The places on the map pop up one after another, and the sign that says whether the shop is open drops down on its
// string and sways in the wind. Then the cart comes in again from the right, now small, along the map's main street to its
// place: it is the pin on the map. The camera (gerobak.js) moves the cart, and all that lies in it, by `wayAt` (way.js).
import { clamp, easeTo, kick, mix, oscillate, springTo } from "gerak/moves";
import { MAMPIR, ON_MAP, PARKED, TOWN, VISIT, WIPED } from "./content.js";
import { CAPS, layout, visitLine } from "./layout.js";
import { overshoot, smooth } from "./opening.js";
import { cleared, towed, yellow } from "./way.js";

const LANDED = WIPED + 14; // the last letter stands
const SIGN = [MAMPIR + 48, MAMPIR + 78];
const SLACK = 34; // how far the map slides on when the cart lets go of it
const FLIGHT = { pan: 240, zoom: 1.22 }; // from where the map is looked at first: so far to the right of the cart's place, and so near
const POPS = { from: MAMPIR + 52, each: 6, take: 22 }; // when the places pop up, one after another

export function mampir({ engine, node, page, view, bar, raw, cam, wheel }) {
  engine.derive(node("field-mampir"), [page, view], ({ v }, room) => ({ x: yellow(v, room) }));

  // The map hangs at the cart's back like a sheet, a little askew, until it lies in its place. Its top edge keeps its place
  // under the word when a phone's browser opens up below; its foot goes along with the screen's.
  engine.derive(node("town"), [page, view, bar], ({ v }, room, { open }) => {
    const { left, top, bottom } = layout(room.h, room.e).town;
    const x = towed(v, room, left, (top + bottom) / 2, SLACK);
    return { more: open - room.b, x, rotate: 5 * smooth(0, 700, x), opacity: v > MAMPIR ? 1 : 0 };
  });
  // It is looked at from nearer and further along the street at first, and on the way to the cart's place all the while.
  engine.derive(node("peta"), [page, view, bar], ({ v }, { h, e }, { open }) => {
    const { left, top, cart, zoom } = layout(h, e).town;
    const away = (1 - clamp((v - MAMPIR - 20) / (PARKED - MAMPIR - 20), 0, 1)) ** 2;
    const scale = zoom * mix(1, FLIGHT.zoom, away);
    return { x: cart.x - left - FLIGHT.pan * away - scale * TOWN.x, y: cart.foot + open / 2 - top - scale * TOWN.street, scale };
  });
  const places = ON_MAP.map((it, k) =>
    engine.derive(node(`place-${it.id}`), [page], ({ v }) => {
      const up = overshoot((v - POPS.from - k * POPS.each) / POPS.take);
      return { x: it.x, y: it.y, scale: up, rotate: (k % 2 ? 40 : -40) * (1 - up) };
    }),
  );

  // Each letter pops up from behind the map's top edge, and at the same height beside it, as soon as the cart has cleared its place.
  const text = [...VISIT.word];
  const n = text.length;
  const word = text.map((c, j) =>
    engine.derive(node(`visit-${j}`), [page, view], ({ v }, room) => {
      const { h, e } = room;
      const L = visitLine(h, e)[j];
      const { visit, town } = layout(h, e);
      const hidden = town.top + 30 - (visit.mid - (CAPS / 2) * visit.size);
      const u = cleared(v, room, L.x, visit.mid);
      const up = overshoot(u);
      return { x: L.x, y: hidden * (1 - up), rotate: (j % 2 ? 16 : -16) * (1 - up), wdth: L.wdth, opacity: u > 0 ? 1 : 0 };
    }),
  );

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

  // It brakes: the cart hops, and what is in it with it, and the places near it. Before that the word lands, and the sign swings from its fall.
  engine.cross(raw, PARKED, (dir) => {
    if (calm || dir !== "forward") return;
    cam.run(kick, { speed: { oy: -210 }, stiffness: 420, damping: 13 }, { lane: "hop" });
    wheel.run(kick, { speed: { rotate: -190 }, stiffness: 90, damping: 9 }, { lane: "hop" });
    const now = engine.time().current;
    places.forEach((el, k) => k < 12 && el.run(kick, { speed: { y: -210, rotate: (k % 2 ? 1 : -1) * 120 }, stiffness: 300, damping: 12 }, { lane: "hop", at: now + k * 28 }));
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
