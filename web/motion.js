// The menu roll. One number, the driver's `p` (0 = pisang, 1 = bakwan, ...), rolls the food; the
// words and the colour fields are worked out from where the food is in that same frame. So a knock,
// a grab or a change of direction mid-roll moves the letters too, and nothing can fall out of step.
import { bungkus } from "./bungkus.js";
import { clamp, easeTo, kick, mix, oscillate, springTo } from "gerak/moves";
import { CABE, GEROBAK, INTRO, ITEMS, MAMPIR, PILE, STAGE, STEP, TITLE, TOTAL, WORD } from "./content.js";
import { COME, cabe, redEdge } from "./cabe.js";
import { capit } from "./capit.js";
import { createHand } from "./hand.js";
import { cameraAt, gerobak } from "./gerobak.js";
import { behind, layout, sizeOf } from "./layout.js";
import { WIPED, mampir } from "./mampir.js";
import { pile } from "./pile.js";
import { reviews } from "./reviews.js";
import { stickers } from "./stickers.js";
import { WMAX, WMIN, advance, fit, lengthOf, spreadLine } from "./type.js";
import { CAPIT } from "./version.js";
import { BLUE, COVERED, OIL, pieceAt, riseOf, smooth, strainerAt, tumble, wokAt } from "./opening.js";

const DEG = 180 / Math.PI;
const DRIFT = { x: 26, y: 20 }; // how far the pointer draws a piece from its place at most
const DEPTH = [1, 1.45, 0.7]; // and how much of that each does, in turn
const OFF = 460; // how far past the screen's edge a waiting piece rests

// The word squeezed or stretched to `target`. The letters nearest the push give way first.
function squeeze(word, rest, target, pushedFrom, size) {
  const n = word.length;
  const widthsAt = (s) =>
    word.map((_, i) => {
      const near = pushedFrom === "right" ? i / (n - 1) : 1 - i / (n - 1);
      return s >= 0 ? mix(rest, WMIN, clamp(s * 1.8 - (1 - near) * 0.8, 0, 1)) : mix(rest, WMAX, clamp(-s, 0, 1));
    });
  let lo = -1;
  let hi = 1;
  for (let k = 0; k < 22; k++) {
    const mid = (lo + hi) / 2;
    if (lengthOf(word, widthsAt(mid), size) > target) lo = mid;
    else hi = mid;
  }
  return widthsAt((lo + hi) / 2);
}

// Where the pieces rest across the stage, and how big they are, for the window's shape.
const restX = (item, e) => (e < 0 ? 720 + (item.x - 720) * 0.35 : item.x);

// Where a piece is when the driver is `o` stops past it (-1 waiting at the right, 0 resting, 1 gone).
function foodAt(item, stops, { h, s, e }) {
  const { grow } = layout(h, e);
  const rest = restX(item, e);
  const o = clamp(stops, -1, 1);
  const x = o < 0 ? mix(rest, STAGE.w + OFF + s, -o) : mix(rest, -OFF - s, o);
  return { x, y: 0, turn: item.turn + ((x - rest) / (item.r * grow)) * DEG, scale: grow };
}

