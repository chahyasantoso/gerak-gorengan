// All motion for section 1 (fry), section 2 (menu), section 3 (heaps) and the moves between.
// A gerak motion module: no browser globals; the page calls the inputs.
//
// The rule: what moves the page or the camera follows the scroll; what happens inside a
// section is triggered by the scroll and then plays on its own clock.
import { clamp, ease, easeTo, kick, mix, springTo } from "gerak/moves";
import { DOT_BOUNDS, FRAMES, HEAPS, HERO, MENU, OFF, PARALLAX, PIECES, STEPS, T, TOTAL, menuStop } from "./content.js";

const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const soft = ease.sineInOut; // slope 0 at both ends, so a fast scroll never snaps
const letterCount = (text) => [...text.replace(/\s+/g, "")].length;

// A piece rolls by its `roll` key (camera px from the hero spot). The page turns `roll` into
// both a sideways shift and a spin of roll / radius, so the spin always matches the distance.
const ROLL_LEFT = OFF.left - HERO.x;
const ROLL_RIGHT = OFF.right - HERO.x;
const rollFor = (i, m) => (i < m ? ROLL_LEFT : i > m ? ROLL_RIGHT : 0);

// A piece raining onto a heap: it falls from above the screen under gravity, turning, lands on its
// spot, bounces twice (lower each time) and rests there. `y` is its offset from the spot in camera
// px (y0 < 0 is above). Times in ms from the run's start.
const GRAVITY = 0.0064; // camera px per ms², so a 1000 px fall takes about 560 ms
const BOUNCES = [
  { h: 20, ms: 150 },
  { h: 6, ms: 90 },
];
const SETTLE = BOUNCES.reduce((a, b) => a + b.ms, 0);
const fallMs = (y0) => Math.sqrt((2 * -y0) / GRAVITY);
const rainIn = (t, start, { y0, fall, turn0, turn1 }) => {
  if (t > fall + SETTLE + 60) return null;
  const opacity = Math.min(1, t / 80); // above the screen while it comes in
  if (t >= fall + SETTLE) return { y: 0, turn: turn1, opacity };
  let y = 0;
  if (t <= fall) {
    y = y0 * (1 - (t / fall) ** 2);
  } else {
    let u = t - fall;
    for (const b of BOUNCES) {
      if (u <= b.ms) {
        y = -b.h * Math.sin((Math.PI * u) / b.ms);
        break;
      }
      u -= b.ms;
    }
  }
  return { y, turn: mix(turn0, turn1, ease.sineOut(Math.min(1, t / fall))), opacity };
};

// A growing heap's step (which of its stills shows): `from`, then one more (dir 1) or one fewer
// (dir -1) at each of `times` (ms from the run's start). Steps are whole: the check takes them as such.
const stepAt = (t, start, { times, from, dir }) => {
  if (t > times[times.length - 1] + 100) return null;
  let n = 0;
  for (const x of times) if (t >= x) n++;
  return { step: from + dir * n };
};

