// Behind the cart: BIKIN NAGIH, as big as the page, rising from below the screen. Then the customers'
// words scroll up past it like an ordinary page, one unit for each unit scrolled, while the cart stays.
import { clamp, kick } from "gerak/moves";
import { BUNGKUS, GEROBAK, PILE, PRAISE, REVIEWS, REVIEWS_AT, REVIEW } from "./content.js";
import { limeAt } from "./bungkus.js";
import { praiseLine, reviewX } from "./layout.js";
import { smooth } from "./opening.js";

const letterAt = (j) => GEROBAK + 84 + j * 4; // the word starts up while the camera is still backing away
const RISE = 46;
const LANDED = letterAt(PRAISE.word.length - 1) + RISE;

export function reviews({ engine, node, page, view, raw, cam, wheel }) {
  engine.derive(node("praise"), [page], ({ v }) => ({ opacity: v > PILE + 100 && v < BUNGKUS + 172 ? 1 : 0 }));
  const word = [...PRAISE.word].map((c, j) =>
    engine.derive(node(`praise-${j}`), [page, view], ({ v }, { h, e, b }) => {
      const L = praiseLine(h, e)[j];
      const u = clamp((v - letterAt(j)) / RISE, 0, 1) - 1;
      const up = 1 + 2.3 * u * u * u + 1.3 * u * u; // past its place, and back
      return { x: L.x, y: L.top + (h + b + 90 - L.top) * (1 - up), rotate: (j % 2 ? 14 : -14) * (1 - up), wdth: L.wdth };
    }),
  );
  engine.derive(node("mark-pile"), [page, view], ({ v }, { h, s, b }) => ({
    opacity: smooth(PILE + 82, PILE + 92, v) * smooth(150 - s, 250 - s, limeAt(v, h + b, s)),
  }));

  // Word and reviews wait below the screen, drawn and ready, from the pile on.
  REVIEWS.forEach((r, k) => {
    const from = REVIEWS_AT + k * REVIEW;
    engine.derive(node(`review-${k}`), [page, view], ({ v }, { h, e, b }) => ({
      x: reviewX(k, e),
      y: h + b + 30 - (clamp(v - from, 0, 160) / 100) * h,
      opacity: v > PILE + 100 && v < BUNGKUS + 20 ? 1 : 0,
    }));
  });

  // The cart hops as the word lands.
  let calm = false;
  engine.cross(raw, LANDED, (dir) => {
    if (calm || dir !== "forward") return;
    const now = engine.time().current;
    cam.run(kick, { speed: { oy: -330 }, stiffness: 420, damping: 13 }, { lane: "hop" });
    wheel.run(kick, { speed: { rotate: -160 }, stiffness: 90, damping: 9 }, { lane: "hop" });
    word.forEach((el, j) =>
      el.run(kick, { speed: { y: -360, rotate: (j % 2 ? 1 : -1) * 45 }, stiffness: 250, damping: 12 }, { lane: "land", at: now + 40 + j * 24 }),
    );
  });
  return {
    calmReviews: (on) => {
      calm = on;
    },
  };
}
