// All the motion of the Etalase page, as a gerak motion module: it reads no browser global,
// and the page calls its inputs. `npx gerak check etalase/src/motion.js etalase/check/motion.json`
// plays it on numbers.
//
// The rule: what the camera and the cart do follows the scroll; what happens when the page
// opens (the title, the lamp) plays once on its own clock.
//
// `calm` is the version for people who ask their system for less motion: each scene is a still
// framing, and the camera cuts to the next one halfway between (the page dips a veil of its own
// colour over the cut, on `onCut`). Words and pieces fade in place; nothing turns, flies, rolls,
// hops or springs past its mark.
import { arc, ease, easeTo, keyframes, kick, springTo, stagger } from "gerak/moves";
import { KINDS, ROLL, SCENES, SPANS, WHEEL_R, stage } from "./content.js";

const PARTS = ["rig", "tilt", "camera"];
const at = (id) => SPANS[SCENES.findIndex((s) => s.id === id)];
const PUTAR = SCENES.findIndex((s) => s.id === "putar");

/** One camera part's keyframe stops: still from a scene's start to its end (plus a little either side), eased between. */
function cameraStops(part, aspect) {
  const stops = [];
  SCENES.forEach((scene, i) => {
    const to = stage(scene.camera, aspect)[part];
    const { start, end, hold } = SPANS[i];
    if (i > 0) stops.push({ at: start - hold, to });
    else stops.push({ at: 0, to });
    if (i < SCENES.length - 1) stops.push({ at: end + hold, to });
  });
  return stops;
}

/** The cart's turn: a full circle through the Putar scene, while the camera holds still. */
const TURN = (() => {
  const { start, end } = SPANS[PUTAR];
  return {
    stops: [
      { at: 0, to: { rotateY: 0 } },
      { at: start, to: { rotateY: 0 } },
      { at: end, to: { rotateY: 360 } },
      { at: 1, to: { rotateY: 360 } },
    ],
    smooth: true,
  };
})();

/**
 * The front glass slides along the case and fades as the camera comes in (`open` 1), stays open
 * while the pieces are taken, and slides back shut before closing time.
 */
const GLASS = (() => {
  const putar = at("putar");
  const masuk = at("masuk");
  const ambil = at("ambil");
  const tutup = at("tutup");
  return {
    stops: [
      { at: 0, to: { open: 0 } },
      { at: putar.end + putar.hold, to: { open: 0 } },
      { at: masuk.start - masuk.hold * 0.4, to: { open: 1 } },
      { at: ambil.end + ambil.hold, to: { open: 1 } },
      { at: tutup.start - tutup.hold, to: { open: 0 } },
      { at: 1, to: { open: 0 } },
    ],
    smooth: true,
  };
})();

/** Each kind's name settles into its cell from a little off, one after another, as Masuk arrives. */
const NAME_FROM = (i) => ({ opacity: 0, x: (i % 2 ? 1 : -1) * 22, y: 26 + (i % 3) * 8, rotate: i % 2 ? 5 : -5 });
const NAME_AT = { opacity: 1, x: 0, y: 0, rotate: 0 };
/** Where on the scroll the names come in: a little before Masuk's hold, so they settle as it stops. */
const NAMES_AT = () => at("masuk").start - at("masuk").hold * 1.2;

/**
 * Satu per satu: the six pieces take turns on the plate. The scene's span is cut in six; piece i
 * is on the plate through its sixth and turns a full circle across it, so the turn is one spin
 * of 360 per piece, shared by a group that holds them all.
 */
