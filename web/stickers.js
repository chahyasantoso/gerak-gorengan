// The shop's accounts, as round stickers on the map. A tap opens the account. Held, a sticker comes off the page; let go in
// the middle of a swing it slides on, turns, bounces off the edges of the screen and sticks wherever it comes to rest.
// Every place is counted from where the layout puts the sticker, so that it stays right when the window changes.
import { clamp, easeTo, kick, mix, springTo } from "gerak/moves";
import { MAMPIR, SOCIALS } from "./content.js";
import { layout } from "./layout.js";
import { smooth } from "./opening.js";

export const STICKER = 150; // across, on a wide window
export const stickerSize = (e) => (e < 0 ? 1.2 : 1);
const SLAPPED = [MAMPIR + 172, MAMPIR + 184]; // when each is stuck on, one after another
const HOLDS = 3.4; // how much the page holds a sliding one back, per second
const FASTEST = 5200; // units a second
const SLIDES = 1500; // ms, by when it lies still

// `n` as it would be if a wall stood at `lo` and one at `hi`, each throwing back what comes.
export function bounced(n, lo, hi) {
  const room = Math.max(1, hi - lo);
  const m = (((n - lo) % (2 * room)) + 2 * room) % (2 * room);
  return lo + (m > room ? 2 * room - m : m);
}

// The slide of a thrown sticker, a move of our own: it starts with the speed the hand had. `box` is where its middle may go.
function slide(t, start, { box }) {
  if (t > SLIDES + 1) return null;
  const share = 1 - Math.exp((-HOLDS * t) / 1000) * (1 - Math.min(1, t / SLIDES)); // of its way
  const far = share / (HOLDS + 1000 / SLIDES);
  const { x: vx = 0, y: vy = 0 } = start.speed;
  const k = Math.min(1, FASTEST / Math.max(1, Math.hypot(vx, vy)));
  // Whole turns, so that it can be read again when it lies still.
  const turns = Math.round((vx * k) / 1900);
  return {
    x: bounced(start.pose.x + vx * k * far, box.left, box.right),
    y: bounced(start.pose.y + vy * k * far, box.top, box.bottom),
    turn: mix(start.pose.turn, 360 * turns, share),
  };
}

export function stickers({ engine, node, page, view, bar, raw }) {
  let room = { h: 900, s: 0, e: 0 };
  let opened = 0;
  const homeOf = (k) => layout(room.h, room.e).stickers[k];
  // Where a sticker's middle may be, counted from its home: all of it stays on the screen.
  const boxOf = (k) => {
    const [home, r] = [homeOf(k), (STICKER / 2) * stickerSize(room.e) + 6];
    return { left: r - room.s - home.x, right: 1440 + room.s - r - home.x, top: r - home.y, bottom: room.h + opened - r - home.y };
  };

  const hands = SOCIALS.map((_, k) => engine.element(node(`hand-sticker-${k}`), { x: 0, y: 0, turn: 0, off: 0 }));
  const all = SOCIALS.map((it, k) =>
    engine.derive(node(`sticker-${k}`), [page, view, bar, hands[k]], ({ v }, { h, s, e }, { open }, hand) => {
      const home = layout(h, e).stickers[k];
      const size = stickerSize(e);
      const r = (STICKER / 2) * size;
      const on = smooth(SLAPPED[0] + k * 9, SLAPPED[1] + k * 9, v);
      return {
        x: clamp(home.x + hand.x, r - s, 1440 + s - r),
        y: clamp(home.y + open / 2 + hand.y, r, h + open - r),
        rotate: it.turn + hand.turn,
        scaleX: size * mix(2, 1, on) * (1 + 0.13 * hand.off),
        scaleY: size * mix(2, 1, on) * (1 + 0.13 * hand.off),
        opacity: Math.min(1, on * 3),
        off: hand.off,
      };
    }),
  );
  let calm = false;
  // It is pressed flat where it lands.
  const press = (k, at = engine.time().current) => !calm && all[k].run(kick, { speed: { scaleX: 1.5, scaleY: -1.9 }, stiffness: 460, damping: 15 }, { lane: "press", at });
  SOCIALS.forEach((_, k) => engine.cross(raw, SLAPPED[1] + k * 9 - 3, (dir) => dir === "forward" && press(k)));
  // Well out of sight they go back to their places.
  engine.cross(raw, MAMPIR + 20, (dir) => dir !== "forward" && hands.forEach((hand) => hand.run(easeTo, { to: { x: 0, y: 0, turn: 0, off: 0 }, ms: 1 })));

  return {
    all,
    calmStickers: (on) => {
      calm = on;
    },
    stickerRoom: (to) => (room = to),
    stickerBar: (open) => (opened = open),
    // The pointer holds sticker `k` at (x, y), in stage units.
    holdSticker: (k, x, y) => {
      const home = homeOf(k);
      hands[k].run(springTo, { to: { x: x - home.x, y: y - home.y - opened / 2 }, stiffness: 1600, damping: 76 });
      hands[k].run(springTo, { to: { off: 1 }, stiffness: 420, damping: 22 });
    },
    pressSticker: (k) => press(k),
    dropSticker: (k) => {
      const now = engine.time().current;
      if (!calm) hands[k].run(slide, { box: boxOf(k) });
      // It is stuck on again once it has lost most of its speed.
      hands[k].run(springTo, { to: { off: 0 }, stiffness: 300, damping: 26 }, { at: now + (calm ? 0 : 420) });
      press(k, now + 540);
    },
  };
}
