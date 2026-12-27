// The orders under way, as receipts on a big wheel: the one in the middle is in hand, the others stand close behind it on an arc, and
// each has its gorengan spread in the background. It turns freely with a finger, a mouse or the scroll wheel, and rests wherever it
// is let go. The browser itself scrolls sideways; here the receipts are only put where they belong for how far it is scrolled.
// Styles: pesanan.css.
import { handful } from "../shared/food.js";
import { make, picture } from "../shared/dom.js";

const CLOSE = 0.73; // from one receipt to the next, in receipts' widths: they overlap
const TILT = 0.2; // rad between two receipts
const SMALLER = 0.1; // than the one in the middle, by this share
const FAR = 1.6; // the gorengan are spread wider than the receipts
const DRAG = 6; // px that a mouse moves before it is a drag
const GLIDE = 220; // ms: how slowly it runs out when it moves by itself
const LINE = 30; // px in one line, for a mouse that scrolls by lines
const SEEN = 0.8; // of it must be on the screen for the scroll wheel to turn it
const HELD = 60; // ms without a move, after which a mouse lets go of something that stands still

// Where the pieces of one order lie, in % of the receipt: the middle of each, its turn and its width.
const SPREAD = [[-8, 80, -16, 58], [108, 74, 14, 56], [97, 3, 28, 44], [4, 4, -24, 42]];

function drawPieces(parent, items) {
  const box = make("div", "pieces", parent);
  const food = handful(items);
  SPREAD.slice(0, food.length).forEach(([x, y, turn, wide], k) => {
    const img = picture(food[k], "", box);
    Object.assign(img.style, { left: `${x}%`, top: `${y}%`, width: `${wide}%`, rotate: `${turn}deg` });
  });
  return box;
}

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// Scrolls `roll` to where it is sent, running out softly. It can be sent on while it moves, and stops at a touch.
function makeGlide(roll) {
  let target = 0;
  let now = 0;
  let last = 0;
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };
  function move(time) {
    now += (target - now) * (1 - Math.exp(-(time - last) / GLIDE));
    last = time;
    const there = Math.abs(target - now) < 0.5;
    roll.scrollLeft = there ? target : now;
    frame = there ? 0 : requestAnimationFrame(move);
  }
  function to(left) {
    target = clamp(left, 0, roll.scrollWidth - roll.clientWidth);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) roll.scrollLeft = target;
    else if (!frame) {
      now = roll.scrollLeft;
      last = performance.now();
      frame = requestAnimationFrame(move);
    }
  }
  return { to, stop, by: (px) => to((frame ? target : roll.scrollLeft) + px) };
}

// `cards` are `{ items, paper }`, from left to right, `paper` a link; `start` is the one in the middle at first.
// Returns `at()`, the one in the middle now, and `parts()`, all that is seen, from the middle outwards.
export function makeWheel(parent, cards, start) {
  const wheel = make("section", "wheel", parent);
  const roll = make("div", "roll", wheel);
  const track = make("div", "track", roll);
  const stage = make("div", "stage", track);
  const pieces = cards.map(({ items }) => drawPieces(stage, items));
  const papers = cards.map(({ paper }) => {
    const card = make("div", "card", stage);
    card.append(paper);
    return card;
  });
  const glide = makeGlide(roll);

  let step = 1; // px from one receipt to the next
  let middle = start;
  const last = cards.length - 1;

  function draw() {
    const p = roll.scrollLeft / step;
    const radius = step / Math.sin(TILT);
    const onArc = (angle) => `translate(${radius * Math.sin(angle)}px, ${radius * (1 - Math.cos(angle))}px) rotate(${angle}rad)`;
    cards.forEach((_, i) => {
      const d = i - p;
      const away = Math.abs(d);
      const near = clamp(d, -1, 1); // further ones wait behind their neighbor
      const hidden = away >= 1.98;
      papers[i].style.transform = `${onArc(near * TILT)} scale(${1 - SMALLER * Math.abs(near)})`;
      papers[i].style.zIndex = 100 - Math.round(away * 10);
      pieces[i].style.transform = `translateY(${Math.max(0, away - 1) * 120}vh) ${onArc(near * FAR * TILT)}`;
      papers[i].style.visibility = pieces[i].style.visibility = hidden ? "hidden" : "";
    });
    middle = clamp(Math.round(p), 0, last);
  }
  const goTo = (i) => glide.to(clamp(i, 0, last) * step);

  new ResizeObserver(() => {
    const keep = middle;
    step = papers[0].offsetWidth * CLOSE;
    track.style.width = `calc(100% + ${last * step}px)`;
    glide.stop();
    roll.scrollLeft = keep * step;
    draw();
  }).observe(roll);
  roll.addEventListener("scroll", draw, { passive: true });

  // A receipt at the side comes to the middle first; the one in the middle opens.
  let dragged = false;
  roll.addEventListener(
    "click",
    (e) => {
      const i = papers.findIndex((card) => card.contains(e.target));
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (!dragged && (i < 0 || i === middle))) return;
      e.preventDefault();
      e.stopPropagation();
      if (!dragged) goTo(i);
    },
    true,
  );

  // Fingers scroll it by themselves; a mouse takes hold of it.
  let hold = null; // { x, left, last, at, speed }: where the drag began, and its latest move
  roll.addEventListener("dragstart", (e) => e.preventDefault());
  roll.addEventListener("pointerdown", (e) => {
    glide.stop();
    dragged = false;
    if (e.pointerType === "mouse" && !e.button) hold = { x: e.clientX, left: roll.scrollLeft, last: e.clientX, at: e.timeStamp, speed: 0 };
  });
  roll.addEventListener("pointermove", (e) => {
    if (!hold) return;
    if (!dragged) {
      if (Math.abs(e.clientX - hold.x) < DRAG) return;
      dragged = true;
      roll.setPointerCapture(e.pointerId);
      roll.classList.add("is-held");
    }
    const speed = (hold.last - e.clientX) / Math.max(1, e.timeStamp - hold.at);
    Object.assign(hold, { last: e.clientX, at: e.timeStamp, speed });
    roll.scrollLeft = hold.left + hold.x - e.clientX;
  });
  const letGo = (e) => {
    if (hold && dragged && e.timeStamp - hold.at < HELD) glide.by(hold.speed * GLIDE);
    roll.classList.remove("is-held");
    hold = null;
  };
  roll.addEventListener("pointerup", letGo);
  roll.addEventListener("pointercancel", letGo);

  // The scroll wheel turns it too, while the page stands at its top and most of it is seen. At its ends, the page scrolls on.
  roll.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey) return;
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return glide.stop();
      const page = roll.closest(".page").getBoundingClientRect();
      const { top, height } = roll.getBoundingClientRect();
      const more = e.deltaY > 0 ? roll.scrollLeft < last * step - 1 : roll.scrollLeft > 1;
      if (!more || page.top < -1 || top + height * SEEN > innerHeight) return;
      e.preventDefault();
      glide.by(e.deltaMode ? e.deltaY * LINE : e.deltaY);
    },
    { passive: false },
  );

  roll.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    cards[clamp(middle + by, 0, last)].paper.focus({ preventScroll: true });
  });
  roll.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && goTo(papers.findIndex((card) => card.contains(e.target))));

  const outwards = cards.map((_, i) => i).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
  return { at: () => middle, parts: () => outwards.flatMap((i) => [papers[i], pieces[i]]) };
}