const SATU = () => {
  const satu = at("satu");
  const each = (satu.end - satu.start) / KINDS.length;
  // where the plate shows a piece: from just before the scene stops the camera to just after
  const edges = [satu.start - satu.hold, ...KINDS.slice(1).map((_, k) => satu.start + each * (k + 1)), satu.end + satu.hold];
  return { satu, each, edges };
};
const SPIN = (() => {
  const { satu } = SATU();
  return {
    stops: [
      { at: 0, to: { rotateY: 0 } },
      { at: satu.start, to: { rotateY: 0 } },
      { at: satu.end, to: { rotateY: 360 * KINDS.length } },
      { at: 1, to: { rotateY: 360 * KINDS.length } },
    ],
  };
})();
/** The plate and the studio's wash come in halfway through the camera's flight from the case, and leave halfway back. */
const PLATE_EDGES = () => {
  const masuk = at("masuk");
  const satu = at("satu");
  const ambil = at("ambil");
  const a = masuk.end + masuk.hold;
  const b = satu.start - satu.hold;
  const c = satu.end + satu.hold;
  const d = ambil.start - ambil.hold;
  return [a + (b - a) * 0.45, c + (d - c) * 0.55];
};
const PIECE_OFF = { scale: 0, y: 0.05, rotateY: -50 };
const PIECE_ON = { scale: 1, y: 0, rotateY: 0 };
const LABEL_OFF = { opacity: 0, y: 18 };
const LABEL_ON = { opacity: 1, y: 0 };

/** Ambil: where the scene's hold begins and ends; taking works between, and the trays refill outside. */
const AMBIL_EDGES = () => {
  const ambil = at("ambil");
  return [ambil.start - ambil.hold, ambil.end + ambil.hold];
};
/** How long a tossed piece takes to land in the bag, in ms. */
const TOSS_MS = 640;

/** The lamp coming on: a dim catch, two flickers, then it warms to full. Times in ms. */
const LAMP_ON = {
  stops: [
    { at: 0, to: { glow: 0 } },
    { at: 160, to: { glow: 0.55 } },
    { at: 240, to: { glow: 0.12 } },
    { at: 380, to: { glow: 0.8 } },
    { at: 470, to: { glow: 0.35 } },
    { at: 1300, to: { glow: 1 }, ease: ease.cubicOut },
  ],
};

/**
 * Tutup, closing time. The scene is two and a half screens: the camera arrives and holds, the
 * evening comes in on the way, the lamp goes out, then the cart rolls off to the left with its
 * wheels turning for the distance. Where it reaches the words it sweeps them away, and once it
 * has gone the name comes in, big, with a button back to the top. Steam rises from the wok from
 * arrival until the cart has gone.
 */
const TUTUP = () => {
  const ambil = at("ambil");
  const tutup = at("tutup");
  const len = tutup.end - tutup.start;
  const flightFrom = ambil.end + ambil.hold;
  const flightTo = tutup.start - tutup.hold;
  const rollFrom = tutup.start + len * 0.2;
  const rollTo = tutup.start + len * 0.72;
  // the roll eases in (quadIn), so the cart has gone a share s of the way at sqrt(s) of the scroll
  const rolled = (share) => rollFrom + (rollTo - rollFrom) * Math.sqrt(share);
  return {
    steamFrom: flightFrom + (flightTo - flightFrom) * 0.5,
    lampOff: tutup.start + len * 0.08,
    rollFrom,
    rollTo,
    // a wide screen: the cart's left end reaches the words at about 0.65 m of the roll
    swipe: rolled(0.155),
    // out of sight on a wide screen at about 2.9 m
    steamTo: rolled(0.69),
    outro: rolled(0.76),
    duskFrom: flightFrom,
    duskTo: flightTo,
  };
};
/** The roll: `x` in metres, and the wheels' turn in degrees for that distance, eased in like a push. */
const ROLL_STOPS = (() => {
  const { rollFrom, rollTo } = TUTUP();
  const wheel = (-ROLL / WHEEL_R) * (180 / Math.PI);
  return {
    stops: [
      { at: 0, to: { x: 0, wheel: 0 } },
      { at: rollFrom, to: { x: 0, wheel: 0 } },
      { at: rollTo, to: { x: ROLL, wheel }, ease: ease.quadIn },
      { at: 1, to: { x: ROLL, wheel } },
    ],
  };
})();
/** The evening: `dusk` 0 to 1 over the flight to Tutup, so the lamp going out reads. */
const DUSK = (() => {
  const { duskFrom, duskTo } = TUTUP();
  return {
    stops: [
      { at: 0, to: { dusk: 0 } },
      { at: duskFrom, to: { dusk: 0 } },
      { at: duskTo, to: { dusk: 1 } },
      { at: 1, to: { dusk: 1 } },
    ],
    smooth: true,
  };
})();
/** The lamp going out at closing: two flickers, then it fades. From wherever it is. Times in ms. */
const LAMP_OUT = {
  stops: [
    { at: 70, to: { glow: 0.3 } },
    { at: 150, to: { glow: 0.85 } },
    { at: 260, to: { glow: 0.12 } },
    { at: 900, to: { glow: 0 }, ease: ease.cubicOut },
  ],
};
/** The lamp coming back on, scrolling back up from closing. */
const LAMP_BACK = {
  stops: [
    { at: 120, to: { glow: 0.6 } },
    { at: 200, to: { glow: 0.2 } },
    { at: 800, to: { glow: 1 }, ease: ease.cubicOut },
  ],
};
/** The closing words swept off to the left by the cart, and back. */
const SWEPT = (i) => ({ opacity: 0, x: -200 - i * 40, rotate: -3 });
const SWEEP_ORDER = [1, 0, 2]; // the title first: the cart reaches its long line first
/** The name at the end: each letter rises in; the button after. */
const LETTER_OFF = { opacity: 0, y: 70, rotate: 5 };
const BUTTON_OFF = { opacity: 0, y: 20 };
const CALM_OFF = { opacity: 0 };

