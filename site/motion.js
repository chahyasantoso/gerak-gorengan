// All motion for section 1 (fry), section 2 (menu), section 3 (glass case) and the moves between.
// A gerak motion module: no browser globals; the page calls the inputs.
//
// The rule: what moves the page or the camera follows the scroll; what happens inside a
// section is triggered by the scroll and then plays on its own clock.
import { clamp, ease, easeTo, kick, mix, springTo } from "gerak/moves";
import {
  CASE,
  DOT_BOUNDS,
  DROP,
  FRAMES,
  HERO,
  LAND,
  MENU,
  OFF,
  PARALLAX,
  PIECES,
  STEPS,
  T,
  TOTAL,
  TRAYS,
  fillAt,
  menuStop,
} from "./content.js";

const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const soft = ease.sineInOut; // slope 0 at both ends, so a fast scroll never snaps
const letterCount = (text) => [...text.replace(/\s+/g, "")].length;

// A piece rolls by its `roll` key (camera px from the hero spot). The page turns `roll` into
// both a sideways shift and a spin of roll / radius, so the spin always matches the distance.
const ROLL_LEFT = OFF.left - HERO.x;
const ROLL_RIGHT = OFF.right - HERO.x;
const rollFor = (i, m) => (i < m ? ROLL_LEFT : i > m ? ROLL_RIGHT : 0);

// A piece falling into a tray: it drops under gravity, bounces once, then fades out at `fadeAt`
// while the photographed pile fades in over it. Times in ms from the run's start.
const BOUNCE = 110;
const dropIn = (t, start, { y0, y1, turn0, turn1, fall, fadeAt }) => {
  if (t > fadeAt + 420) return null;
  let y = y1;
  if (t <= fall) y = mix(y0, y1, ease.quadIn(t / fall));
  else if (t <= fall + BOUNCE) y = y1 - 16 * ease.quadOut((t - fall) / BOUNCE);
  else if (t <= fall + 2 * BOUNCE) y = y1 - 16 * (1 - ease.quadIn((t - fall - BOUNCE) / BOUNCE));
  return {
    y,
    turn: mix(turn0, turn1, ease.sineOut(Math.min(1, t / fall))),
    opacity: Math.min(1, t / 60) * (1 - soft(seg(t, fadeAt, fadeAt + 420))),
  };
};

// A piece thrown from a pile to the order pill (screen px): it appears, arcs up and over,
// shrinks into the pill and fades.
const FLY_MS = 640;
const toPill = (t, start, { x0, y0, x1, y1, spin }) => {
  if (t > FLY_MS) return null;
  const u = t / FLY_MS;
  return {
    x: mix(x0, x1, ease.sineInOut(u)),
    y: mix(y0, y1, ease.cubicIn(u)) - 150 * Math.sin(Math.PI * u),
    scale: mix(0.62, 0.14, ease.cubicIn(u)),
    rotate: spin * u,
    opacity: Math.min(1, u / 0.08) * (1 - seg(u, 0.86, 1)),
  };
};