// 0..n-1 in a fixed shuffled order (Fisher-Yates on a small integer generator).
const shuffled = (n, seed) => {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed >>> 0;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    const k = (s >>> 8) % (i + 1);
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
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

  // --- Section 3: the heaps' page comes up from below like a page (it follows the scroll).
  const heapsY = (v) => (1 - page2At(v)) * 1080;
  const heapsPage = engine.element(node("heaps"), { y: 1080 });
  onScroll(heapsPage, (v) => ({ y: heapsY(v) }));
  const copy3 = engine.element(node("copy3"), { page: 1080 * PARALLAX.in, opacity: 0 });
  onScroll(copy3, (v) => ({
    page: (1 - page2At(v)) * 1080 * PARALLAX.in,
    opacity: soft(seg(v, T.page2[0] + 35, T.page2[1])),
  }));

  // The rain (triggered when the page is in place): the heaps came up with the page, photo and
  // price card, and the cut-out pieces fall onto them from above the screen: one shower over all
  // six, in a loose fixed order. Scrolling back above the trigger lifts the pieces away again; the
  // heaps stay with the page.
  const SHOWER = 1900; // from the first landing to the last
  const LEAD = 650; // the longest fall fits in this, so no piece starts before the trigger
  const ABOVE = 160; // pieces start this far above the camera's top edge
  const heaps = HEAPS.map((hp, j) => ({
    pieces: hp.pieces.map((q, i) => {
      const y0 = -(q.y + ABOVE); // offset from the spot to above the screen (page at rest)
      const spin = (i % 2 ? 1 : -1) * (70 + ((i * 37) % 60));
      const el = engine.element(node("heapPiece", { j, i }), { x: 0, y: y0, turn: q.rot + spin, opacity: 0 });
      el.lane("drop", { mode: "replace", order: 1 });
      el.lane("nudge", { mode: "add", order: 2 });
      return { el, x: q.x, y: q.y, y0, turn0: q.rot + spin, turn1: q.rot, nudge: [], tx: 0, ty: 0 };
    }),
    runs: [],
    full: false,
    readyAt: Infinity,
    grow: hp.grow && growing(j, hp.grow),
  }));

  // The growing version (input `video`, off by default): a heap with a clip starts as its low mound
  // and steps up to the full heap; its drops fall like the rain, each landing as its step comes in,
  // and stay on the pile. Its rain pieces stay out. `step` -1 shows the photo, 0.. the clip's stills.
  let video = false;
  function growing(j, G) {
    const box = engine.element(node("heapGrow", { j }), { step: -1 });
    box.lane("grow", { mode: "replace", order: 1 });
    const first = G.steps[0];
    const drops = G.drops.map((d, i) => {
      const y0 = -(d.y + ABOVE);
      const spin = (i % 2 ? 1 : -1) * (80 + ((i * 41) % 50));
      const el = engine.element(node("heapDrop", { j, i }), { x: 0, y: y0, turn: d.rot + spin, opacity: 0 });
      el.lane("drop", { mode: "replace", order: 1 });
      // Lands when its step comes in: the first step at LEAD, like the shower's first piece.
      return { el, y0, turn0: d.rot + spin, turn1: d.rot, land: LEAD + d.ms - first };
    });
    return { box, drops, times: G.steps.map((ms) => LEAD + ms - first), last: G.states.length - 1, at: Infinity };
  }
  const grows = (hp) => video && hp.grow;
  const stepNow = (g) => g.times.filter((x) => g.at + x <= now()).length;
  const setStep = (g, step) => g.box.run(easeTo, { to: { step }, ms: 1 }, { lane: "grow" });

  // Every piece of every heap gets a landing slot from one fixed shuffle (no Math.random: the
  // check needs the same order in every pass and at every frame rate).
  const all = heaps.flatMap((hp) => hp.pieces.map((pc) => ({ hp, pc })));
  const slot = shuffled(all.length, 20261215);
  const landAt = (n) => LEAD + (slot[n] / Math.max(1, all.length - 1)) * SHOWER;

  const rain = (at) => {
    for (const hp of heaps) {
      stopRuns(hp.runs);
      hp.full = true;
      hp.readyAt = at;
    }
    all.forEach(({ hp, pc }, n) => {
      if (grows(hp)) return;
      const fall = fallMs(pc.y0);
      const land = landAt(n);
      hp.runs.push(
        pc.el.run(rainIn, { y0: pc.y0, fall, turn0: pc.turn0, turn1: pc.turn1 }, { lane: "drop", at: at + land - fall }),
      );
      hp.readyAt = Math.max(hp.readyAt, at + land + SETTLE);
    });
    for (const hp of heaps.filter(grows)) {
      const g = hp.grow;
      g.at = at;
      hp.runs.push(g.box.run(stepAt, { times: g.times, from: 0, dir: 1 }, { lane: "grow", at }));
      for (const d of g.drops) {
        const fall = fallMs(d.y0);
        hp.runs.push(d.el.run(rainIn, { y0: d.y0, fall, turn0: d.turn0, turn1: d.turn1 }, { lane: "drop", at: at + d.land - fall }));
      }
      hp.readyAt = at + g.times[g.times.length - 1] + SETTLE;
    }
  };
  const emptyAll = () => {
    for (const hp of heaps) {
      hp.full = false;
      hp.readyAt = Infinity;
      stopRuns(hp.runs);
      for (const pc of hp.pieces) {
        stopRuns(pc.nudge);
        pc.tx = pc.ty = 0;
        pc.el.release("drop", { ms: 260 });
        pc.el.release("nudge", { ms: 200 });
      }
      if (!grows(hp)) continue;
      // The heap steps back down to its mound, quickly; the drops still in the air lift away.
      const g = hp.grow;
      const n = stepNow(g);
      g.at = Infinity;
      for (const d of g.drops) d.el.release("drop", { ms: 260 });
      if (n > 0) hp.runs.push(g.box.run(stepAt, { times: Array.from({ length: n }, (_, i) => i * 60), from: n, dir: -1 }, { lane: "grow" }));
    }
  };
  engine.cross(raw, T.dropAt / TOTAL, (dir) => {
    if (dir === "forward") rain(now());
    else emptyAll();
  });
  // Turn the growing version on or off (the page does it once, from its URL). A heap that has had
  // its rain shows its full step; one still waiting, its mound.
  const setVideo = (on) => {
    video = Boolean(on);
    for (const hp of heaps) {
      if (!hp.grow) continue;
      stopRuns(hp.runs);
      for (const d of hp.grow.drops) d.el.release("drop", { ms: 0 });
      hp.grow.at = hp.full ? now() - 1e6 : Infinity;
      setStep(hp.grow, video ? (hp.full ? hp.grow.last : 0) : -1);
    }
  };

  // --- The pointer (camera px). Hovering pushes the pieces near it away; they spring back when it
  // moves on. A tap makes the pieces near it hop. Only heaps that have settled take part.
  const REACH = 170; // camera px
  const PUSH = 44; // the most a piece moves, right under the pointer
  const settledHeaps = () => heaps.filter((hp) => hp.full && !grows(hp) && now() >= hp.readyAt);
  const near = (pc, x, y) => {
    const dx = pc.x - x;
    const dy = pc.y + heapsY(scroll.current * TOTAL) - y;
    const d = Math.hypot(dx, dy);
    return d < REACH ? { ux: dx / Math.max(d, 1), uy: dy / Math.max(d, 1), f: 1 - d / REACH } : null;
  };
  const point = (x, y) => {
    const on = x !== null && x !== undefined;
    for (const hp of heaps) {
      const live = on && hp.full && !grows(hp) && now() >= hp.readyAt;
      for (const pc of hp.pieces) {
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
    for (const hp of settledHeaps()) {
      for (const pc of hp.pieces) {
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
    poke, // a tap at camera px: the pieces near it hop
    video: setVideo, // true: the heaps with a clip grow in steps under the drops
  };
}