/**
 * Steam: a clock hand (`rotate`, in degrees) goes round while it rises, and the page spreads its
 * sprites over one turn; `puff` is how much shows. A turn is an angle, so the hand can keep going
 * round with no seam, and it always stops on a whole turn, so it rests where it started.
 */
const STEAM_RATE = 0.35 * 360; // degrees a second
const STEAM_RAMP = 1500; // ms to come up to speed
/** The hand speeding from where it is to the steady rate over the ramp, then steady; never ends. */
const riseUp = (t, start) => {
  const r0 = start.pose.rotate ?? 0;
  const v0 = (start.speed?.rotate ?? 0) / 1000;
  const v = STEAM_RATE / 1000;
  const tr = Math.min(t, STEAM_RAMP);
  return { rotate: r0 + v0 * tr + ((v - v0) * tr * tr) / (2 * STEAM_RAMP) + v * (t - tr) };
};
/** The hand slowing evenly to a stop on the next whole turn it can reach. */
const riseDown = (t, start) => {
  const r0 = start.pose.rotate ?? 0;
  const v0 = Math.max(0, (start.speed?.rotate ?? 0) / 1000);
  // the shortest stop at this speed is v0 * RAMP / 2; carry on to the whole turn past it
  const target = Math.ceil((r0 + (v0 * STEAM_RAMP) / 2) / 360 - 1e-9) * 360;
  const d = target - r0;
  if (d <= 1e-6) return null;
  if (v0 > 1e-4) {
    const T = (2 * d) / v0; // even slowing from v0 to 0 over T covers d
    if (t >= T) return t > T + 1 ? null : { rotate: target };
    return { rotate: r0 + v0 * t - (v0 * t * t) / (2 * T) };
  }
  // barely moving: glide over in a second and a half
  if (t >= STEAM_RAMP) return t > STEAM_RAMP + 1 ? null : { rotate: target };
  return { rotate: r0 + d * ease.sineInOut(t / STEAM_RAMP) };
};

/** Calm: where the camera cuts from one scene's framing to the next, halfway between the two holds. */
const CUTS = SCENES.slice(1).map((_, i) => (SPANS[i].end + SPANS[i + 1].start) / 2);
/** Calm: which scene's framing shows at a point of the scroll. */
const sceneAt = (s) => CUTS.filter((c) => s >= c).length;
const MASUK = SCENES.findIndex((s) => s.id === "masuk");
const SATU_I = SCENES.findIndex((s) => s.id === "satu");
const AMBIL_I = SCENES.findIndex((s) => s.id === "ambil");
/** Calm: a fade with no travel. */
const fade = (el, to, ms, t0) => el.run(easeTo, { to: { opacity: to }, ms, ease: ease.sineInOut }, { at: t0 });