// A word's letters: { x, wdth, rotate } each. `foodX` and `nextX` are where its own piece and the
// one after it are now.
function wordAt(item, o, foodX, nextX, nextItem, e, grow) {
  const size = item.sizeAt(e);
  const start = STAGE.left - e;
  const end = STAGE.right + e;
  const full = end - start;
  let left = start;
  let target = full;
  let from = "right";
  let lean = 0;
  if (o < 0) {
    // Coming in: the word trails its piece, packed tight, and opens up once the piece has room.
    const u = 1 + o;
    const h = smooth(0.35, 1, u);
    left = mix(foodX + item.r * grow * 0.45, start, h);
    target = end - left;
    from = "left";
    lean = 9 * (1 - h);
  } else if (o > 0 && nextX !== undefined) {
    // Going out: the next piece shoves the word against the left edge, then off it.
    const edge = nextX - nextItem.r * grow * 0.7;
    target = Math.min(full, edge - left);
    lean = -11 * smooth(0, 500, full - target);
  } else if (o > 0) {
    target = full + o * 160;
  }
  const word = item.letters;
  const least = lengthOf(word, word.map(() => WMIN), size);
  if (target < least) {
    if (from === "right") left -= least - target;
    target = least;
  }
  const widths = squeeze(word, item.restAt(e), target, from, size);
  const poses = [];
  let x = left;
  widths.forEach((wdth, i) => {
    const w = advance(word[i], wdth, size);
    const near = from === "right" ? (i + 1) / word.length : 1 - i / word.length;
    poses.push({ x, w, wdth, rotate: lean * near });
    x += w;
  });
  return poses;
}

const BUBBLES = 54;
const bubble = (t, start, { x, y, ms, phase, size }) => {
  const u = (t / ms + phase) % 1;
  return { x, y: y - 7 * u, scale: size * Math.min(1, u * 1.6), opacity: Math.min(1, u * 5, (1 - u) * 9) };
};

export default ({ engine, node }) => motion({ engine, node }); // as gerak's checks run it

