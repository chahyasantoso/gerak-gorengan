// "Satu gigit, satu cabe." A flight of chillies comes in from the right and drags red over the menu;
// a bakwan falls between the two lines, knocks the letters about and gets bitten. Then it falls on,
// onto the heap of the next section. Positions here are stage units from the top of the screen.
import { clamp, kick, mix } from "gerak/moves";
import { CABE, CHILLIES, LINES, PILE } from "./content.js";
import { createHand } from "./hand.js";
import { seen } from "./gerobak.js";
import { smooth } from "./opening.js";
import { behind, chilliLine, heapSpot, layout } from "./layout.js";
import { WMIN, giveWay } from "./type.js";

const TURN = 8; // the bakwan between the lines; layout.js says where
const R = 195; // its radius there
export const CRUMBS = 9;
// The chillies come in ahead of the red: from outside the screen, `FAR` behind their places, between these.
export const COME = [CABE - 42, CABE + 50];
const FAR = 520;
const READY = CABE - 140; // from here on they wait there, drawn

export const redEdge = (v, h, s) => mix(1560 + s, behind(h, s), smooth(CABE + 6, CABE + 88, v));

// The bakwan on its own path. `h` is the stage's height.
function bakwanAt(v, h, e, b, out) {
  const REST = layout(h, e).bite;
  const fall = clamp((v - CABE - 84) / 42, 0, 1);
  const on = smooth(PILE + 14, PILE + 92, v);
  const top = heapSpot("bakwan", h, e, b, out);
  const y = mix(-420, REST.y, fall * fall * (1.6 - 0.6 * fall));
  // On its way to the heap it first lifts a little.
  const hop = 150 * Math.sin(Math.PI * clamp(on * 1.25, 0, 1));
  return {
    x: mix(REST.x + 90 * (1 - fall), top.x, on),
    y: mix(y, top.y, on * on) - hop,
    turn: TURN + 200 * (1 - fall) - 340 * on,
    scale: mix(mix(1.45, 1, fall) * REST.scale, 0.36, on),
  };
}

