// What stands beside the map in the ending, and how it comes in behind the leaving cart: the names and the address pop up
// from behind their own lines, the hours are pulled in, packed tight, and open up, "Rute" pops out, and the big button comes up
// from below the screen. What it is made of is in ending.js, where it stands in styles.css.
import { clamp, kick } from "gerak/moves";
import { PARKED, SHOP, SOCIALS } from "./content.js";
import { layout } from "./layout.js";
import { overshoot } from "./opening.js";
import { WMIN, lengthOf, setLine } from "./type.js";
import { cleared, towed } from "./way.js";

const times = [...SHOP.times];
const SLACK = 20; // how far the hours slide on

export function visit({ engine, node, page, view, raw }) {
  // Something at `at(column)`, { x, y }, that comes up as the cart clears its place: `pose(up)`, from 0 to 1 and a little past it.
  const comesUp = (name, at, pose) =>
    engine.derive(node(name), [page, view], ({ v }, room) => {
      const { x, y } = at(layout(room.h, room.e).column);
      return pose(overshoot(cleared(v, room, x, y)));
    });
  // From behind its own line, `far` below it.
  const rises = (far, tilt) => (up) => ({ y: far * (1 - up), rotate: tilt * (1 - up) });

  comesUp("where", ({ left, rows }) => ({ x: left + 60, y: rows.where }), rises(44, 5));
  const address = [...SHOP.address];
  address.forEach((_, j) => comesUp(`address-${j}`, ({ left, width, rows }) => ({ x: left + (0.7 * width * j) / address.length, y: rows.where }), rises(80, j % 2 ? 18 : -18)));
  comesUp("route", ({ left, width, rows }) => ({ x: left + width - 150, y: rows.where }), (up) => ({ scale: up, rotate: 24 * (1 - up) }));
  comesUp("when", ({ left, rows }) => ({ x: left + 60, y: rows.hours }), rises(44, 5));
  SOCIALS.forEach((_, k) => comesUp(`social-${k}`, ({ left, width, rows }) => ({ x: left + width - 100 * (1 - k), y: rows.hours }), rises(60, 8)));
  const go = comesUp("go", ({ left, rows }) => ({ x: left + 160, y: rows.go }), (up) => ({ y: 260 * (1 - up), rotate: -7 * (1 - up) }));

  // The hours: their left end is at the cart's back, and they take what room there is up to the column's right edge.
  const digits = times.map((_, j) =>
    engine.derive(node(`times-${j}`), [page, view], ({ v }, room) => {
      const { left, rows, hours } = layout(room.h, room.e).column;
      const d = towed(v, room, left, rows.hours, SLACK);
      const least = lengthOf(times, times.map(() => WMIN), hours.size);
      const L = setLine(SHOP.times, d, Math.max(hours.width, d + least), hours.size)[j];
      return { x: L.x, y: 0, wdth: L.wdth, rotate: 9 * clamp(d / 300, 0, 1) };
    }),
  );

  // The cart brakes, and all of it jumps.
  let calm = false;
  engine.cross(raw, PARKED, (dir) => {
    if (calm || dir !== "forward") return;
    const now = engine.time().current;
    digits.forEach((el, j) =>
      el.run(kick, { speed: { y: -300, rotate: (j % 2 ? 1 : -1) * 50 }, stiffness: 260, damping: 12 }, { lane: "hop", at: now + (times.length - 1 - j) * 26 }),
    );
    go.run(kick, { speed: { y: -170, rotate: 14 }, stiffness: 300, damping: 13 }, { lane: "hop", at: now + 120 });
  });
  return {
    calmVisit: (on) => {
      calm = on;
    },
  };
}