export function motion({ engine, node, touch = false }) {
  const items = ITEMS.map((it) => {
    const letters = [...it.word];
    // The word is laid out once for all its letters, and again only when something it depends on moved.
    let seen = [];
    let poses;
    const word = (o, food, next, nextItem, e, grow) => {
      const now = [o, food.x - food.away, next && next.x - next.away, e, grow];
      if (!poses || now.some((n, k) => n !== seen[k])) poses = wordAt(item, o, now[1], now[2], nextItem, e, grow);
      seen = now;
      return poses;
    };
    const sizeAt = (e) => sizeOf(it.word, e, WORD.size);
    const rests = new Map();
    const restAt = (e) => {
      if (!rests.has(e)) rests.set(e, fit(letters, STAGE.right - STAGE.left + 2 * e, sizeAt(e)));
      return rests.get(e);
    };
    const item = { ...it, letters, sizeAt, restAt, layout: word };
    return item;
  });
  const last = items.length - 1;

  const raw = engine.value(0); // the page's scroll, in hundredths of a screen
  // A wheel scrolls in steps, so the picture eases after it. A finger already moves smoothly, and a picture
  // that trails it by as much feels heavy.
  const scroll = engine.smooth(raw, touch ? { stiffness: 420, damping: 41 } : { stiffness: 120, damping: 22 });

  // The opening follows the scroll itself. The strainer and the wok are elements of their own, so a
  // knock on the strainer carries the pieces lying in it.
  const intro = engine.element(node("intro"), { v: 0 });
  intro.run((t) => ({ v: Math.min(t, INTRO) }), {}, { time: scroll });
  const page = engine.element(node("page"), { v: 0 }); // the whole scroll, for the sections after the menu
  page.run((t) => ({ v: t }), {}, { time: scroll });
  const view = engine.element(node("view"), { h: 900, s: 0, e: 0, b: 0 }); // the stage's height, and its room and spread at each side
  const bar = engine.element(node("bar"), { open: 0 }); // how much a phone's browser has opened up below
  // The opening's scene for the window's shape; see opening.js.
  const sceneFor = (h, e, b) => {
    const L = layout(h, e);
    return { ...L.wok, fall: h + b - L.food };
  };
  const strainer = engine.derive(node("strainer"), [intro, view], ({ v }, { h, e, b }) => strainerAt(v, sceneFor(h, e, b)));
  engine.derive(node("strainer-front"), [strainer], (s) => ({ ...s }));
  const wok = engine.derive(node("wok"), [intro, view], ({ v }, { h, e, b }) => wokAt(v, sceneFor(h, e, b)));
  engine.derive(node("wok-front"), [wok], (w) => ({ ...w }));
  engine.derive(node("buka"), [intro], ({ v }) => ({ opacity: v < COVERED ? 1 : 0 }));
  engine.derive(node("buka-copy"), [intro], ({ v }) => ({ opacity: 1 - smooth(14, 52, v), y: -30 * smooth(14, 52, v) }));

  // The driver. Its main lane springs from stop to stop; a small lean follows the scroll itself, so
  // the food starts to give before the roll lets go.
  const driver = engine.element(node("driver"), { p: 0 });
  const stops = items.slice(1).map((_, i) => INTRO + (i + 0.5) * STEP);
  driver.run(
    (t) => ({ p: 0.075 * stops.reduce((sum, s) => sum + Math.max(0, 1 - Math.abs(t - s) * (2.2 / STEP)), 0) }),
    {},
    { lane: "lean", time: scroll },
  );

  // The red of the chilli section shoves the last word out, as a next piece would.
  const red = engine.derive(node("red"), [engine.derive(node("during-red"), [page], ({ v }) => ({ v: clamp(v, CABE, CABE + 90) })), view], ({ v }, { h, s, b }) => ({ x: redEdge(v, h + b, s), away: 0, on: smooth(CABE, CABE + 84, v) }));

  // The menu as the page shows it. While the opening is on screen it stays at (or hurries back to)
  // its first stop, so a very fast scroll never shows both at once.
  const menu = engine.derive(node("menu"), [driver, intro, red], ({ p }, { v }, { on }) => ({
    p: p * smooth(INTRO - 70, INTRO, v) + on,
  }));
  // A piece is its own path blended with its hand, so letting go mid-roll takes it back to the roll.
  const hands = items.map((it) => createHand(engine, node(`hand-${it.id}`), it.x, 0));
  const foods = items.map((it, i) =>
    engine.derive(node(`food-${it.id}`), [menu, hands[i].el, intro, strainer, view], ({ p }, hand, { v }, s, room) => {
      const place = foodAt(it, p - i, room);
      const wait = foodAt(it, -i, room);
      const own = pieceAt(it.id, v, s, wait, sceneFor(room.h, room.e, room.b));
      for (const k of ["x", "y", "turn"]) own[k] += place[k] - wait[k];
      const x = mix(own.x, hand.x, hand.grip);
      // What the words and colours that follow the piece leave out: where the opening holds it, and,
      // until its turn in the menu comes, the hand.
      const away = x - place.x - (x - own.x) * (i ? smooth(0, 0.25, 1 + p - i) : 1);
      return { ...own, away, x, y: mix(own.y, hand.y, hand.grip), turn: own.turn + ((x - own.x) / it.r) * 40 };
    }),
  );

  // GORENGAN gives way to whatever comes near it, then falls.
  const title = [...TITLE.word];
  const titleLine = spreadLine(TITLE.word, STAGE.left, STAGE.right, (e) => sizeOf(TITLE.word, e, TITLE.size));
  const titles = title.map((c, j) => {
    const fall = tumble(j);
    return engine.derive(node(`title-${j}`), [intro, view, ...foods], ({ v }, { h, e }, ...pieces) => {
      const L = titleLine(e)[j];
      const { title: T, food: line } = layout(h, e);
      const f = fall(v);
      const loose = 1 - smooth(252, 290, v); // by then the letters are on their way under the blue
      let px = 0;
      let py = 0;
      let crowd = 0;
      for (const [k, food] of pieces.entries()) {
        const r = items[k].r * food.scale;
        const dx = L.x + L.w / 2 + f.x - food.x;
        const dy = T.mid + f.y - (line + food.y);
        const near = smooth(0, 1, 1 - Math.hypot(dx, dy) / (r + 150)) * loose;
        px += (dx / (Math.abs(dx) + 60)) * near;
        py += (dy / (Math.abs(dy) + 60)) * near;
        crowd += near;
      }
      return {
        x: L.x + f.x + 170 * px,
        y: f.y + 190 * py,
        rotate: f.rotate + 42 * px,
        wdth: mix(L.wdth, WMIN, smooth(0, 1.4, crowd) * 0.6),
      };
    });
  });
  // The first menu colour comes up from below as a round edge.
  engine.derive(node(`field-${items[0].id}`), [intro], ({ v }) => ({ rise: smooth(BLUE[0], BLUE[1], v) }));

  // Each page has the shop's name in its own ink; it shows once that page's colour has reached it.
  items.forEach((it, i) =>
    engine.derive(node(`mark-${it.id}`), [menu, intro], ({ p }, { v }) => ({
      opacity: i ? smooth(0.84, 0.94, 1 + p - i) : smooth(BLUE[1] - 14, BLUE[1], v),
    })),
  );

  // The next colour comes in behind a round edge just ahead of its piece, then runs on to fill the page.
  items.forEach((it, i) => {
    if (i === 0) return;
    engine.derive(node(`field-${it.id}`), [menu, foods[i], view], ({ p }, food, { h, s, e, b }) => {
      const u = 1 + p - i;
      return { x: mix(food.x - food.away - it.r * layout(h, e).grow - 80, behind(h + b, s), smooth(0.5, 0.98, u)) };
    });
  });

  const words = items.map((it, i) => {
    const inputs = [menu, intro, view, foods[i], foods[i + 1] ?? red];
    return it.letters.map((_, j) => {
      const rise = i ? () => 0 : riseOf(j);
      return engine.derive(node(`letter-${it.id}-${j}`), inputs, ({ p }, { v }, room, food, next) => {
        const { h, e, b } = room;
        const { grow, food: line, words: W } = layout(h, e);
        const r = it.r * grow;
        const L = it.layout(p - i, food, next, items[i + 1] ?? { r: 0 }, e, grow)[j];
        const below = rise(v, h + b + 150 - W[i].mid);
        // Pushed aside by a piece somebody is dragging or has knocked off its path.
        const base = foodAt(it, p - i, room);
        const loose = clamp(Math.hypot(food.x - base.x, food.y - base.y) / 90, 0, 1);
        const dx = L.x + L.w / 2 - food.x;
        const dy = W[i].mid + below - (line + food.y);
        const near = 1 - Math.hypot(dx / (r + 90), dy / (r + 120));
        const push = near > 0 ? near * loose : 0;
        const side = dx / (Math.abs(dx) + 70);
        return {
          x: L.x + side * push * 230,
          y: below + (dy / (Math.abs(dy) + 70)) * push * 150,
          rotate: L.rotate + side * push * 34,
          wdth: mix(L.wdth, WMIN, push * 0.8),
        };
      });
    });
  });

  for (const [i, it] of items.entries())
    engine.derive(node(`copy-${it.id}`), [menu, intro], ({ p }, { v }) => {
      const o = p - i;
      const landed = i ? 1 : smooth(INTRO - 30, INTRO, v);
      return { opacity: landed * (1 - smooth(0.06, 0.4, Math.abs(o))), y: 40 * clamp(-o, -1, 1) };
    });

  // A page the next colour covers completely is switched off under it.
  for (const [i, it] of items.entries())
    engine.derive(node(`item-${it.id}`), [menu], ({ p }) => ({ opacity: p - i < (i < last ? 0.985 : 0.999) && p - i > -1 ? 1 : 0 }));

  // Each section only follows the scroll while it is on: outside its stretch its poses stay as they are, and
  // nothing in it is worked out again.
  const during = (name, from, to) => engine.derive(node(`during-${name}`), [page], ({ v }) => ({ v: clamp(v, from, to) }));
  const show = (name, from, to) => engine.derive(node(name), [page], ({ v }) => ({ opacity: v > from && v < to ? 1 : 0 }));
  show("kitchen", -1, CABE + 100);
  show("mampir", MAMPIR, Infinity);
  const onRoad = during("road", GEROBAK - 2, TOTAL);
  const cam = engine.derive(node("camera"), [onRoad, view, bar], ({ v }, room, { open }) => cameraAt(v, room, open));
  const { bakwan, chillies, ...chilli } = cabe({ engine, node, page: during("cabe", COME[0], PILE + 130), view, cam, scroll: page });
  // Each drifts its own way, on a layer inside its own, so nothing that follows the food has to be worked out again.
  const look = engine.element(node("look"), { x: 0, y: 0 });
  items.forEach((it, i) => engine.derive(node(`drift-food-${it.id}`), [look], ({ x, y }) => ({ x: x * DRIFT.x * DEPTH[i % 3], y: y * DRIFT.y * DEPTH[i % 3] })));
  engine.derive(node("drift-bite"), [look, bakwan], ({ x, y }, b) => {
    const far = smooth(0.4, 0.95, b.scale) / b.scale; // on its heap it lies still
    return { x: x * DRIFT.x * far, y: y * DRIFT.y * far };
  });
  chillies.forEach((el, k) =>
    engine.derive(node(`drift-chili-${k}`), [look, el], ({ x, y }, { rotate }) => {
      const [a, far] = [-rotate / DEG, DEPTH[(k + 1) % 3]]; // its layer is turned
      const [dx, dy] = [x * DRIFT.x * far, y * DRIFT.y * far];
      return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
    }),
  );
  const panel = engine.element(node("panel-hand"), { play: 0, pull: 0 });
  const { wheel, cart, shelf } = gerobak({ engine, node, page: onRoad, view, bar, cam });
  const atPile = during("pile", PILE, TOTAL);
  const { pusher, calmClaw, clawRoom, ...claws } = CAPIT ? capit({ engine, node, page: atPile, view, bar, cam, cart, shelf }) : {};
  const heaps = pile({ engine, node, page: atPile, view, bar, cam, hand: panel, pusher });
  const praise = reviews({ engine, node, page: during("reviews", PILE, WIPED), view, raw, cam, wheel });
  const { bagEl, ...picking } = heaps;
  const { calmClose, openPanel, ...bag } = bungkus({ engine, node, view, bag: bagEl, hand: panel });
  const ending = during("mampir", MAMPIR - 2, TOTAL);
  const { all: pushers, calmStickers, stickerRoom, stickerBar, ...sticking } = stickers({ engine, node, page: ending, view, bar, raw });
  const { calmEnd, coverEnd, ...end } = mampir({ engine, node, page: ending, view, bar, raw, cam, wheel, pushers });

  let calm = false;
  function go(to, direction) {
    if (calm) {
      driver.run(easeTo, { to: { p: to }, ms: 1 });
      return;
    }
    driver.run(springTo, { to: { p: to }, stiffness: 26, damping: 8.1 });
    // As the word finishes opening it hits its place, letter by letter.
    const now = engine.time().current;
    const n = words[to].length;
    words[to].forEach((el, j) => {
      const order = direction === "forward" ? j : n - 1 - j;
      el.run(
        kick,
        { speed: { y: -520, rotate: (j % 2 ? 1 : -1) * 60 }, stiffness: 240, damping: 11 },
        { lane: "land", at: now + 540 + order * 34 },
      );
    });
  }
  stops.forEach((s, i) => engine.cross(raw, s, (dir) => go(dir === "forward" ? i + 1 : i, dir)));

  // The oil: bubbles come up around each piece, and the pieces rock a little, until the wok is gone.
  const spots = Object.values(OIL);
  const bubbles = Array.from({ length: BUBBLES }, (_, k) => {
    const [x, y] = spots[k % spots.length];
    const a = k * 2.4;
    const far = 90 + ((k * 37) % 70);
    return {
      el: engine.element(node(`bubble-${k}`), { x: 0, y: 0, scale: 0, opacity: 0 }),
      x: x + Math.cos(a) * far * 1.25,
      y: y + Math.sin(a) * far * 0.62 + 8,
      ms: 700 + ((k * 211) % 900),
      phase: ((k * 97) % 100) / 100,
      size: 0.35 + ((k * 53) % 65) / 100,
    };
  });
  let boiling = false;
  const boil = (on) => {
    if (on === boiling) return;
    boiling = on;
    // Every key is named on the way out, or the old run keeps moving the ones left out, unseen.
    for (const b of bubbles) b.el.run(on ? bubble : easeTo, on ? b : { to: { x: b.x, y: b.y, scale: 0, opacity: 0 }, ms: 200 });
    foods.forEach((el, i) => {
      if (on) el.run(oscillate, { by: { y: 5, turn: 2.2 }, ms: 1900 + i * 230, phase: i * 0.17 }, { lane: "bob" });
      else el.release("bob", { ms: 500 });
    });
  };
  let lit = false;
  engine.cross(raw, 120, (dir) => boil(lit && dir !== "forward"));

  return {
    scroll: (v) => raw.set(v),
    // Lights the stove: from now on the oil bubbles whenever the wok is on screen.
    light: () => {
      lit = !calm;
      boil(lit && raw.current < 120);
    },
    // GORENGAN drops into place, letter by letter, as the page opens.
    enter: () => {
      if (calm || raw.current > 30) return;
      const now = engine.time().current;
      titles.forEach((el, j) =>
        el.run(kick, { speed: { y: -900, rotate: (j % 2 ? 1 : -1) * 110 }, stiffness: 230, damping: 12 }, { lane: "land", at: now + 60 + j * 45 }),
      );
    },
    // A tap on the strainer shakes it, with everything in it.
    shake: () => strainer.run(kick, { speed: { y: -420, rotate: 90 }, stiffness: 190, damping: 9 }, { lane: "shake" }),
    calm: (on) => {
      calm = Boolean(on);
      heaps.calmPile(calm);
      calmClaw?.(calm);
      praise.calmReviews(calm);
      calmClose(calm);
      calmStickers(calm);
      calmEnd(calm);
    },
    // The stage's height and the room at each side of its middle 1440, in units.
    // `b` is how much of the screen can still open up below, when a phone's browser hides its bar.
    room: (h, s, b = 0) => {
      const to = { h, s, e: Math.min(s, STAGE.spread), b };
      view.run(easeTo, { to, ms: 1 });
      stickerRoom(to);
      clawRoom?.(to);
    },
    // `open` is how much of `b` is on screen now.
    bar: (open) => {
      bar.run(easeTo, { to: { open }, ms: calm ? 1 : 220 });
      stickerBar(open);
    },
    ...chilli,
    ...picking,
    ...claws,
    ...bag,
    openPanel: (on, ms) => {
      openPanel(on, ms);
      coverEnd(on);
    },
    ...end,
    ...sticking,
    // The pointer holds piece i at (x, y): stage units, y from the piece's own rest line.
    hold: (i, x, y) => hands[i].hold(x, y),
    drop: (i) => hands[i].drop(),
    // Everything that is alive drifts softly after the pointer: `x` and `y` are where that is, -1 to 1 from the middle.
    lookAt: (x, y, quick) => !calm && look.run(springTo, { to: { x, y }, stiffness: quick ? 170 : 60, damping: 14 }), // `quick` keeps up with a shake
    // A tap: the piece hops and spins, `side` -1 to 1 from where it was hit.
    poke: (i, side) =>
      foods[i].run(
        kick,
        { speed: { y: -1500, turn: -side * 620 - 90, scale: 2.2 }, stiffness: 130, damping: 9 },
        { lane: "poke" },
      ),
  };
}
