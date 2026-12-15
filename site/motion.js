// All motion for section 1 (fry), section 2 (menu), section 3 (heaps), section 4 (the cart) and
// the moves between. A gerak motion module: no browser globals; the page calls the inputs.
//
// The rule: what moves the page or the camera follows the scroll; what happens inside a
// section is triggered by the scroll and then plays on its own clock.
import { clamp, ease, easeTo, kick, mix, springTo } from "gerak/moves";
import { CART_PACE } from "./cart-pace.js";
import { DOT_BOUNDS, FRAMES, HEAPS, HERO, MENU, OFF, PARALLAX, PIECES, PULL, STEPS, T, TOTAL, menuStop } from "./content.js";

const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
// The pull-back's frame for a share u of its scroll: the frame where that share of the clip's
// picture change is reached, so each bit of scroll moves the picture about the same amount.
const cartFrame = (u) => {
  let i = 1;
  while (i < CART_PACE.length - 1 && CART_PACE[i] < u) i++;
  const [a, b] = [CART_PACE[i - 1], CART_PACE[i]];
  return i - 1 + (b > a ? clamp((u - a) / (b - a), 0, 1) : 0);
};
const soft = ease.sineInOut; // slope 0 at both ends, so a fast scroll never snaps
const letterCount = (text) => [...text.replace(/\s+/g, "")].length;

// A piece rolls by its `roll` key (camera px from the hero spot). The page turns `roll` into
// both a sideways shift and a spin of roll / radius, so the spin always matches the distance.
const ROLL_LEFT = OFF.left - HERO.x;
const ROLL_RIGHT = OFF.right - HERO.x;
const rollFor = (i, m) => (i < m ? ROLL_LEFT : i > m ? ROLL_RIGHT : 0);

// A piece raining onto a heap: it falls from above the screen under gravity, turning, lands on its
// spot, bounces twice (lower each time) and rests there. `y` is its offset from the spot in camera
// px (y0 < 0 is above). `s` is ms into the fall: 0 above the screen and unseen, `fall` on the spot.
const GRAVITY = 0.0064; // camera px per ms², so a 1000 px fall takes about 560 ms
const BOUNCES = [
  { h: 20, ms: 150 },
  { h: 6, ms: 90 },
];
const SETTLE = BOUNCES.reduce((a, b) => a + b.ms, 0);
const FADE_IN = 80; // ms; the piece is still above the screen
const fallMs = (y0) => Math.sqrt((2 * -y0) / GRAVITY);
const bounceY = (u) => {
  for (const b of BOUNCES) {
    if (u <= b.ms) return -b.h * Math.sin((Math.PI * u) / b.ms);
    u -= b.ms;
  }
  return 0;
};
const fallPose = (s, { y0, fall, turn0, turn1 }) => ({
  y: s <= fall ? y0 * (1 - (s / fall) ** 2) : bounceY(s - fall),
  turn: mix(turn0, turn1, ease.sineOut(Math.min(1, s / fall))),
  opacity: Math.min(1, s / FADE_IN),
});
// One stretch of a piece's flight: its fall from `s0` on (then the bounces and rest), with its
// opacity by `mode`: "fall" fades in above the screen, "out" from `o0` to 0 in `ms` (then it waits
// unseen at its start, above the screen), "back" from `o0` to 1.
const VANISH = 300; // ms; scrolling back, the pieces fade out where they are
const flightPose = (p, t) => {
  const pose = fallPose(Math.min(p.s0 + t, p.fall + SETTLE), p);
  switch (p.mode) {
    case "fall":
      return pose;
    case "out":
      return t < p.ms ? { ...pose, opacity: p.o0 * (1 - t / p.ms) } : { y: p.y0, turn: p.turn0, opacity: 0 };
    case "back":
      return { ...pose, opacity: mix(p.o0, 1, Math.min(1, t / VANISH)) };
  }
};
const flightEnd = (p) => {
  switch (p.mode) {
    case "fall":
      return Math.max(0, p.fall + SETTLE - p.s0);
    case "out":
      return p.ms;
    case "back":
      return Math.max(VANISH, p.fall + SETTLE - p.s0);
  }
};
const flight = (t, start, p) => (t > flightEnd(p) + 60 ? null : flightPose(p, t));