export default function motion({ engine, node }) {
  const now = () => engine.time().current; // the engine's clock: the page's, or the check's
  const raw = engine.value(0);
  // Smooth scroll, Lenis-like: critically damped, rests in about 0.7 s.
  const scroll = engine.smooth(raw, { stiffness: 90, damping: 19 });
  const onScroll = (el, fn) => el.run((t) => fn(t * TOTAL), {}, { time: scroll });
  const pageAt = (v) => seg(v, T.page[0], T.page[1]); // 0..1, linear: the page moves 1:1
  const page2At = (v) => seg(v, T.page2[0], T.page2[1]); // the menu leaves, the case arrives
  const stopRuns = (list) => {
    for (const r of list.splice(0)) r.stop();
  };

  // --- The plate: stills and the scrubbed film in one group, which slides up like a page.
  const plate = engine.element(node("plate"), { y: 0 });
  onScroll(plate, (v) => ({ y: -pageAt(v) * 1080 }));

  const [a2, b2] = T.v2;
  const [a4, b4] = T.v4;
  const still = (id, fn) => {
    const el = engine.element(node("still", { id }), { opacity: 0 });
    onScroll(el, (v) => ({ opacity: fn(v) }));
  };
  // Each still switches on while the film covers it, except the golden crossfade and the swap.
  still("d2", (v) => seg(v, b2 - 9, b2 - 1));
  still("d3", (v) => soft(seg(v, T.gold[0], T.gold[1])));
  still("d4", (v) => seg(v, b4 - 9, b4 - 1));
  still("d4e", (v) => seg(v, T.swap[0] + 6, T.swap[1]));

  const film = engine.element(node("film"), { opacity: 0, frame: 0 });
  const swapAt = (T.gold[0] + T.gold[1]) / 2;
  onScroll(film, (v) => {
    if (v < swapAt) {
      return {
        frame: (FRAMES.v2 - 1) * seg(v, a2, b2),
        opacity: seg(v, a2 - 14, a2) * (1 - seg(v, b2, b2 + 14)),
      };
    }
    return {
      frame: FRAMES.v2 + (FRAMES.v4 - 1) * seg(v, a4, b4),
      opacity: seg(v, a4 - 14, a4) * (1 - seg(v, b4, b4 + 14)),
    };
  });

  // --- Chrome: hidden on the first frame, in on the first scroll.
  const chrome = {};
  for (const name of ["mark", "pesan", "dots"]) {
    const el = engine.element(node(name), { opacity: 0, y: -12 });
    onScroll(el, (v) => {
      const a = soft(seg(v, 4, 34));
      return { opacity: a, y: (1 - a) * -12 };
    });
    chrome[name] = el;
  }
  // The pill bumps when a piece lands in it.
  chrome.pesan.lane("bump", { mode: "add", order: 2 });
  const b = DOT_BOUNDS;
  for (let j = 0; j < b.length - 1; j++) {
    const el = engine.element(node("dot", { j }), { scale: 1, opacity: 0.35 });
    onScroll(el, (v) => {
      const on = seg(v, b[j] - 10, b[j] + 10) * (1 - seg(v, b[j + 1] - 10, b[j + 1] + 10));
      return { scale: 1 + 0.7 * on, opacity: 0.35 + 0.65 * on };
    });
  }

  // --- Section 1 copy: letters rise in and leave per step; at the end the whole column slides
  // up with the page, a little faster than it (parallax), and fades. It is gone before it
  // reaches the mark in the top-left corner.
  const copy1 = engine.element(node("copy1"), { page: 0, opacity: 1 });
  onScroll(copy1, (v) => ({
    page: -pageAt(v) * 1080 * PARALLAX.out,
    opacity: 1 - soft(seg(v, T.page[0] - 4, T.page[0] + 16)),
  }));
  STEPS.forEach((st, k) => {
    const kicker = engine.element(node("kicker", { k }), { opacity: 0, y: 16 });
    onScroll(kicker, (v) => {
      const a = soft(seg(v, st.in - 4, st.in + 16));
      const o = soft(seg(v, st.out, st.out + 16));
      return { opacity: a * (1 - o), y: (1 - a) * 16 - o * 12 };
    });
    const n = letterCount(st.title);
    for (let i = 0; i < n; i++) {
      const el = engine.element(node("letter", { k, i }), { opacity: 0, y: 40 });
      onScroll(el, (v) => {
        const a = soft(seg(v, st.in + i * 1.1, st.in + i * 1.1 + 18));
        const o = soft(seg(v, st.out + i * 0.5, st.out + i * 0.5 + 16));
        return { opacity: a * (1 - o), y: (1 - a) * 40 - o * 28 };
      });
    }
    const body = engine.element(node("body", { k }), { opacity: 0, y: 16 });
    onScroll(body, (v) => {
      const a = soft(seg(v, st.in + 12, st.in + 32));
      const o = soft(seg(v, st.out, st.out + 16));
      return { opacity: a * (1 - o), y: (1 - a) * 16 - o * 12 };
    });
  });

  // --- Section 2 copy: the column comes up from below with the next page (parallax, fading in),
  // and leaves the same way section 1's did. Inside it, one block per piece; the first shows, the
  // others wait for their roll.
  const copy2 = engine.element(node("copy2"), { page: 1080 * PARALLAX.in, opacity: 0 });
  onScroll(copy2, (v) => ({
    page: (1 - pageAt(v)) * 1080 * PARALLAX.in - page2At(v) * 1080 * PARALLAX.out,
    opacity: soft(seg(v, T.page[0] + 35, T.page[1])) * (1 - soft(seg(v, T.page2[0] - 4, T.page2[0] + 16))),
  }));
  const blocks = MENU.map((st, m) => {
    const shown = m === 0;
    const make = (name, props, y) => {
      const el = engine.element(node(name, props), { opacity: shown ? 1 : 0, y: shown ? 0 : y });
      el.lane("menu", { mode: "replace", order: 1 });
      return el;
    };
    return {
      kicker: make("mkicker", { m }, 16),
      letters: Array.from({ length: letterCount(st.title) }, (_, i) => make("mletter", { m, i }, 40)),
      body: make("mbody", { m }, 16),
      runs: [],
    };
  });
  const showBlock = (m, at) => {
    const blk = blocks[m];
    stopRuns(blk.runs);
    const go = (el, delay) =>
      blk.runs.push(
        el.run(easeTo, { to: { opacity: 1, y: 0 }, ms: 520, ease: ease.cubicInOut }, { lane: "menu", at: at + delay }),
      );
    go(blk.kicker, 0);
    blk.letters.forEach((el, i) => go(el, 40 + i * 26));
    go(blk.body, 180);
  };
  const hideBlock = (m, at) => {
    const blk = blocks[m];
    stopRuns(blk.runs);
    const go = (el, delay) =>
      blk.runs.push(
        el.run(easeTo, { to: { opacity: 0, y: -24 }, ms: 300, ease: ease.cubicInOut }, { lane: "menu", at: at + delay }),
      );
    go(blk.kicker, 0);
    blk.letters.forEach((el, i) => go(el, i * 10));
    go(blk.body, 40);
  };

  // --- The six pieces: appear over D4 and lift. Pisang goreng flies to the hero spot, the other
  // five roll off the right edge. In the menu, each stop rolls one out left and the next in.
  const pieces = PIECES.map((p, i) => {
    const el = engine.element(node("piece", { i }), {
      x: p.d4.x,
      y: p.d4.y,
      scale: p.d4.scale,
      turn: p.d4.rotate,
      roll: 0,
      opacity: 0,
      lift: 0,
      z: 10 - i,
    });
    el.lane("menu", { mode: "replace", order: 1 });
    const start = i === 0 ? T.travel : T.queue + (i - 1) * T.queueEach;
    const length = i === 0 ? T.travelMs : T.queueMs;
    const rise = i === 0 ? 80 : 220; // how high the flight arcs
    const endX = i === 0 ? HERO.x : OFF.right;
    const endRoll = i === 0 ? 0 : ROLL_RIGHT;
    onScroll(el, (v) => {
      const up = ease.cubicInOut(seg(v, T.lift[0], T.lift[1]));
      const k = ease.cubicInOut(seg(v, start, start + length));
      const x0 = p.d4.x;
      const y0 = p.d4.y - 18 * up;
      const cx = (x0 + endX) / 2;
      const cy = Math.min(y0, HERO.y) - rise;
      const roll = endRoll * k;
      return {
        // The flight path is x + roll, so a piece leaving right spins as it goes.
        x: (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * cx + k * k * endX - roll,
        // The menu page slides up at the end of section 2.
        y: (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * cy + k * k * HERO.y - page2At(v) * 1080,
        scale: mix(p.d4.scale * (1 + 0.16 * up), p.hero, k),
        turn: mix(p.d4.rotate, 0, k),
        roll,
        opacity: seg(v, T.swap[0], T.swap[0] + 6),
        lift: up,
        z: 10 - i,
      };
    });
    return { el, target: endRoll, runs: [] };
  });

  // --- Menu triggers. Index m is the piece on the hero spot.
  let index = 0;
  const go = (m) => {
    if (m === index) return;
    const at = now();
    hideBlock(index, at);
    showBlock(m, at + 240);
    index = m;
    pieces.forEach((pc, i) => {
      const target = rollFor(i, m);
      if (target === pc.target) return;
      pc.target = target;
      stopRuns(pc.runs);
      pc.runs.push(pc.el.run(springTo, { to: { roll: target }, stiffness: 60, damping: 15.5 }, { lane: "menu" }));
    });
  };
  for (let m = 1; m < PIECES.length; m++) {
    engine.cross(raw, menuStop(m) / TOTAL, (dir) => go(dir === "forward" ? m : m - 1));
  }
  // Back above the menu: hand everything back to the scroll (the poses already match at index 0).
  engine.cross(raw, T.menuOn / TOTAL, (dir) => {
    if (dir !== "back") return;
    index = 0;
    for (const pc of pieces) {
      stopRuns(pc.runs);
      pc.target = pc === pieces[0] ? 0 : ROLL_RIGHT;
      pc.el.release("menu", { ms: 400 });
    }
    for (const blk of blocks) {
      stopRuns(blk.runs);
      for (const el of [blk.kicker, ...blk.letters, blk.body]) el.release("menu", { ms: 300 });
    }
  });

  // --- Section 3: the glass case comes up from below like a page, then pans sideways.
  const glass = engine.element(node("case"), { x: 0, y: CASE.y + 1080 });
  onScroll(glass, (v) => ({
    x: -CASE.pan * seg(v, T.pan[0], T.pan[1]),
    y: CASE.y + (1 - page2At(v)) * 1080,
  }));
  const copy3 = engine.element(node("copy3"), { page: 1080 * PARALLAX.in, opacity: 0 });
  onScroll(copy3, (v) => ({
    page: (1 - page2At(v)) * 1080 * PARALLAX.in,
    opacity: soft(seg(v, T.page2[0] + 35, T.page2[1])),
  }));

  // The drop (triggered): five pieces per tray fall in through the glass and bounce, then the
  // tray's photographed pile from E2 fades in over them.
  const FALL = 460;
  const STAGGER = 110;
  const settled = (LAND.length - 1) * STAGGER + FALL + 2 * BOUNCE + 260; // last landing, then a beat
  const trays = TRAYS.map((tr, j) => {
    const drops = LAND.map((l, k) => {
      const el = engine.element(node("drop", { j, k }), {
        x: tr.cx + l.dx,
        y: DROP.top - 90,
        scaleX: DROP.scale,
        scaleY: DROP.scale * DROP.squash,
        turn: l.turn - 70,
        opacity: 0,
      });
      el.lane("drop", { mode: "replace", order: 1 });
      return el;
    });
    const tile = engine.element(node("tile", { j }), { opacity: 0 });
    tile.lane("drop", { mode: "replace", order: 1 });
    return { drops, tile, runs: [], full: false };
  });
  const fill = (j, at) => {
    const tr = trays[j];
    if (tr.full) return;
    tr.full = true;
    stopRuns(tr.runs);
    tr.drops.forEach((el, k) => {
      const l = LAND[k];
      const start = at + k * STAGGER;
      const params = { y0: DROP.top - 90, y1: l.y, turn0: l.turn - 70, turn1: l.turn, fall: FALL };
      params.fadeAt = at + settled - start;
      tr.runs.push(el.run(dropIn, params, { lane: "drop", at: start }));
    });
    tr.runs.push(tr.tile.run(easeTo, { to: { opacity: 1 }, ms: 420, ease: soft }, { lane: "drop", at: at + settled }));
  };
  const emptyAll = () => {
    for (const tr of trays) {
      tr.full = false;
      stopRuns(tr.runs);
      for (const el of tr.drops) el.release("drop", { ms: 200 });
      tr.tile.release("drop", { ms: 300 });
    }
  };
  TRAYS.forEach((_, j) => {
    const at = fillAt(j);
    engine.cross(raw, at / TOTAL, (dir) => {
      if (dir === "forward") fill(j, now() + (at === T.dropAt ? j * 140 : 0));
      else if (at === T.dropAt && j === 0) emptyAll(); // leaving the case upward empties it
    });
  });

  // --- Tap a pile: a piece flies to the pill (screen px, from the page), the pill bumps.
  const flies = Array.from({ length: 6 }, (_, n) =>
    engine.element(node("fly", { n }), { x: 0, y: 0, scale: 0.62, rotate: 0, opacity: 0 }),
  );
  // In the add lane the kick settles back at scale 1, even on a kick still ringing.
  const add = (n, x0, y0, x1, y1) => {
    flies[n % flies.length].run(toPill, { x0, y0, x1, y1, spin: n % 2 ? 160 : -160 });
    chrome.pesan.run(kick, { speed: { scale: 2.6 }, stiffness: 520, damping: 22 }, { lane: "bump", at: now() + FLY_MS - 40 });
  };

  // --- The order list under the pill.
  const order = engine.element(node("order"), { opacity: 0, y: -10 });
  const showOrder = (open) =>
    order.run(easeTo, { to: { opacity: open ? 1 : 0, y: open ? 0 : -10 }, ms: open ? 240 : 160, ease: ease.cubicOut });

  return {
    progress: (n) => raw.set(n),
    jump: (n) => raw.set(n, { jump: true }),
    add,
    order: (open) => showOrder(Boolean(open)),
  };
}
