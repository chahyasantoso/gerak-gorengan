// All the motion of the Etalase page, as a gerak motion module: it reads no browser global,
// and the page calls its inputs. `npx gerak check etalase/src/motion.js etalase/check/motion.json`
// plays it on numbers.
//
// The rule: what the camera and the cart do follows the scroll; what happens when the page
// opens (the title, the lamp) plays once on its own clock.
import { ease, easeTo, keyframes, stagger } from "gerak/moves";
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
    /** The screen's width over its height. */
    layout,
    title,
    open,
  };
}
