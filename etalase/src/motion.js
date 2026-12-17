// All the motion of the Etalase page, as a gerak motion module: it reads no browser global,
// and the page calls its inputs. `npx gerak check etalase/src/motion.js etalase/check/motion.json`
// plays it on numbers.
//
// Step 1, the stage: only the camera moves, and only with the scroll. It travels through the
// six scenes' stops; each scene holds still for a little scroll around its stop, so the words
// can be read with the cart at rest.
import { keyframes } from "gerak/moves";
import { HOLD, SCENES, sceneAt, stage } from "./content.js";

const PARTS = ["rig", "tilt", "camera"];

/** One part's keyframe stops: a hold around each scene's stop, eased in and out between. */
function stopsFor(part, aspect) {
  const stops = [];
  SCENES.forEach((scene, i) => {
    const to = stage(scene.camera, aspect)[part];
    const at = sceneAt(i);
    if (i > 0) stops.push({ at: at - HOLD, to });
    stops.push({ at: i === 0 ? 0 : at, to });
    if (i < SCENES.length - 1) stops.push({ at: at + HOLD, to });
  });
  return stops;
}

export default function motion({ engine, node }) {
  const raw = engine.value(0);
  // Smooth scroll: critically damped, rests in about 0.7 s, so a flick glides into its stop.
  const scroll = engine.smooth(raw, { stiffness: 90, damping: 19 });

  // The camera hangs on a rig: the rig sits on the target and turns (azimuth), the tilt group
  // under it pitches, and the camera sits out along the tilt's z at its distance. Turning the
  // rig orbits the camera round the target while it keeps looking at it.
  const first = stage(SCENES[0].camera, 16 / 9);
  const parts = {
    rig: engine.element(node("rig"), {}),
    tilt: engine.element(node("tilt"), {}),
    camera: engine.element(node("camera"), { lens: first.camera.lens }),
  };

  let runs = [];
  let shape = null;
  /** Lays the stops out for a screen shape. A new shape is a cut: the frame changes at once. */
  const layout = (aspect) => {
    const next = aspect < 1 ? "tall" : `wide:${Math.round(aspect * 100)}`;
    if (next === shape) return;
    const cut = shape !== null;
    shape = next;
    for (const r of runs.splice(0)) r.stop();
    for (const part of PARTS) {
      const el = parts[part];
      if (cut) el.cut();
      runs.push(el.run(keyframes, { stops: stopsFor(part, aspect), smooth: true }, { time: scroll }));
    }
  };
  layout(16 / 9);

  return {
    /** How far the page has scrolled, 0 to 1. */
    progress: (n) => raw.set(n),
    /** A jump to a point in the scroll (a link to a scene): lands at once, with no glide. */
    jump: (n) => raw.set(n, { jump: true }),
    /** The screen's width over its height. */
    layout,
  };
}
