// The opening, as plain functions of `v`: how far the page is scrolled, in hundredths of a screen.
// The strainer gathers the six pieces out of the oil, lifts them, and tosses them through the word
// GORENGAN; blue comes up from below and the pisang lands on it as the first page of the menu.
// Positions are stage units, y from the food's rest line. No browser globals here.
import { clamp, keyframes, mix } from "gerak/moves";
import { INTRO } from "./content.js";

export const smooth = (a, b, v) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
// Comes up past its place and settles back, for `u` from 0 to 1.
export const overshoot = (u) => {
  const left = clamp(u, 0, 1) - 1;
  return 1 + 2.3 * left ** 3 + 1.3 * left ** 2;
};

// A smooth path through `stops`, read at any v.
function path(stops) {
  const params = { smooth: true, stops: stops.map(([at, to]) => ({ at, to })) };
  const start = { at: 0, pose: stops[0][1], speed: {}, mode: "replace" };
  const last = stops.at(-1)[0];
  return (v) => keyframes(clamp(v, 0, last), start, params);
}

// The wok and all in it sit this far above their drawn place, so its near rim is on screen.
export const RAISE = 42;

const strainerPath = path([
  [0, { x: 905, y: 92, rotate: 5, scale: 1.32 }],
  [28, { x: 930, y: 112, rotate: 1, scale: 1.32 }],
  [82, { x: 650, y: 150, rotate: 5, scale: 1.36 }],
  [104, { x: 640, y: 140, rotate: 2, scale: 1.42 }],
  [165, { x: 700, y: -20, rotate: 0, scale: 1.74 }],
  [184, { x: 700, y: 55, rotate: 5, scale: 1.78 }],
  [206, { x: 725, y: -120, rotate: -15, scale: 1.82 }],
  [272, { x: 1560, y: 820, rotate: 38, scale: 1.82 }],
]);
const wokPath = path([
  [0, { y: -RAISE }],
  [92, { y: -RAISE }],
  [170, { y: 330 }],
  [235, { y: 860 }],
]);

// On a phone the whole scene is `q` as big, about the middle of the stage, and what falls out of the
// picture has further to fall: `fall` is how far the screen's bottom edge is from the rest line.
const WIDE = { q: 1, toss: 1, fall: 312 };
const inward = (x, q) => 720 + (x - 720) * q;
export function strainerAt(v, { q, fall } = WIDE) {
  const p = strainerPath(v);
  if (q === 1) return p;
  return { ...p, x: inward(p.x, q), y: p.y * q + Math.max(0, fall + 430 - 820 * q) * smooth(206, 272, v), scale: p.scale * q };
}
export function wokAt(v, { q, fall } = WIDE) {
  const p = wokPath(v);
  if (q === 1) return { ...p, x: 0, scale: 1 };
  return { x: 720 * (1 - q), y: p.y * q + Math.max(0, fall + 200 - 860 * q) * smooth(150, 235, v), scale: q };
}

const LAUNCH = 197; // the pieces leave the strainer while it is still swinging up
const FLAT = 0.82; // seen lying in the oil, a piece looks this much flatter

// Per piece: where it fries, when the strainer takes it, its place in the heap (`z` = what lies on
// top), the top of its flight, and when it lands or has left the screen.
const PLAN = {
  pisang: { oil: [585, 222], size: 0.67, turn: 12, take: [62, 90], heap: [8, 6], z: 6, top: [800, -350], top2: 0.86, at: 254, end: 326 },
  bakwan: { oil: [900, 108], size: 0.56, turn: -10, take: [0, 0], heap: [-14, -46], z: 3, top: [330, -330], top2: 0.8, at: 250, end: 330 },
  cireng: { oil: [430, 104], size: 0.59, turn: 20, take: [74, 100], heap: [-66, -26], z: 4, top: [1085, -440], top2: 0.72, at: 246, end: 304 },
  tahu: { oil: [668, 50], size: 0.57, turn: -14, take: [48, 76], heap: [-52, -84], z: 1, top: [1300, -190], top2: 0.74, at: 246, end: 296 },
  risoles: { oil: [830, 264], size: 0.6, turn: 8, take: [40, 68], heap: [76, -14], z: 5, top: [165, -60], top2: 0.72, at: 252, end: 322 },
  mendoan: { oil: [1048, 170], size: 0.56, turn: 30, take: [0, 0], heap: [46, -84], z: 2, top: [545, -120], top2: 0.74, at: 258, end: 314 },
};
export const OIL = Object.fromEntries(Object.entries(PLAN).map(([id, p]) => [id, p.oil]));

