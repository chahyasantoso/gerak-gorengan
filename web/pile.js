// The pile you pick from, and the paper bag. Pink comes up from below with six heaps on it. A tap on
// a heap sends a piece to the bag; or drag one there yourself.
// Positions are stage units from the top of the screen; the heaps stand on its bottom edge, `h`.
import { clamp, ease, easeTo, kick, mix, springTo } from "gerak/moves";
import { BAG, FLOAT, GEROBAK, HEAPS, PICK_WORD, PILE } from "./content.js";
import { bagAt, leftAt } from "./bungkus.js";
import { seen } from "./gerobak.js";
import { bagFloat, heapAt, layout, rowOf, sizeOf, tagAt } from "./layout.js";
import { smooth } from "./opening.js";
import { WMIN, giveWay, spreadLine } from "./type.js";
import { CAPIT } from "./version.js";

const FLIGHT = 640; // ms from a heap to the bag
const GRAVITY = 6800; // units a second, each second: how a piece falls that the claw lets go
const CLOSE_UP = 2.2; // how big a piece is when it is shown, against the bag (a small bag counts as 1)
const POP = 250; // how high a piece jumps that is taken out
const SPOTS = [-62, 58, -4, 104, -108, 30]; // where pieces come to lie across the bag's mouth

// Comes up past its place and settles back, as one curve of the scroll.
const settle = (a, b, v) => {
  const u = clamp((v - a) / (b - a), 0, 1) - 1;
  return 1 + 2.3 * u * u * u + 1.3 * u * u;
};

// The bag's place while Bungkus is closed: the corner, but on the deck of the claw machine while that is there.
function bagRests(v, { h, s, e }, open) {
  const corner = bagFloat(h, e, s, open);
  if (!CAPIT) return corner;
  const { bag } = layout(h, e).machine;
  const u = onDeck(v);
  return { x: mix(corner.x, bag.x, u), y: mix(corner.y, bag.y + open, u), scale: mix(corner.scale, bag.scale, u) };
}
const onDeck = (v) => (CAPIT ? smooth(PILE + 72, PILE + 124, v) * (1 - smooth(GEROBAK - 12, GEROBAK + 56, v)) : 0);

