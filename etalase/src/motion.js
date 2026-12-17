// All the motion of the Etalase page, as a gerak motion module: it reads no browser global,
// and the page calls its inputs. `npx gerak check etalase/src/motion.js etalase/check/motion.json`
// plays it on numbers.
//
// The rule: what the camera and the cart do follows the scroll; what happens when the page
// opens (the title, the lamp) plays once on its own clock.
import { ease, easeTo, keyframes, springTo, stagger } from "gerak/moves";
import { KINDS, SCENES, SPANS, stage } from "./content.js";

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

export default function motion({ engine, node }) {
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
      cameraRuns.push(el.run(keyframes, { stops: cameraStops(part, aspect), smooth: true }, { time: scroll }));
    }
  };
  layout(16 / 9);

  // --- The cart turns on the scroll.
  const cart = engine.element(node("cart"), {});
  cart.run(keyframes, TURN, { time: scroll });

  // --- The front glass and the six names, both on the scroll.
  const glass = engine.element(node("glass"), { open: 0 });
  glass.run(keyframes, GLASS, { time: scroll });
  // The names play on the clock once the scroll passes their point, so a fast flick never
  // snaps them: in, one after another, when scrolling down; out together when going back.
  const names = KINDS.map((_, i) => engine.element(node("name", { i }), NAME_FROM(i)));
  const namesIn = (t0) =>
    names.forEach((el, i) =>
      el.run(easeTo, { to: NAME_AT, ms: 680, ease: ease.expoOut }, { at: t0 + stagger(i, names.length, { each: 70 }) }),
    );
  const namesOut = (t0) =>
    names.forEach((el, i) => el.run(easeTo, { to: NAME_FROM(i), ms: 320, ease: ease.cubicIn }, { at: t0 }));
  // The start goes on a 30 fps beat, so a fast screen and a slow one start the names together.
  const beat = 1000 / 30;
  const onBeat = () => Math.ceil((now() - 0.5) / beat) * beat;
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
  engine.cross(scroll, nearFrom, (way) => near(way === "forward", onBeat()));
  engine.cross(scroll, nearTo, (way) => near(way !== "forward", onBeat()));
  const spin = engine.element(node("spin"), {});
  spin.run(keyframes, SPIN, { time: scroll });
  const pieces = KINDS.map((_, i) => engine.element(node("piece", { i }), PIECE_OFF));
  const labels = KINDS.map((_, i) => engine.element(node("label", { i }), LABEL_OFF));
  let shown = -1;
  const show = (i, t0) => {
    if (i === shown) return;
    const was = shown;
    shown = i;
    if (was >= 0) {
      pieces[was].run(easeTo, { to: PIECE_OFF, ms: 240, ease: ease.cubicIn }, { at: t0 });
      labels[was].run(springTo, { to: LABEL_OFF, stiffness: 320, damping: 36 }, { at: t0 });
    }
    // everything starts now, never later: a run waiting to start would take over from one
    // started after it, and a fast flick could leave the wrong piece up
    if (i >= 0) {
      pieces[i].run(springTo, { to: PIECE_ON, stiffness: 210, damping: 17 }, { at: t0 });
      labels[i].run(springTo, { to: LABEL_ON, stiffness: 150, damping: 25 }, { at: t0 });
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
  const dragged = engine.smooth(dragTurn, { stiffness: 140, damping: 17 });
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

  // --- The lamp: off until the page opens.
  const lamp = engine.element(node("lamp"), { glow: 0 });

  // --- The opening words: the title's letters rise in one after another, then the lines
  // around it. All wait unseen until `open`.
  let letters = [];
  const around = [0, 1].map((i) => engine.element(node("intro", { i }), { opacity: 0, y: 14 }));
  /** The opening title has `count` letters; the page split it. Call once, before `open`. */
  const title = (count) => {
    letters = Array.from({ length: count }, (_, i) =>
      engine.element(node("letter", { i }), { opacity: 0, y: 46, rotate: 4 }),
    );
  };

  let opened = false;
  /** Everything has loaded: open the page. */
  const open = () => {
    if (opened) return;
    opened = true;
    const t0 = now();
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
    lamp.run(keyframes, LAMP_ON, { at: t0 + 300 });
  };

  return {
    /** How far the page has scrolled, 0 to 1. */
    progress: (n) => raw.set(n),
    /** A jump to a point in the scroll (a link to a scene): lands at once, with no glide. */
    jump: (n) => raw.set(n, { jump: true }),
    /** A drag on the plate turned the piece by this many degrees. */
    drag,
    /** The drag let go, at this speed in degrees a second. */
    release,
    /** Which piece is on the plate, or -1. */
    piece: () => shown,
    /** The screen's width over its height. */
    layout,
    title,
    open,
  };
}