function hermite(a, va, b, vb, ms, u) {
  const k = u * u * (3 - 2 * u);
  return a + (b - a) * k + ms * (va * u * (1 - u) * (1 - u) - vb * u * u * (1 - u));
}

const HELD = 0.34; // a piece's size in the strainer, when the strainer's own is 1
// Drawing order: what still fries lies under the strainer (10 in styles.css), what it holds lies on its
// mesh and behind its near rim (20).
const IN_STRAINER = 10;
function inHeap(plan, s) {
  const a = (s.rotate * Math.PI) / 180;
  const [hx, hy] = plan.heap;
  return {
    x: s.x + (hx * Math.cos(a) - hy * Math.sin(a)) * s.scale,
    y: s.y + (hx * Math.sin(a) + hy * Math.cos(a)) * s.scale,
    turn: plan.turn + s.rotate,
    scale: HELD * s.scale,
    scaleY: 0.94,
    lift: 0.35,
  };
}

// Piece `id` at `v`. `s` is the strainer's live pose, `rest` the pose the flight ends in.
export function pieceAt(id, v, s, rest, scene = WIDE) {
  const { q, toss } = scene;
  const plan = PLAN[id];
  if (v >= plan.end) return { ...rest, scaleY: 1, lift: 1, z: 0 };
  if (v <= LAUNCH) {
    const g = plan.take[1] ? smooth(plan.take[0], plan.take[1], v) : 1;
    const held = inHeap(plan, s);
    const oil = { x: inward(plan.oil[0], q), y: (plan.oil[1] - RAISE) * q, turn: plan.turn, scale: plan.size * q, scaleY: FLAT, lift: 0 };
    const pose = {};
    for (const k in held) pose[k] = mix(oil[k], held[k], g);
    pose.y -= 120 * Math.sin(Math.PI * g);
    return { ...pose, z: g > 0.3 ? IN_STRAINER + plan.z : plan.z };
  }
  const from = inHeap(plan, strainerAt(LAUNCH, scene));
  const before = inHeap(plan, strainerAt(LAUNCH - 0.5, scene));
  const speed = (k) => (from[k] - before[k]) / 0.5;
  const top = {
    x: inward(plan.top[0], toss),
    y: plan.top[1],
    turn: mix(from.turn, rest.turn, 0.42),
    scale: plan.top2,
    scaleY: 1,
    lift: 1,
  };
  const up = plan.at - LAUNCH;
  const down = plan.end - plan.at;
  const pose = {};
  for (const k in top) {
    // At the top of the flight only the sideways drift and the spin go on.
    const through = k === "x" || k === "turn" ? ((rest[k] ?? 1) - from[k]) / (up + down) / 2 : 0;
    const final = rest[k] ?? 1;
    pose[k] =
      v <= plan.at
        ? hermite(from[k], speed(k), top[k], through, up, (v - LAUNCH) / up)
        : hermite(top[k], through, final, 0, down, (v - plan.at) / down);
  }
  return { ...pose, z: IN_STRAINER + plan.z };
}

// GORENGAN's letters: once hit, letter `j` tumbles away and drops behind the blue.
const HIT = [12, 5, 0, 8, 3, 10, 2, 7];
export function tumble(j) {
  const side = j < HIT.length / 2 ? -1 : 1; // the word breaks open from its middle
  const spin = j % 2 ? 1 : -1;
  return (v) => {
    const u = clamp((v - 212 - HIT[j]) / 78, 0, 1.2);
    const e = u * u * (2 - u) + 0.35 * u * (1 - u) * (1 - u);
    return { x: side * (70 + HIT[j] * 8) * e, y: -210 * e + 1500 * u * u * u, rotate: spin * (46 + HIT[j] * 5) * e };
  };
}

export const BLUE = [206, 296]; // the first menu colour rises between these
export const COVERED = INTRO - 40; // from here the opening's own page is hidden under it
// How far below its place letter `j` of the first word still is.
export const riseOf = (j) => (v, far = 1050) => {
  const left = 1 - smooth(252 + j * 5, 304 + j * 5, v);
  return far * left;
};