// `pusher` is the claw, if there is one: the word gives way to it.
export function pile({ engine, node, page, view, bar, cam, hand, pusher }) {
  engine.derive(node("pile"), [page], ({ v }) => ({ opacity: v > PILE ? 1 : 0 }));
  engine.derive(node("field-pile"), [page], ({ v }) => ({ rise: smooth(PILE + 6, PILE + 92, v) }));

  // Where the pointer is while it drags a piece: the word gives way to it.
  const touch = pusher ?? engine.element(node("touch"), { x: 0, y: 900, near: 0 });
  const line = spreadLine(PICK_WORD.text, 40, 1400, (e) => sizeOf(PICK_WORD.text, e, PICK_WORD.size));
  const word = [...PICK_WORD.text].map((c, j) =>
    engine.derive(node(`pick-${j}`), [page, touch, view, cam], ({ v }, t, { h, e }, cm) => {
      const L = line(e)[j];
      const { mid } = layout(h, e).pick;
      const below = (h + 200) * (1 - settle(PILE + 52 + j * 6, PILE + 118 + j * 6, v));
      const g = giveWay(L.x + L.w / 2, mid + below, t.x, t.y, 330, t.near);
      // As the camera backs away the word drops down behind the heaps.
      const gone = smooth(GEROBAK - 10 + j * 4, GEROBAK + 50 + j * 4, v);
      const at = seen(cm, h, L.x + L.w / 2 + g.x, mid + below + g.y + (h + 150) * gone * gone);
      return {
        x: at.x - L.w / 2,
        y: at.y - mid,
        rotate: g.rotate + (j % 2 ? 24 : -20) * gone,
        wdth: mix(L.wdth, WMIN, g.push * 0.7),
        scale: cm.k,
        opacity: gone < 1 ? 1 : 0,
      };
    }),
  );

  const heaps = HEAPS.map((heap) =>
    engine.derive(node(`heap-${heap.id}`), [page, view, cam], ({ v }, { h, e, b }, cm) => {
      const p = heapAt(heap, h, e, b, cm.out);
      const start = PILE + 20 + (e < 0 ? rowOf(heap, e) * 13 + (heap.order % 2) * 5 : heap.order * 7);
      return {
        ...seen(cm, h, p.x, p.y + (e < 0 ? h * 0.75 : 760) * (1 - settle(start, start + 72, v))),
        scaleX: p.k * cm.k,
        scaleY: p.k * cm.k,
      };
    }),
  );
  const tags = HEAPS.map((heap, i) =>
    engine.derive(node(`tag-${heap.id}`), [page, view, cam], ({ v }, { h, e, b }, cm) => ({
      ...seen(cm, h, tagAt(heap, h, e, b).x, tagAt(heap, h, e, b).y),
      rotate: heap.tag[2],
      scale: tagAt(heap, h, e, b).k * Math.max(0, settle(PILE + 104 + i * 5, PILE + 128 + i * 5, v)) * (1 - smooth(GEROBAK - 24 + i * 3, GEROBAK + 4 + i * 3, v)),
    })),
  );

  const bag = engine.derive(node("bag"), [view, hand, bar, page], (room, hand, { open }, { v }) => {
    const { h, s, e, b } = room;
    return bagAt(bagRests(v, room, open), layout(h, e), hand, open, h + b, s);
  });
  engine.derive(node("bag-front"), [bag], (b) => ({ ...b }));
  // Its disc stays in the corner: it closes as the bag takes off, and opens again under it.
  engine.derive(node("disc"), [view, hand, bar, page], ({ h, s, e }, hand, { open }, { v }) => {
    const { x, y, scale } = bagFloat(h, e, s, open);
    return { x, y: y - FLOAT.up * scale, scale: scale * (1 - smooth(0, 0.45, leftAt(hand))) * (1 - smooth(0, 0.6, onDeck(v))) };
  });
  const fill = engine.element(node("fill"), { n: 0 });

  let calm = false;
  let count = 0;
  const picks = new Map(); // name -> { hand, el, place }

  const hop = (el, params, at) => !calm && el.run(kick, params, { lane: "hop", at });

  // A piece is taken out of heap `i`, which is seen at size `k`.
  const pluck = (i, k) => {
    hop(heaps[i], { speed: { scaleY: -0.9 * k, scaleX: 0.5 * k }, stiffness: 420, damping: 15 });
    hop(tags[i], { speed: { y: -420, rotate: 160 }, stiffness: 300, damping: 12 });
  };

  // A piece of its own: `pose` is its hand's, with `in` 0 where the hand is and 1 in the bag. `falls` is how it falls straight
  // down into the bag, when it is not thrown: how far, and how it is turned.
  const add = (name, i, pose, falls) => {
    const hand = engine.element(node(`hand-${name}`), { ...pose, show: 0, pop: 0 });
    const pick = { hand, place: 0, spot: 0, i, flight: falls ? 1000 * Math.sqrt((2 * falls.far) / GRAVITY) : FLIGHT };
    const { x } = pose;
    const turn = falls ? falls.turn : ((x * 7) % 50) - 25;
    pick.el = engine.derive(node(name), [hand, bag, fill], (p, b, { n }) => {
      const u = p.in;
      // Into the bag's mouth from above; older pieces sink as the bag fills up.
      const deep = clamp((n - pick.place) * 17, 0, 170);
      const mouth = { x: b.x + pick.spot * b.scaleX, y: b.y - (BAG.mouth + 16 - deep) * b.scaleY };
      const top = Math.min(p.y, mouth.y) - 170;
      const up = clamp(u / 0.55, 0, 1);
      const down = clamp((u - 0.55) / 0.45, 0, 1);
      // Thrown up in an arc, or straight down as it falls.
      const own = falls
        ? { x: mix(p.x, mouth.x, u), y: mix(p.y, mouth.y, u * u), turn: turn + 110 * u }
        : { x: mix(p.x, mouth.x, smooth(0, 0.72, u)), y: u < 0.55 ? mix(p.y, top, 1 - (1 - up) * (1 - up)) : mix(top, mouth.y, down * down), turn: turn + 300 * smooth(0, 1, u) };
      own.scale = p.size * mix(1, 0.86 * b.scaleX, u);
      // Shown: up out of the bag, then close to the eye. It passes behind the bag's front until it is clear of it.
      const s = p.show;
      const rise = Math.sin(Math.PI * clamp(s, 0, 1)) * 190 * b.scaleY;
      // Taken out: a jump out of the mouth, and gone at the top of it.
      const q = p.pop;
      const jump = (1 - ((q - 0.6) / 0.6) ** 2) * POP * b.scaleY;
      const side = pick.spot < 0 ? -1 : 1;
      return {
        x: mix(own.x, b.x, s) + side * 130 * b.scaleX * q,
        y: mix(own.y, b.y - (BAG.mouth + 10) * b.scaleY, s) - rise - jump,
        turn: mix(own.turn, 360, s) + side * 240 * q,
        scale: mix(own.scale, CLOSE_UP * Math.max(1, b.scaleX), s * Math.abs(s)) * (1 + 0.3 * smooth(0, 0.45, q)) * (1 - smooth(0.62, 1, q)),
        opacity: 1 - p.gone,
        z: u < 0.6 || s > 0.5 || q > 0.4 ? 3 : 1,
      };
    });
    picks.set(name, pick);
    return pick;
  };
  // It ends up on its heap, seen at (x, y) and size `k`, and is one of many there.
  const home = (hand, x, y, k) => {
    hand.run(easeTo, { to: { x, y, in: 0, size: 0.7 * k }, ms: calm ? 1 : FLIGHT });
    hand.run(easeTo, { to: { gone: 1 }, ms: 140 }, { at: engine.time().current + (calm ? 0 : FLIGHT - 60) });
  };

  return {
    bagEl: bag,
    calmPile: (on) => {
      calm = on;
    },
    // A piece comes off heap `i` at (x, y); `k` is the size the heap is seen at.
    take: (name, i, x, y, k = 1) => {
      const { hand } = add(name, i, { x, y, in: 0, size: 0.72 * k, gone: 0 });
      hand.run(springTo, { to: { size: 1.12 }, stiffness: 420, damping: 20 });
      pluck(i, k);
    },
    pluck,
    // The claw lets go of a piece at (x, y), `far` above the bag.
    letFall: (name, i, { x, y, size, far, turn }) => void add(name, i, { x, y, in: 0, size, gone: 0 }, { far, turn }),
    move: (name, x, y) => {
      picks.get(name).hand.run(springTo, { to: { x, y }, stiffness: 700, damping: 46 });
      touch.run(springTo, { to: { x, y, near: 1 }, stiffness: 500, damping: 40 });
    },
    // Let go: it flies to the bag, wherever it was dropped.
    bag: (name) => {
      const pick = picks.get(name);
      count += 1;
      pick.place = count;
      pick.spot = SPOTS[count % SPOTS.length];
      const now = engine.time().current;
      pick.hand.run(easeTo, { to: { in: 1, size: 0.95 }, ms: calm ? 1 : pick.flight, ease: ease.linear });
      if (!pusher) touch.run(springTo, { to: { near: 0 }, stiffness: 120, damping: 20 });
      const land = now + pick.flight * 0.93;
      fill.run(springTo, { to: { n: count }, stiffness: 160, damping: 22 }, { at: calm ? now : land });
      hop(bag, { speed: { scaleY: -1.5, scaleX: 0.9 }, stiffness: 420, damping: 14 }, land);
      word.forEach((el, j) => hop(el, { speed: { y: -340, rotate: (j % 2 ? 1 : -1) * 50 }, stiffness: 260, damping: 12 }, land + j * 28));
    },
    // Let go over the pile: it goes back to its heap.
    back: (name, x, y, k = 1) => {
      home(picks.get(name).hand, x, y, k);
      touch.run(springTo, { to: { near: 0 }, stiffness: 120, damping: 20 });
    },
    // It jumps out of the bag and comes close, or drops back in.
    show: (name, on) => {
      const pick = picks.get(name);
      if (!pick) return;
      if (calm) pick.hand.run(easeTo, { to: { show: on ? 1 : 0 }, ms: 1 });
      else pick.hand.run(springTo, { to: { show: on ? 1 : 0 }, stiffness: on ? 95 : 130, damping: on ? 14 : 23 });
      hop(bag, { speed: { scaleY: on ? 1.2 : -1.2, scaleX: on ? -0.7 : 0.7 }, stiffness: 420, damping: 14 }, engine.time().current + (on ? 0 : 330));
    },
    // One piece fewer in the bag: it jumps out and is gone.
    leave: (name) => {
      const gone = picks.get(name);
      count -= 1;
      for (const pick of picks.values()) if (pick !== gone && pick.place > gone.place) pick.place -= 1;
      gone.hand.run(easeTo, { to: { pop: 1 }, ms: calm ? 1 : 760, ease: ease.linear });
      fill.run(springTo, { to: { n: count }, stiffness: 160, damping: 22 });
      hop(bag, { speed: { scaleY: 1.2, scaleX: -0.7 }, stiffness: 420, damping: 14 });
    },
    // So many pieces are in it from the start, without a show; `nest` draws those that can be seen.
    filled: (n) => {
      count = n;
      fill.run(easeTo, { to: { n }, ms: 1 });
    },
    // A piece that lay too deep to be drawn, `deep` from the top, now that there is less on it.
    nest: (name, i, deep) => {
      const pick = add(name, i, { x: 0, y: 0, in: 1, size: 0.95, gone: 0 });
      pick.place = count - deep;
      pick.spot = SPOTS[pick.place % SPOTS.length];
    },
    // The page is done with a piece: given back, or buried deep in the bag.
    forget: (name) => {
      const pick = picks.get(name);
      if (!pick) return;
      picks.delete(name);
      pick.el.remove();
      pick.hand.remove();
    },
  };
}