/** The full motion. */
export default function motion(scene) {
  return build(scene, false);
}
/** The calm version, for reduced motion. */
export function calmMotion(scene) {
  return build(scene, true);
}

function build({ engine, node }, calm) {
  const now = () => engine.time().current;
  const raw = engine.value(0);
  // Smooth scroll: critically damped, rests in about 0.7 s, so a flick glides into its stop.
  const scroll = engine.smooth(raw, { stiffness: 90, damping: 19 });

  // --- The camera hangs on a rig: the rig sits on the target and turns (azimuth), the tilt
  // group under it pitches, and the camera sits out along the tilt's z at its distance.
  const first = stage(SCENES[0].camera, 16 / 9);
  const parts = {
    rig: engine.element(node("rig"), {}),
    tilt: engine.element(node("tilt"), {}),
    camera: engine.element(node("camera"), { lens: first.camera.lens }),
  };
  let cameraRuns = [];
  let shape = null;
  /** Lays the stops out for a screen shape. A new shape is a cut: the frame changes at once. */
  const layout = (aspect) => {
    const next = aspect < 1 ? "tall" : `wide:${Math.round(aspect * 100)}`;
    if (next === shape) return;
    const cut = shape !== null;
    shape = next;
    for (const r of cameraRuns.splice(0)) r.stop();
    for (const part of PARTS) {
      const el = parts[part];
      if (cut) el.cut();
      if (calm) {
        // calm: each scene's framing, held still, cut over halfway to the next
        const framings = SCENES.map((scene) => stage(scene.camera, aspect)[part]);
        cameraRuns.push(el.run((s) => framings[sceneAt(s)], {}, { time: scroll }));
      } else cameraRuns.push(el.run(keyframes, { stops: cameraStops(part, aspect), smooth: true }, { time: scroll }));
    }
  };

  // The start of a run on the clock goes on a 30 fps beat, so a fast screen and a slow one start together.
  const beat = 1000 / 30;
  const onBeat = () => Math.ceil((now() - 0.5) / beat) * beat;

  // --- The cart turns on the scroll.
  const cart = engine.element(node("cart"), {});
  if (!calm) {
    cart.run(keyframes, TURN, { time: scroll });
    // The roll away at closing time, on its own lane so the turn above keeps its keys.
    cart.lane("roll", { mode: "replace" });
    cart.run(keyframes, ROLL_STOPS, { time: scroll, lane: "roll" });
  }

  // --- The front glass and the six names, both on the scroll.
  const glass = engine.element(node("glass"), { open: 0 });
  if (calm) glass.run((s) => ({ open: sceneAt(s) >= MASUK && sceneAt(s) <= AMBIL_I ? 1 : 0 }), {}, { time: scroll });
  else glass.run(keyframes, GLASS, { time: scroll });
  // The names play on the clock once the scroll passes their point, so a fast flick never
  // snaps them: in, one after another, when scrolling down; out together when going back.
  const names = KINDS.map((_, i) => engine.element(node("name", { i }), calm ? { opacity: 0 } : NAME_FROM(i)));
  const namesIn = (t0) =>
    names.forEach((el, i) =>
      calm
        ? fade(el, 1, 500, t0)
        : el.run(easeTo, { to: NAME_AT, ms: 680, ease: ease.expoOut }, { at: t0 + stagger(i, names.length, { each: 70 }) }),
    );
  const namesOut = (t0) =>
    names.forEach((el, i) =>
      calm ? fade(el, 0, 300, t0) : el.run(easeTo, { to: NAME_FROM(i), ms: 320, ease: ease.cubicIn }, { at: t0 }),
    );
  engine.cross(scroll, NAMES_AT(), (way) => (way === "forward" ? namesIn(onBeat()) : namesOut(onBeat())));

  // --- Satu per satu. The plate and the wash follow the scroll; which piece is on the plate
  // changes on the clock when the scroll passes an edge, like the names, so a flick never snaps it.
  const plate = engine.element(node("plate"), { show: 0 });
  const studio = engine.element(node("studio"), { tint: 0, wash: 0 });
  studio.lane("wash", { mode: "replace" });
  const near = (on, t0) => {
    plate.run(easeTo, { to: { show: on ? 1 : 0 }, ms: on ? 520 : 360, ease: ease.cubicInOut }, { at: t0 });
    studio.run(easeTo, { to: { wash: on ? 1 : 0 }, ms: on ? 800 : 500, ease: ease.cubicInOut }, { at: t0, lane: "wash" });
  };
  const [nearFrom, nearTo] = PLATE_EDGES();
  if (!calm) {
    engine.cross(scroll, nearFrom, (way) => near(way === "forward", onBeat()));
    engine.cross(scroll, nearTo, (way) => near(way !== "forward", onBeat()));
  }
  const spin = engine.element(node("spin"), {});
  if (!calm) spin.run(keyframes, SPIN, { time: scroll });
  const pieces = KINDS.map((_, i) => engine.element(node("piece", { i }), calm ? { opacity: 0 } : PIECE_OFF));
  const labels = KINDS.map((_, i) => engine.element(node("label", { i }), calm ? { opacity: 0 } : LABEL_OFF));
  let shown = -1;
  const show = (i, t0) => {
    if (i === shown) return;
    const was = shown;
    shown = i;
    if (was >= 0 && calm) {
      fade(pieces[was], 0, 260, t0);
      fade(labels[was], 0, 260, t0);
    } else if (was >= 0) {
      pieces[was].run(easeTo, { to: PIECE_OFF, ms: 240, ease: ease.cubicIn }, { at: t0 });
      labels[was].run(springTo, { to: LABEL_OFF, stiffness: 320, damping: 36 }, { at: t0 });
    }
    // everything starts now, never later: a run waiting to start would take over from one
    // started after it, and a fast flick could leave the wrong piece up
    if (i >= 0 && calm) {
      fade(pieces[i], 1, 420, t0);
      fade(labels[i], 1, 420, t0);
    } else if (i >= 0) {
      pieces[i].run(springTo, { to: PIECE_ON, stiffness: 210, damping: 17 }, { at: t0 });
      labels[i].run(springTo, { to: LABEL_ON, stiffness: 150, damping: 25 }, { at: t0 });
    }
    if (i >= 0) {
      studio.run(easeTo, { to: { tint: i }, ms: 700, ease: ease.cubicInOut }, { at: t0 });
    }
  };
  const { edges } = SATU();
  edges.forEach((edge, k) => {
    // past edge k (scrolling down) piece k is on, past the last edge none; going back, the one before
    const ahead = k < KINDS.length ? k : -1;
    const behind = k - 1;
    engine.cross(scroll, edge, (way) => show(way === "forward" ? ahead : behind, onBeat()));
  });

  // Drag to spin the piece: the drag adds a turn on its own lane. On release it springs on to
  // the nearest whole turn ahead, so the piece always comes to rest facing you.
  const dragTurn = engine.value(0);
  // calm: critically damped, so a let-go piece settles without swinging past
  const dragged = engine.smooth(dragTurn, { stiffness: 140, damping: calm ? 24 : 17 });
  spin.lane("drag", { mode: "add" });
  spin.run((t) => ({ rotateY: t }), {}, { time: dragged, lane: "drag" });
  /** A drag moved by `deg` degrees of turn. */
  const drag = (deg) => {
    if (shown < 0) return;
    dragTurn.set(dragTurn.current + deg);
  };
  /** The drag ended, moving at `speed` degrees a second: carry on a little, then settle on a whole turn. */
  const release = (speed = 0) => {
    const ahead = dragTurn.current + Math.max(-540, Math.min(540, speed * 0.35));
    dragTurn.set(Math.round(ahead / 360) * 360);
  };

  // --- Ambil. Each piece in the trays is an element of its own (the page draws them as
  // instances): it hops and tips when the pointer passes, and shrinks away when taken. A
  // taken piece's copy flies in an arc into the bag, which bumps as it lands.
  let piles = [];
  /** The trays hold `count` pieces; the page made them. Call once they have loaded. */
  const pileCount = (count) => {
    piles = Array.from({ length: count }, (_, i) => {
      const el = engine.element(node("pile", { i }), { ny: 0, nt: 0, size: 1 });
      el.lane("nudge", { mode: "add" });
      return el;
    });
  };
  const taken = new Set();
  let taking = false;
  const [ambilFrom, ambilTo] = AMBIL_EDGES();
  const refill = (t0) => {
    [...taken].forEach((i, n) => {
      if (calm) piles[i].run(easeTo, { to: { size: 1 }, ms: 1, ease: ease.linear }, { at: t0 });
      else piles[i].run(springTo, { to: { size: 1 }, stiffness: 240, damping: 20 }, { at: t0 + n * 45 });
    });
    taken.clear();
  };
  const bagOff = calm ? { opacity: 0 } : { opacity: 0, y: -14 };
  const bag = engine.element(node("bag"), bagOff);
  bag.lane("bump", { mode: "add" });
  const bagShow = (on, t0) =>
    bag.run(easeTo, { to: on ? { opacity: 1, y: 0 } : bagOff, ms: on ? 480 : 300, ease: ease.cubicOut }, { at: t0 });
  engine.cross(scroll, ambilFrom, (way) => {
    taking = way === "forward";
    bagShow(taking, onBeat());
    if (!taking) refill(onBeat());
  });
  engine.cross(scroll, ambilTo, (way) => {
    taking = way !== "forward";
    if (!taking) refill(onBeat() + TOSS_MS);
  });
  /** The pointer passed over piece `i`, moving this way (-1 left, 1 right). */
  const nudge = (i, dir = 1) => {
    if (calm || !piles[i] || taken.has(i)) return;
    piles[i].run(kick, { speed: { ny: 0.22, nt: 160 * dir }, stiffness: 380, damping: 13 }, { lane: "nudge" });
  };
  let counted = () => {};
  let count = 0;
  /**
   * Piece `i` was tapped: it leaves its tray, and a copy flies from `from` to `to` (world
   * points the page measured: the piece, and a point just under the bag). Returns false when
   * taking is off or the piece is already gone.
   */
  const take = (i, from, to) => {
    if (!taking || !piles[i] || taken.has(i)) return false;
    taken.add(i);
    const t0 = now();
    if (calm) {
      // calm: the piece leaves its tray and the count goes up; nothing flies
      piles[i].run(easeTo, { to: { size: 0 }, ms: 1, ease: ease.linear }, { at: t0 });
      const stop = engine.cross(engine.time(), t0 + 120, () => {
        stop();
        count += 1;
        counted(count, i);
      });
      return true;
    }
    piles[i].run(easeTo, { to: { size: 0 }, ms: 90, ease: ease.cubicIn }, { at: t0 });
    const flyer = engine.element(node("flyer", { i }), {});
    flyer.run(
      arc,
      {
        to: { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z, scale: 0.45, rotateY: 280, rotateX: 60 },
        ms: TOSS_MS,
        height: -0.16,
      },
      { at: t0 },
    );
    flyer.remove({ at: t0 + TOSS_MS });
    const land = t0 + TOSS_MS;
    bag.run(kick, { speed: { y: -220, rotate: 70 }, stiffness: 420, damping: 15 }, { at: land, lane: "bump" });
    const stop = engine.cross(engine.time(), land, () => {
      stop();
      count += 1;
      counted(count, i);
    });
    return true;
  };

  // --- The lamp: off until the page opens, and out again at closing time.
  const lamp = engine.element(node("lamp"), { glow: 0 });
  const tutup = TUTUP();
  const lampTo = (on, t0) => lamp.run(easeTo, { to: { glow: on ? 1 : 0 }, ms: on ? 900 : 700, ease: ease.sineInOut }, { at: t0 });
  engine.cross(scroll, tutup.lampOff, (way) => {
    if (!opened) return;
    if (calm) lampTo(way !== "forward", onBeat());
    else lamp.run(keyframes, way === "forward" ? LAMP_OUT : LAMP_BACK, { at: onBeat() });
  });

  // --- Tutup: the evening comes in on the scroll; steam rises from the wok on the clock while
  // the cart is there. `rise` keeps going at an even rate, ramped up and down so it never jerks.
  studio.lane("dusk", { mode: "replace" });
  studio.run(keyframes, DUSK, { time: scroll, lane: "dusk" });
  const steam = engine.element(node("steam"), { puff: 0 });
  const hand = engine.element(node("steamClock"), {});
  const steamOn = (t0) => {
    hand.run(riseUp, {}, { at: t0 });
    steam.run(easeTo, { to: { puff: 1 }, ms: 1400, ease: ease.cubicOut }, { at: t0 });
  };
  const steamOff = (t0) => {
    steam.run(easeTo, { to: { puff: 0 }, ms: 1100, ease: ease.cubicOut }, { at: t0 });
    hand.run(riseDown, {}, { at: t0 });
  };
  if (!calm) {
    engine.cross(scroll, tutup.steamFrom, (way) => (way === "forward" ? steamOn(onBeat()) : steamOff(onBeat())));
    engine.cross(scroll, tutup.steamTo, (way) => (way === "forward" ? steamOff(onBeat()) : steamOn(onBeat())));
  }

  // --- The end of Tutup: the cart sweeps the words away, then the name and the button come in.
  // Both play on the clock when the scroll passes their point, as the names do.
  const closing = [0, 1, 2].map((i) => engine.element(node("closing", { i }), {}));
  const sweep = (away, t0) =>
    SWEEP_ORDER.forEach((i, n) => {
      if (calm) {
        // calm: the words and the cart fade where they are
        fade(closing[i], away ? 0 : 1, away ? 420 : 500, t0);
        if (n === 0) fade(cart, away ? 0 : 1, away ? 700 : 500, t0);
      } else if (away) closing[i].run(easeTo, { to: SWEPT(i), ms: 460, ease: ease.cubicIn }, { at: t0 + n * 60 });
      else closing[i].run(springTo, { to: { opacity: 1, x: 0, rotate: 0 }, stiffness: 170, damping: 22 }, { at: t0 + n * 50 });
    });
  engine.cross(scroll, tutup.swipe, (way) => sweep(way === "forward", onBeat()));
  let outroLetters = [];
  const letterOff = calm ? CALM_OFF : LETTER_OFF;
  const buttonOff = calm ? CALM_OFF : BUTTON_OFF;
  const outroButton = engine.element(node("outroButton"), buttonOff);
  let outroShown = () => {};
  const outro = (on, t0) => {
    outroShown(on);
    if (on && calm) {
      outroLetters.forEach((el) => fade(el, 1, 700, t0));
      fade(outroButton, 1, 600, t0 + 300);
    } else if (on) {
      outroLetters.forEach((el, i) =>
        el.run(easeTo, { to: { opacity: 1, y: 0, rotate: 0 }, ms: 820, ease: ease.expoOut }, { at: t0 + stagger(i, outroLetters.length, { each: 45 }) }),
      );
      outroButton.run(easeTo, { to: { opacity: 1, y: 0 }, ms: 600, ease: ease.cubicOut }, { at: t0 + outroLetters.length * 45 + 250 });
    } else {
      outroLetters.forEach((el) => el.run(easeTo, { to: letterOff, ms: 280, ease: ease.cubicIn }, { at: t0 }));
      outroButton.run(easeTo, { to: buttonOff, ms: 220, ease: ease.cubicIn }, { at: t0 });
    }
  };
  engine.cross(scroll, tutup.outro, (way) => outro(way === "forward", onBeat()));
  /** The name at the end has `count` letters; the page split it. Call once. */
  const outroWord = (count) => {
    outroLetters = Array.from({ length: count }, (_, i) => engine.element(node("outroLetter", { i }), letterOff));
  };

  // --- Calm: the plate shows with its scene's framing, cut in with it; the studio's wash fades
  // over the cut. The page dips its veil at each cut (`onCut`).
  let cutMade = () => {};
  if (calm) {
    plate.run((s) => ({ show: sceneAt(s) === SATU_I ? 1 : 0 }), {}, { time: scroll });
    CUTS.forEach((c, k) =>
      engine.cross(scroll, c, (way) => {
        const i = way === "forward" ? k + 1 : k;
        cutMade(i);
        studio.run(easeTo, { to: { wash: i === SATU_I ? 1 : 0 }, ms: 700, ease: ease.sineInOut }, { at: onBeat(), lane: "wash" });
      }),
    );
  }
  layout(16 / 9);

  // --- The opening words: the title's letters rise in one after another, then the lines
  // around it. All wait unseen until `open`.
  let letters = [];
  const around = [0, 1].map((i) => engine.element(node("intro", { i }), calm ? CALM_OFF : { opacity: 0, y: 14 }));
  /** The opening title has `count` letters; the page split it. Call once, before `open`. */
  const title = (count) => {
    letters = Array.from({ length: count }, (_, i) =>
      engine.element(node("letter", { i }), calm ? CALM_OFF : { opacity: 0, y: 46, rotate: 4 }),
    );
  };

  let opened = false;
  /** Everything has loaded: open the page. */
  const open = () => {
    if (opened) return;
    opened = true;
    const t0 = now();
    if (calm) {
      // calm: the words fade in together and the lamp warms up, with no flicker
      letters.forEach((el) => fade(el, 1, 800, t0 + 120));
      around.forEach((el) => fade(el, 1, 800, t0 + 420));
      if (raw.current < tutup.lampOff) lampTo(true, t0 + 300);
      return;
    }
    const each = 26;
    letters.forEach((el, i) => {
      el.run(
        easeTo,
        { to: { opacity: 1, y: 0, rotate: 0 }, ms: 760, ease: ease.expoOut },
        { at: t0 + 120 + stagger(i, letters.length, { each }) },
      );
    });
    const after = t0 + 120 + letters.length * each + 200;
    around.forEach((el, i) => {
      el.run(easeTo, { to: { opacity: 1, y: 0 }, ms: 600, ease: ease.cubicOut }, { at: after + i * 120 });
    });
    // opened already past closing time (a reload at the bottom): the lamp stays out
    if (raw.current < tutup.lampOff) lamp.run(keyframes, LAMP_ON, { at: t0 + 300 });
  };

  return {
    /** How far the page has scrolled, 0 to 1. */
    progress: (n) => raw.set(n),
    /** A jump to a point in the scroll (a link to a scene): lands at once, with no glide. */
    jump: (n) => raw.set(n, { jump: true }),
    /** Calm: calls `fn(scene)` when the camera cuts to a scene's framing, for the page's dip. */
    onCut: (fn) => {
      cutMade = fn;
    },
    /** A drag on the plate turned the piece by this many degrees. */
    drag,
    /** The drag let go, at this speed in degrees a second. */
    release,
    /** The trays hold this many pieces. */
    piles: pileCount,
    /** The pointer passed over a piece in the trays. */
    nudge,
    /** A piece in the trays was tapped. */
    take,
    /** Whether a tap takes a piece now (the Ambil scene). */
    canTake: () => taking,
    /** Calls `fn(count, i)` each time a piece lands in the bag. */
    onCount: (fn) => {
      counted = fn;
    },
    /** Which piece is on the plate, or -1. */
    piece: () => shown,
    /** The screen's width over its height. */
    layout,
    title,
    /** The name at the end has this many letters. */
    outroWord,
    /** Calls `fn(shown)` when the name and its button come in (true) or go (false). */
    onOutro: (fn) => {
      outroShown = fn;
    },
    open,
  };
}