// A growing heap's step (which of its stills shows): `from`, then one more (dir 1) or one fewer
// (dir -1) at each of `times` (ms from the run's start). Steps are whole: the check takes them as such.
const stepAt = (t, start, { times, from, dir }) => {
  if (t > times[times.length - 1] + 100) return null;
  let n = 0;
  for (const x of times) if (t >= x) n++;
  return { step: from + dir * n };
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
  // A still that switches on under a cover is named "coveredStill": its fade is never seen, so the
  // motion check gives that name an opacity limit. Visible stills keep "still" and are judged.
  const still = (id, fn, name = "still") => {
    const el = engine.element(node(name, { id }), { opacity: 0 });
    onScroll(el, (v) => ({ opacity: fn(v) }));
  };
  still("d2", (v) => seg(v, b2 - 9, b2 - 1), "coveredStill"); // under the film
  still("d3", (v) => soft(seg(v, T.gold[0], T.gold[1]))); // the golden crossfade, seen
  still("d4", (v) => seg(v, b4 - 9, b4 - 1), "coveredStill"); // under the film
  // The swap: the piece layers appear over their own photos in D4, then D4-empty fades in under them.
  still("d4e", (v) => seg(v, T.swap[0] + 6, T.swap[1]), "coveredStill");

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

  // --- Section 3: the page (market, cart and heaps) comes up from below like a page (it follows the
  // scroll).
  const heapsY = (v) => (1 - page2At(v)) * 1080;
  const s3 = engine.element(node("s3"), { y: 1080 });
  onScroll(s3, (v) => ({ y: heapsY(v) }));
  const copy3 = engine.element(node("copy3"), { page: 1080 * PARALLAX.in, opacity: 0 });
  const copy3Out = (v) => soft(seg(v, T.cartIn[0], T.cartIn[0] + 24)); // the heading and the cards leave
  onScroll(copy3, (v) => ({
    page: (1 - page2At(v)) * 1080 * PARALLAX.in,
    opacity: soft(seg(v, T.page2[0] + 35, T.page2[1])) * (1 - copy3Out(v)),
  }));

  // --- Section 4: the camera pulls back from the case to the whole cart standing in the market. Each
  // layer scales about the focus by its own size at `pullAt` (camera travel, 0..1): see PULL.
  const pullAt = (v) => soft(seg(v, T.cart[0], T.cart[1]));
  const sizeAt = (end, t) => 1 / (1 + t * (1 / end - 1));
  // The pull-back waits for the rain: from the rain's start until its last drop rests, a hold lane pins
  // each of its layers at its start; then the hold lets go over HOLD_OUT ms and the layers catch up with
  // the scroll. Scrolling back above the rain's trigger lets go at once.
  const HOLD_OUT = 500;
  const holds = [];
  const holding = (el, pose) => {
    el.lane("hold", { mode: "replace", order: 1 });
    holds.push({ el, pose });
    return el;
  };
  let letGo = () => {};
  const unhold = (ms) => {
    letGo();
    letGo = () => {};
    for (const h of holds) h.el.release("hold", { ms });
  };
  const holdUntil = (time) => {
    letGo();
    letGo = () => {};
    if (!(time > now())) return;
    for (const h of holds) h.el.run(easeTo, { to: h.pose, ms: 300, ease: soft }, { lane: "hold" });
    letGo = engine.cross(engine.time(), time, () => unhold(HOLD_OUT));
  };

  for (const name of ["market", "cart"]) {
    const el = holding(engine.element(node(name), { scale: 1 }), { scale: 1 });
    onScroll(el, (v) => ({ scale: sizeAt(PULL.end[name], pullAt(v)) }));
  }
  // The heaps show only through the case's front opening: its edges, from the cart's image px to the
  // heaps' own px (both layers scale about the focus), become the heaps' clip insets. Once the price
  // cards have left, `pile` passes 0.5 and the still of the full heaps stands in for them.
  const [fx, fy] = PULL.focus;
  const { left: cx, top: cy, s: cs, opening: o } = PULL.cart;
  const heapsAt = (t) => {
    const k = sizeAt(PULL.end.heaps, t);
    const r = sizeAt(PULL.end.cart, t) / k; // the cart's scale in the heaps' px
    const x = (ix) => fx + r * (cx + ix * cs - fx);
    const y = (iy) => fy + r * (cy + iy * cs - fy);
    return { scale: k, clipT: y(o.t), clipR: 1920 - x(o.r), clipB: 1080 - y(o.b), clipL: x(o.l) };
  };
  const heapsPull = holding(engine.element(node("heaps"), { scale: 1, cards: 1, pile: 0 }), { ...heapsAt(0), pile: 0 });
  onScroll(heapsPull, (v) => ({
    ...heapsAt(pullAt(v)),
    cards: 1 - copy3Out(v),
    pile: seg(v, T.cartIn[0] + 26, T.cartIn[1]),
  }));

  // ?s4=clip (input `clip`, off by default): the pull-back as a clip instead. Its first frame is the
  // heaps' own view without the copy and the price cards, so it fades in over them; then the scroll
  // scrubs it.
  let clipOn = false;
  const clipFilm = holding(engine.element(node("clip"), { opacity: 0, frame: 0 }), { opacity: 0, frame: 0 });
  onScroll(clipFilm, (v) => ({
    opacity: clipOn ? seg(v, T.cartIn[0] + 10, T.cartIn[1]) : 0,
    frame: (FRAMES.clip - 1) * (cartFrame(seg(v, T.cart[0], T.cart[1])) / (CART_PACE.length - 1)),
  }));

  // The rain (triggered when the page is in place): the heaps came up with the page as low mounds,
  // with their price cards. Each steps up to the full heap in the steps of its clip while its drops
  // fall from above the screen, each landing as its step comes in, and stay on the pile. Scrolling
  // back above the trigger fades the drops out where they are and steps the heaps back down.
  const LEAD = 650; // the longest fall fits in this, so no drop starts before the trigger
  const ABOVE = 160; // drops start this far above the camera's top edge
  // A falling piece: its element, rest spot and fall, and its flight: the stretch it is in (`fl`), a
  // fall waiting for a fade to end (`next`), and their runs. A stretch not yet started is gone.
  const GONE = { at: Infinity, s0: 0, o0: 0, mode: "fall" };
  const piece = (el, q, y0, spin) => {
    el.lane("drop", { mode: "replace", order: 1 });
    el.lane("nudge", { mode: "add", order: 2 });
    const fall = { y0, fall: fallMs(y0), turn0: q.rot + spin, turn1: q.rot };
    return { el, x: q.x, y: q.y, ...fall, fly: fall, fl: GONE, next: null, runs: [], nudge: [], tx: 0, ty: 0 };
  };
  // A heap: its box, whose `step` is which of its clip's stills shows, its drops, its clip's step
  // times, and `sched`: the step shown is `from`, one more (dir 1) or fewer (dir -1) at each of `at` +
  // `times`. `full` once its rain has started, and `readyAt` when its last drop rests.
  const heaps = HEAPS.map((hp, j) => {
    const box = engine.element(node("heapGrow", { j }), { step: 0 });
    box.lane("grow", { mode: "replace", order: 1 });
    const drops = hp.grow.drops.map((d, i) => {
      const y0 = -(d.y + ABOVE); // offset from the spot to above the screen (page at rest)
      const spin = (i % 2 ? 1 : -1) * (80 + ((i * 41) % 50));
      const el = engine.element(node("heapDrop", { j, i }), { x: 0, y: y0, turn: d.rot + spin, opacity: 0 });
      return { ...piece(el, d, y0, spin), step: d.step, ms: d.ms };
    });
    const sched = { at: 0, from: 0, dir: 1, times: [] };
    return { box, drops, steps: hp.grow.steps, sched, runs: [], full: false, readyAt: Infinity };
  });
  const calm = (pc, ms) => {
    stopRuns(pc.nudge);
    pc.tx = pc.ty = 0;
    pc.el.release("nudge", { ms });
  };

  // A piece at `time`: "gone" (unseen, above the screen or faded out), "fading" or "shown", with
  // `s`, ms into its fall, and its opacity.
  const stretchAt = (pc, time) => (pc.next && time >= pc.next.at ? pc.next : pc.fl);
  const stateAt = (pc, time) => {
    const f = stretchAt(pc, time);
    const t = time - f.at;
    if (!(t >= 0)) return { kind: "gone", s: 0, opacity: 0 };
    const { opacity } = flightPose(f, t);
    const s = Math.min(f.s0 + t, pc.fall + SETTLE);
    if (f.mode === "out") return { kind: t < f.ms ? "fading" : "gone", s, opacity };
    return { kind: "shown", s, opacity };
  };
  // When a stretch touches the spot and when it is at rest.
  const ends = (f) => ({ land: f.at + Math.max(0, f.fall - f.s0), rest: f.at + flightEnd(f) });
  // Start a stretch in place of the piece's runs, or (`queued`) after them.
  const play = (pc, at, s0, o0, mode, queued = false, ms = VANISH) => {
    if (!queued) {
      stopRuns(pc.runs);
      pc.runs = [];
    }
    const f = { ...pc.fly, at, s0, o0, mode, ms };
    pc.runs.push(pc.el.run(flight, f, { lane: "drop", at }));
    if (queued) pc.next = f;
    else [pc.fl, pc.next] = [f, null];
    return ends(f);
  };
  // Bring a piece onto its spot. One in the air or on it carries on; one fading comes back where it
  // is, or with `again` finishes its fade and falls; one gone falls to land at `when` or after.
  const land = (pc, time, when, again = false) => {
    const st = stateAt(pc, time);
    switch (st.kind) {
      case "shown":
        return ends(stretchAt(pc, time));
      case "fading":
        if (!again) return play(pc, time, st.s, st.opacity, "back");
        return play(pc, Math.max(when - pc.fall, ends(stretchAt(pc, time)).rest), 0, 0, "fall", true);
      case "gone":
        return play(pc, Math.max(time, when - pc.fall), 0, 0, "fall");
    }
  };
  // Fade a piece out where it is; one in the air keeps falling as it fades, and one still fading in
  // above the screen fades out at the rate it came in. A fall not started is off.
  const vanish = (pc, time) => {
    const st = stateAt(pc, time);
    switch (st.kind) {
      case "gone":
        stopRuns(pc.runs);
        [pc.runs, pc.fl, pc.next] = [[], GONE, null];
        return;
      case "fading":
      case "shown": {
        const fadingIn = stretchAt(pc, time).mode === "fall" && st.s < FADE_IN;
        play(pc, time, st.s, st.opacity, "out", false, fadingIn ? Math.max(1, st.s) : VANISH);
        return;
      }
    }
  };
  const stepOf = (hp, time) => hp.sched.from + hp.sched.dir * hp.sched.times.filter((x) => hp.sched.at + x <= time).length;
  const stepRun = (hp, from, dir, at, times) => {
    hp.sched = { at, from, dir, times };
    if (times.length) hp.runs.push(hp.box.run(stepAt, { times, from, dir }, { lane: "grow", at }));
  };

  // The rain. A heap keeps the steps it shows, and each missing step comes back as its drops land,
  // the first of them at LEAD; drops still fading come back where they are. The pull-back holds
  // until the last drop rests.
  const rain = (at) => {
    for (const hp of heaps) {
      stopRuns(hp.runs);
      hp.full = true;
      hp.readyAt = at;
      const n = stepOf(hp, at);
      const first = hp.steps[n] ?? 0; // the clip time of the first missing step
      const lands = hp.steps.map(() => -Infinity);
      for (const d of hp.drops) {
        const e = land(d, at, at + LEAD + d.ms - first, d.step > n);
        if (d.step > n) lands[d.step - 1] = Math.max(lands[d.step - 1], e.land);
        hp.readyAt = Math.max(hp.readyAt, e.rest);
      }
      const times = [];
      for (let k = n; k < hp.steps.length; k++) times.push(Math.max(lands[k] - at, times.at(-1) ?? 0));
      stepRun(hp, n, 1, at, times);
      hp.readyAt = Math.max(hp.readyAt, at + (times.at(-1) ?? 0) + SETTLE);
    }
    holdUntil(Math.max(...heaps.map((hp) => hp.readyAt)));
  };
  // Scrolling back: every drop fades out where it is, and each heap steps back down to its mound in
  // the same time.
  const emptyAll = () => {
    const time = now();
    for (const hp of heaps) {
      hp.full = false;
      hp.readyAt = Infinity;
      stopRuns(hp.runs);
      for (const pc of hp.drops) {
        calm(pc, 200);
        vanish(pc, time);
      }
      const n = stepOf(hp, time);
      stepRun(hp, n, -1, time, Array.from({ length: n }, (_, i) => ((i + 1) * VANISH) / n));
    }
    unhold(200);
  };
  engine.cross(raw, T.dropAt / TOTAL, (dir) => {
    if (dir === "forward") rain(now());
    else emptyAll();
  });

  // --- The pointer (camera px). Hovering pushes the drops near it away; they spring back when it
  // moves on. A tap makes the drops near it hop. Only heaps that have settled (their last step in)
  // take part.
  const REACH = 170; // camera px
  const PUSH = 44; // the most a piece moves, right under the pointer
  const settled = (hp) => hp.full && now() >= hp.readyAt;
  const near = (pc, x, y) => {
    const dx = pc.x - x;
    const dy = pc.y + heapsY(scroll.current * TOTAL) - y;
    const d = Math.hypot(dx, dy);
    return d < REACH ? { ux: dx / Math.max(d, 1), uy: dy / Math.max(d, 1), f: 1 - d / REACH } : null;
  };
  const point = (x, y) => {
    const on = x !== null && x !== undefined;
    for (const hp of heaps) {
      const live = on && settled(hp);
      for (const pc of hp.drops) {
        const n = live ? near(pc, x, y) : null;
        const tx = n ? n.ux * PUSH * n.f : 0;
        const ty = n ? n.uy * PUSH * n.f : 0;
        if (Math.abs(tx - pc.tx) < 1.5 && Math.abs(ty - pc.ty) < 1.5) continue;
        pc.tx = tx;
        pc.ty = ty;
        stopRuns(pc.nudge);
        pc.nudge.push(
          pc.el.run(springTo, { to: { x: tx, y: ty, turn: tx * 0.25 }, stiffness: 190, damping: 15 }, { lane: "nudge" }),
        );
      }
    }
  };
  const poke = (x, y) => {
    for (const hp of heaps.filter(settled)) {
      for (const pc of hp.drops) {
        const n = near(pc, x, y);
        if (!n) continue;
        stopRuns(pc.nudge);
        pc.tx = pc.ty = 0;
        const speed = { x: n.ux * 260 * n.f, y: -760 * n.f, turn: (n.ux < 0 ? -1 : 1) * 220 * n.f };
        pc.nudge.push(pc.el.run(kick, { speed, stiffness: 240, damping: 13 }, { lane: "nudge" }));
      }
    }
  };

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
    point: (x, y) => point(x ?? null, y ?? null), // the pointer over the heaps, camera px; none to clear
    poke, // a tap at camera px: the drops near it hop
    clip: (on) => (clipOn = Boolean(on)), // true: the pull-back plays as a scrubbed clip over the heaps
  };
}