export function cabe({ engine, node, page, view, cam, scroll }) {
  engine.derive(node("cabe"), [scroll], ({ v }) => ({ opacity: v > READY && v < PILE + 96 ? 1 : 0 }));
  const edge = engine.derive(node("field-cabe"), [page, view], ({ v }, { h, s, b }) => ({ x: redEdge(v, h + b, s) }));
  engine.derive(node("mark-cabe"), [page], ({ v }) => ({ opacity: smooth(CABE + 76, CABE + 88, v) }));

  const hand = createHand(engine, node("hand-cabe"), 735, 455);
  const bakwan = engine.derive(node("bite"), [page, view, hand.el, cam], ({ v }, { h, e, b }, held, c) => {
    const REST = layout(h, e).bite;
    const path = bakwanAt(v, h, e, b, c.out);
    // On its heap it goes along with the zoom out.
    const own = { ...path, ...seen(c, h, path.x, path.y), scale: path.scale * c.k };
    const x = mix(own.x, held.x, held.grip);
    const y = mix(own.y, held.y, held.grip);
    return {
      ...own,
      x,
      y,
      turn: own.turn + (x - own.x) * 0.16,
      // How far it is off its place, for the letters: 0 at rest, 1 when loose.
      loose: clamp(Math.hypot(x - REST.x, y - REST.y) / 110, 0, 1),
      bite: smooth(CABE + 142, CABE + 154, v),
      opacity: v > CABE + 60 ? 1 : 0,
    };
  });

  // The words: the first line drops in from above, the second comes up from below.
  LINES.forEach((line, k) => {
    [...line.text].forEach((c, j) => {
      const from = (h) => (k ? 640 : -560) * (h / 900);
      const start = CABE + 36 + j * 2.6 + k * 8;
      engine.derive(node(`line-${k}-${j}`), [page, view, bakwan], ({ v }, { h, e, b: more }, b) => {
        const L = chilliLine(k, h, e)[j];
        const come = from(h + more) * (1 - smooth(start, start + 34, v));
        const go = -(h + 80) * smooth(PILE + 8 + j * 1.6, PILE + 86 + j * 1.6, v);
        const y = L.top + come + go;
        const g = giveWay(L.x + L.w / 2, L.mid + y, b.x, b.y, R * b.scale + 170, b.loose);
        return {
          x: L.x + g.x,
          y: y + g.y,
          rotate: g.rotate + (come / (0.62 * h)) * (j % 2 ? 14 : -11),
          wdth: mix(L.wdth, WMIN, g.push * 0.7),
        };
      });
    });
  });
  engine.derive(node("copy-cabe"), [page, view], ({ v }, { h, e }) => ({
    opacity: smooth(CABE + 108, CABE + 126, v) * (1 - smooth(PILE + 4, PILE + 26, v)),
    y: e < 0 ? 0 : (h - 900) / 2,
  }));

  // Each chilli flies in tip first with the red, then swings round to its own place. A tap spins it;
  // the falling bakwan knocks it aside.
  const chillies = CHILLIES.map((c, n) => {
    const k = n % 6; // they come and go in two waves at once
    return engine.derive(node(`chili-${n}`), [edge, page, view, bakwan], (red, { v }, { h, e }, b) => {
      const mid = (h - 900) / 2;
      const [px, py, turned = c.turn] = e < 0 ? c.tall : [c.x, c.y];
      const cx = 720 + (px - 720) * (1 + e / 720);
      // On a phone they lie along the edges of a taller page, most of them under the words.
      const under = Math.min(h - 240, Math.max(h * 0.75, 260 + layout(h, e).row * 3.2));
      const cy = e >= 0 ? mid + py : py < 100 ? py : py > 700 ? under + py - 830 : (py / 900) * h;
      const lane = e < 0 ? (c.lane / 900) * h : mid + c.lane;
      const turn = smooth(CABE + 40 + k * 3, CABE + 96 + k * 3, v);
      const sway = smooth(CABE, CABE + 24, v) * (1 - turn); // a little wobble, only while it flies
      const fly = { x: red.x + c.lead + FAR * (1 - smooth(...COME, v)), y: lane + 16 * sway * Math.sin(v / 5 + k * 2), rotate: 180 + 5 * sway * Math.sin(v / 6 + k) };
      const home = { x: cx, y: cy, rotate: turned };
      const off = smooth(PILE + k * 4, PILE + 74 + k * 4, v);
      const g = giveWay(cx, cy, b.x, b.y, 330, b.loose * turn);
      return {
        x: mix(fly.x, home.x, turn) + g.x,
        y: mix(fly.y, home.y, turn) + g.y - (h + 60 * (k % 3)) * off,
        rotate: mix(fly.rotate, home.rotate, turn) + g.rotate * 2 - 80 * off,
      };
    });
  });

  // Crumbs fly from the bite.
  for (let k = 0; k < CRUMBS; k++) {
    const a = -1.5 + (k / CRUMBS) * 2.2;
    const far = 120 + ((k * 61) % 130);
    engine.derive(node(`crumb-${k}`), [page, bakwan], ({ v }, b) => {
      const u = clamp((v - CABE - 142) / 46, 0, 1);
      const out = 1 - (1 - u) * (1 - u);
      return {
        x: b.x + 128 + Math.cos(a) * far * out,
        y: b.y - 96 + Math.sin(a) * far * out + 620 * u * u,
        rotate: 500 * u * (k % 2 ? 1 : -1),
        scale: 0.5 + ((k * 37) % 60) / 80,
        opacity: u > 0 && u < 1 ? Math.min(1, u * 12, (1 - u) * 5) : 0,
      };
    });
  }

  return {
    bakwan,
    chillies,
    holdBite: hand.hold,
    dropBite: hand.drop,
    pokeBite: (side) =>
      bakwan.run(kick, { speed: { y: -1300, turn: -side * 520 - 60, scale: 1.8, loose: 14 }, stiffness: 130, damping: 9 }, { lane: "poke" }),
    flick: (k, side) =>
      chillies[k].run(kick, { speed: { x: side * 900, y: -900, rotate: side * 1500 }, stiffness: 90, damping: 9 }, { lane: "flick" }),
  };
}
