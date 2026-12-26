// The claw of the claw machine (version.js). It hangs on a cord from a trolley that is out of sight above the screen.
// It rides in from the left once the pile is nearly ready, and is gone at the right before the camera backs away.
// Its places are stage units, as the heaps' are. What it does, and when, is up to mesin.js: every move here returns how long
// it takes, in ms.
import { clamp, ease, easeTo, kick, mix, springTo } from "gerak/moves";
import { GEROBAK, PILE } from "./content.js";
import { RAIL, SHOWS } from "./gerobak.js";
import { layout } from "./layout.js";
import { overshoot, smooth } from "./opening.js";

export const CORD = 600; // how long the cord is drawn; it stretches from there
const HELD = 135; // the middle of what the claw holds, below its hinges
export const MOST = 3; // pieces that are seen in it, however many it brings
const CROWN = 128; // from its hinges up to where the cord is fixed
const ROOF = -140; // where the trolley runs
const ASIDE = 240; // so far outside the screen nothing of the claw is seen
const COMES = [PILE + 104, PILE + 166];
const GOES = [GEROBAK - 34, GEROBAK + 2];
export const CLAW_WORKS = [COMES[0] + 24, GOES[0]]; // when gorengan can be picked with it
const DECK = [PILE + 64, PILE + 116]; // the deck rises,
const CONTROLS_GO = [GEROBAK - 28, GEROBAK + 2]; // its stick and button sink again
const WIDE_OPEN = 15; // degrees either way from how the prongs are drawn
const SHUT = -9;
const SWAY = { stiffness: 40, damping: 3.4 }; // a pendulum: slow, and it goes on for a while
// How the pieces lie in it, for one, two and three of them: x, y from the middle, size.
export const NEST = [[[0, 0, 1.04]], [[-34, 14, 0.86], [36, -8, 0.86]], [[-38, 22, 0.78], [38, 16, 0.78], [2, -48, 0.78]]];

export function capit({ engine, node, page, view, bar, cart }) {
  const trolley = engine.element(node("claw-trolley"), { x: 720 });
  const sway = engine.element(node("claw-sway"), { d: 0 }); // how far it swings out sideways
  const arm = engine.element(node("claw-arm"), { down: 0, open: 0.55 });
  let place = layout(900, 0).machine; // for the window's shape
  let goal = 720; // where the trolley is, or is going
  let calm = false;

  const along = ([a, b], v) => clamp((v - a) / (b - a), 0, 1);
  const claw = engine.derive(node("claw"), [page, view, trolley, sway, arm], ({ v }, { h, e, s }, { x }, { d }, { down }) => {
    const { idle, size: scale } = layout(h, e).machine;
    const came = overshoot(along(COMES, v));
    const left = smooth(...GOES, v);
    const from = mix(mix(-s - ASIDE, x, came), 1440 + s + ASIDE, left);
    const y = idle + down;
    const lag = 150 * (Math.sin(Math.PI * along(COMES, v)) + Math.sin(Math.PI * along(GOES, v))); // it trails behind
    const out = clamp(d - lag, -190, 190) * scale;
    const long = y - ROOF;
    return { x: from + out, y, from, long: Math.hypot(out, long), rotate: (-Math.atan2(out, long) * 180) / Math.PI, scale, near: e < 0 ? 0.28 : 0.75 };
  });
  engine.derive(node("capit"), [claw], ({ x, y, rotate, scale }) => ({ x, y, rotate, scale }));
  engine.derive(node("capit-kabel"), [claw], ({ from, long, rotate, scale }) => ({ x: from, y: ROOF, rotate, scaleX: scale, scaleY: Math.max(0, long - CROWN * scale) / CORD }));
  engine.derive(node("capit-troli"), [claw], ({ from }) => ({ x: from, y: ROOF }));
  const angle = ({ open }) => mix(SHUT, WIDE_OPEN, open);
  engine.derive(node("capit-kiri"), [arm], (a) => ({ rotate: angle(a) }));
  engine.derive(node("capit-kanan"), [arm], (a) => ({ rotate: -angle(a) }));
  engine.derive(node("capit-belakang"), [arm], ({ open }) => ({ scaleY: mix(1.02, 0.95, open) }));
  engine.derive(node("mesin"), [page], ({ v }) => ({ opacity: v > PILE && v < GEROBAK + SHOWS ? 1 : 0 }));
  engine.derive(node("meja"), [page, view, bar, cart], ({ v }, { h, e }, { open }, c) => {
    const { deck } = layout(h, e).machine;
    // Under the cart as that appears, then the cart is there in its place.
    if (v > GEROBAK) return { y: c.y + RAIL * c.scale - (h - deck) };
    return { y: open + (deck + 220) * (1 - overshoot(along(DECK, v))) };
  });
  engine.derive(node("kendali"), [page], ({ v }) => ({ y: 340 * smooth(...CONTROLS_GO, v) }));
  const stick = engine.element(node("tuas"), { rotate: 0 });
  const cap = engine.element(node("tekan"), { y: 0 });
  const held = Array.from({ length: MOST }, (_, k) => engine.element(node(`isi-${k}`), { x: 0, y: HELD, scale: 1, opacity: 0 }));

  const now = () => engine.time().current;
  // The trolley sets off by `speed` units a second, or brakes: what hangs on it lags behind.
  const tug = (speed, at) => !calm && sway.run(kick, { speed: { d: clamp(-speed, -900, 900) }, rest: { d: 0 }, ...SWAY }, { at });
  const lean = (to) => stick.run(springTo, { to: { rotate: 17 * Math.sign(to) }, stiffness: 320, damping: 17 });
  const inside = (x) => clamp(x, place.from, place.to);
  const sink = (down, ms) => {
    arm.run(easeTo, { to: { down }, ms, ease: ease.quadInOut });
    return ms;
  };

  return {
    // What the word gives way to.
    pusher: claw,
    calmClaw: (on) => {
      calm = on;
    },
    clawRoom: ({ h, e }) => {
      place = layout(h, e).machine;
      goal = place.home;
      trolley.run(easeTo, { to: { x: goal }, ms: 1 });
    },
    claw: {
      // It goes to `x`, and the stick on the deck leans the way it goes.
      travel(x, hurry = 1) {
        const far = inside(x) - goal;
        goal += far;
        const ms = far ? clamp(260 + Math.abs(far) * 0.42, 280, 720) * hurry : 0;
        if (!ms) return 0;
        trolley.run(easeTo, { to: { x: goal }, ms, ease: ease.quadInOut });
        const speed = (far / ms) * 1000 * 0.42;
        tug(speed);
        tug(-speed, now() + ms * 0.62);
        lean(far);
        setTimeout(lean, ms * 0.7, 0);
        return ms;
      },
      // It hangs above the cursor.
      follow(x) {
        const far = inside(x) - goal;
        if (Math.abs(far) < 2) return;
        goal += far;
        trolley.run(springTo, { to: { x: goal }, stiffness: 90, damping: 18 });
        tug(far * 1.5);
      },
      // The stick is held to a side: -1, 1, or 0 to stop. `x` is where the claw is then.
      push(side, x) {
        lean(side);
        if (side) {
          goal = side < 0 ? place.from : place.to;
          const ms = Math.max(1, (Math.abs(goal - x) / 820) * 1000);
          trolley.run(easeTo, { to: { x: goal }, ms, ease: ease.linear });
        } else {
          goal = inside(x);
          trolley.run(easeTo, { to: { x: goal }, ms: 90, ease: ease.quadOut });
        }
        tug(side ? side * 330 : 0);
      },
      // Down with its prongs open, until what it will hold is at `y`.
      lower(y, hurry = 1) {
        const down = Math.max(40, y - HELD * place.size - place.idle);
        arm.run(springTo, { to: { open: 1 }, stiffness: 160, damping: 15 });
        return sink(down, (240 + down * 0.42) * hurry);
      },
      raise: (hurry = 1) => sink(0, 430 * hurry),
      close() {
        arm.run(springTo, { to: { open: 0.08 }, stiffness: 420, damping: 19 });
        return 190;
      },
      // `n` pieces are seen in it, of which `old` were in it already: those move up.
      hold(n, old = 0) {
        NEST[n - 1].forEach(([x, y, scale], k) => {
          if (k >= old) held[k].run(easeTo, { to: { x, y: HELD + y, scale: scale * 0.72, opacity: 1 }, ms: 1 });
          held[k].run(springTo, { to: { x, y: HELD + y, scale }, stiffness: 380, damping: 18 }, { at: now() + 2 });
        });
      },
      // It lets go. What was in it is out of it at once: from here on it falls by itself (pile.js).
      open() {
        arm.run(springTo, { to: { open: 0.9 }, stiffness: 520, damping: 17 });
        arm.run(springTo, { to: { open: 0.55 }, stiffness: 90, damping: 16 }, { at: now() + 380 });
        for (const el of held) el.run(easeTo, { to: { opacity: 0 }, ms: 1 });
        return 160;
      },
      press: () => !calm && cap.run(kick, { speed: { y: 420 }, stiffness: 900, damping: 32 }),
    },
  };
}
