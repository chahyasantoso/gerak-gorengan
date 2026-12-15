// Wires the page to the motion module: builds the DOM from content.js, maps node names
// to elements, scales the camera box and draws the scrubbed film.
import { createEngine } from "gerak";
import { createDomWriter, createFrameClock, ready, scrollValue, splitText } from "gerak/dom";
import motion from "./motion.js";
import { FRAMES, HEAPS, HEAP_COPY, MENU, PIECES, PULL, STEPS, T, TOTAL, menuStop, rupiah } from "./content.js";

const $ = (id) => document.getElementById(id);
const cam = $("cam");
const query = new URLSearchParams(location.search);
// ?s4=clip: the pull-back as a scrubbed clip over the heaps in the old glass case (for comparison).
const CLIP = query.get("s4") === "clip";
$("stage").classList.toggle("is-clip", CLIP);

// The pinned track is as long as the timeline, plus one screen.
$("track").style.height = `${TOTAL + 100}vh`;

// --- Copy: section 1 steps in one column, the menu blocks in another; headlines split into letters.
function buildBlocks(column, list, isMenu) {
  const letters = list.map((st) => {
    const box = document.createElement("div");
    box.className = isMenu ? "step is-menu" : "step";
    box.innerHTML = `<p class="kicker"></p><h2 class="title"></h2><p class="body"></p>`;
    const kicker = box.querySelector(".kicker");
    kicker.textContent = st.kicker;
    if (st.count) {
      const count = document.createElement("span");
      count.className = "count";
      count.textContent = st.count;
      kicker.append(" ", count);
    }
    box.querySelector(".title").textContent = st.title;
    box.querySelector(".body").textContent = st.body;
    box.setAttribute("aria-hidden", "true");
    column.append(box);
    return splitText(box.querySelector(".title"));
  });
  return { letters, boxes: [...column.children] };
}
const s1 = buildBlocks($("copy1"), STEPS, false);
const s2 = buildBlocks($("copy2"), MENU, true);
const s3 = buildBlocks($("copy3"), [HEAP_COPY], true);
const allBoxes = [...s1.boxes, ...s2.boxes, ...s3.boxes];
allBoxes[0].removeAttribute("aria-hidden");

// --- Pieces: one image each, sized to its cut-out. The copy names them, so they are decorative.
const piecesEl = $("pieces");
const pieceEls = PIECES.map((p) => {
  const el = document.createElement("div");
  el.className = "piece";
  el.dataset.piece = p.id;
  el.style.setProperty("--w", `${p.box[0]}px`);
  el.style.setProperty("--h", `${p.box[1]}px`);
  // Rolling radius in camera px: the spin is roll / radius.
  el.style.setProperty("--r", String((Math.max(...p.box) * p.hero) / 2));
  const img = document.createElement("img");
  img.alt = "";
  img.draggable = false;
  img.src = p.img;
  el.append(img);
  piecesEl.append(el);
  return el;
});

// --- The heaps: per heap, its clip's stills (one shown at a time, by --step), the cut-out pieces that
// drop onto it, a button shaped like the heap's outline, and its price card under the peak at the
// bottom of the screen (a second pointer target for the same button).
const heapsEl = $("heaps");
const pct = (n) => `${(n * 100).toFixed(2)}%`;
const heapEls = HEAPS.map((hp, j) => {
  const p = PIECES[j];
  const box = document.createElement("div");
  box.className = "heap";
  Object.assign(box.style, { left: `${hp.left}px`, top: `${hp.top}px`, width: `${hp.w}px`, height: `${hp.h}px` });
  box.style.setProperty("--z", String(hp.z));
  box.style.setProperty("--px", pct((hp.peak.x - hp.left) / hp.w));
  box.style.setProperty("--outline", `polygon(${hp.outline.map(([x, y]) => `${pct(x)} ${pct(y)}`).join(", ")})`);

  hp.grow.states.forEach((src, k) => {
    const img = document.createElement("img");
    img.className = "heap-img";
    img.alt = "";
    img.draggable = false;
    img.src = src;
    img.style.setProperty("--k", String(k));
    box.append(img);
  });

  const drops = hp.grow.drops.map((q) => {
    const el = document.createElement("div");
    el.className = "hp";
    Object.assign(el.style, { left: `${q.x - hp.left}px`, top: `${q.y - hp.top}px`, width: `${q.w}px` });
    el.style.setProperty("--flip", q.flip ? "-1" : "1");
    el.style.setProperty("--dim", String(q.dim));
    const img = document.createElement("img");
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    img.src = q.img;
    el.append(img);
    box.append(el);
    return el;
  });

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "heap-hit";
  btn.setAttribute("aria-label", `Tambah ${p.name}, ${rupiah(p.price)}`);
  box.append(btn);

  const card = document.createElement("span");
  card.className = "card";
  card.setAttribute("aria-hidden", "true");
  card.innerHTML = `<span class="card-name"></span><span class="card-price"></span><span class="card-add">+ Tambah</span>`;
  card.querySelector(".card-name").textContent = p.name;
  card.querySelector(".card-price").textContent = rupiah(p.price);
  box.append(card);

  heapsEl.append(box);
  return { box, drops, btn, card, fly: hp.grow.drops[0].img };
});

// The pull-back's layers scale about its focus; the market plate, the cart image and the still of
// the full heaps take their places at the start (the heaps' page is the camera's box).
for (const id of ["market", "cart", "heaps"]) $(id).style.transformOrigin = `${PULL.focus[0]}px ${PULL.focus[1]}px`;
const place = (img, left, top, w, h) =>
  Object.assign(img.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
place($("market").firstElementChild, PULL.market.left, PULL.market.top, PULL.market.w, PULL.market.h);
const { cart: C, pile: P } = PULL;
place($("cart").firstElementChild, C.left - C.pad * C.s, C.top, C.w * C.s, C.h * C.s);
const pile = document.createElement("img");
pile.className = "pile";
pile.alt = "";
pile.draggable = false;
pile.src = P.src;
place(pile, P.left, P.top, P.w, P.h);
heapsEl.append(pile);

// Pieces that fly from a pile to the pill: a small pool, reused in turn.
const flyEls = Array.from({ length: 6 }, () => {
  const el = document.createElement("div");
  el.className = "fly";
  const img = document.createElement("img");
  img.alt = "";
  el.append(img);
  $("flies").append(el);
  return el;
});

// --- The films: scrubbed frames on a canvas, drawn by the `frame` pose key. V2 then V4 share one
// canvas as one index; with ?s4=clip the cart's pull-back has its own, over the heaps.
const frameFile = (dir, i) => `frames/${dir}/${String(i + 1).padStart(3, "0")}.webp`;
function makeFilm(canvas, count, src) {
  const ctx = canvas.getContext("2d");
  const frames = new Array(count);
  let wanted = 0;
  const draw = (n) => {
    // Nearest frame already loaded, so a fast scrub never shows a blank.
    for (let d = 0; d < count; d++) {
      for (const m of [n - d, n + d]) {
        const img = frames[m];
        if (img && img.complete && img.naturalWidth) {
          ctx.drawImage(img, 0, 0, 1280, 720);
          return;
        }
      }
    }
  };
  return {
    show(n) {
      wanted = Math.round(n);
      draw(wanted);
    },
    load() {
      // Coarse pass first (every 8th), then fill in.
      const seen = new Set();
      for (const step of [8, 4, 2, 1]) {
        for (let n = 0; n < count; n += step) {
          if (seen.has(n)) continue;
          seen.add(n);
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            if (Math.abs(n - wanted) < 3) draw(wanted);
          };
          img.src = src(n);
          frames[n] = img;
        }
      }
    },
  };
}
const film = $("film");
const clipFilm = $("clip");
const films = new Map([
  [
    film,
    makeFilm(film, FRAMES.v2 + FRAMES.v4, (n) =>
      n < FRAMES.v2 ? frameFile("v2", n) : frameFile("v4", n - FRAMES.v2),
    ),
  ],
]);
if (CLIP) films.set(clipFilm, makeFilm(clipFilm, FRAMES.clip, (n) => frameFile("cart", n)));

// --- Engine and node map.
const writer = createDomWriter({
  custom: {
    frame: (node, value) => {
      if (value === undefined) return;
      films.get(node)?.show(value);
    },
  },
});
const clock = createFrameClock();
const engine = createEngine({ clock, writer });

const node = (name, props = {}) => {
  switch (name) {
    case "plate":
      return $("plate");
    case "still":
    case "coveredStill":
      return $(props.id);
    case "film":
      return film;
    case "clip":
      return clipFilm;
    case "s3":
    case "market":
    case "cart":
      return $(name);
    case "mark":
    case "pesan":
    case "dots":
      return $(name);
    case "dot":
      return document.querySelector(`.dot[data-j="${props.j}"]`);
    case "copy1":
    case "copy2":
      return $(name);
    case "kicker":
      return s1.boxes[props.k].querySelector(".kicker");
    case "body":
      return s1.boxes[props.k].querySelector(".body");
    case "letter":
      return s1.letters[props.k][props.i];
    case "mkicker":
      return s2.boxes[props.m].querySelector(".kicker");
    case "mbody":
      return s2.boxes[props.m].querySelector(".body");
    case "mletter":
      return s2.letters[props.m][props.i];
    case "piece":
      return pieceEls[props.i];
    case "heaps":
    case "copy3":
    case "order":
      return $(name);
    case "heapGrow":
      return heapEls[props.j].box;
    case "heapDrop":
      return heapEls[props.j].drops[props.i];
    case "fly":
      return flyEls[props.n];
    default:
      throw new Error(`no node ${name}`);
  }
};

const m = motion({ engine, node });
if (CLIP) m.clip(true);

// --- Camera: cover the screen with the 1920x1080 box, centred.
const camFit = { s: 1, x: 0, y: 0 };
const toCam = (e) => [(e.clientX - camFit.x) / camFit.s, (e.clientY - camFit.y) / camFit.s];
function fitCam() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = Math.max(w / 1920, h / 1080);
  Object.assign(camFit, { s, x: (w - 1920 * s) / 2, y: (h - 1080 * s) / 2 });
  cam.style.transform = `translate(${camFit.x}px, ${camFit.y}px) scale(${s})`;
  // The copy columns slide in camera px too, so they keep pace with the page.
  $("stage").style.setProperty("--cam-s", String(s));
  fitCards();
}
// The price cards: one row 32 screen px above the window's bottom edge (the camera's, where the
// window shows all of it), each under its peak where it fits. Within the window's sides (screen px
// margins: 24 on the left, clear of the step dots on the right) a card moves aside just enough to
// keep 12 screen px from its neighbours; when the row is wider than that, all the cards shrink.
function fitCards() {
  const s = camFit.s;
  const lo = (24 - camFit.x) / s;
  const hi = (window.innerWidth - Math.max(24, window.innerWidth * 0.022 + 64) - camFit.x) / s;
  const bottom = Math.min(1080, (window.innerHeight - camFit.y) / s) - 32 / s;
  const gap = 12 / s;
  const widths = heapEls.map((h) => h.card.offsetWidth);
  const k = Math.min(1, (hi - lo - gap * (widths.length - 1)) / widths.reduce((a, b) => a + b, 0));
  const half = widths.map((w) => (w * k) / 2);
  const x = HEAPS.map((hp, j) => Math.min(Math.max(hp.peak.x, lo + half[j]), hi - half[j]));
  for (let j = 1; j < x.length; j++) x[j] = Math.max(x[j], x[j - 1] + half[j - 1] + gap + half[j]);
  x[x.length - 1] = Math.min(x[x.length - 1], hi - half[x.length - 1]);
  for (let j = x.length - 2; j >= 0; j--) x[j] = Math.min(x[j], x[j + 1] - half[j + 1] - gap - half[j]);
  HEAPS.forEach((hp, j) => {
    const { card } = heapEls[j];
    card.style.setProperty("--shift", `${(x[j] - hp.peak.x).toFixed(1)}px`);
    card.style.setProperty("--below", `${(hp.top + hp.h - bottom).toFixed(1)}px`);
    card.style.setProperty("--card-s", k.toFixed(3));
  });
}
fitCam();
window.addEventListener("resize", fitCam);
document.fonts?.ready.then(fitCards); // the cards' widths change when the web fonts arrive

// --- Scroll: progress through the pinned track, fed to the module.
const scroll = scrollValue(engine, { section: $("track"), span: "pin" });
engine.watch(scroll.value, (n) => m.progress(n));

// Screen readers: only the copy block on screen is exposed.
const heapsOn = (v) => v >= (T.page2[0] + T.page2[1]) / 2;
// Past the middle of the handoff the heaps are on their way into the cart's case (or under the
// clip), and take no input.
const heapsCovered = (v) => v >= (T.cartIn[0] + T.cartIn[1]) / 2;
const blockAt = (v) => {
  if (heapsOn(v)) return allBoxes.length - 1;
  if (v >= (T.page[0] + T.page[1]) / 2) {
    let m = 0;
    for (let j = 1; j < PIECES.length; j++) if (v >= menuStop(j)) m = j;
    return STEPS.length + m;
  }
  let k = 0;
  STEPS.forEach((st, j) => {
    if (v >= st.in) k = j;
  });
  return k;
};
let shown = 0;
let vNow = 0;
let pointing = false;
engine.watch(scroll.value, (n) => {
  vNow = n * TOTAL;
  // The heaps' buttons are reachable only while their page is on screen, and work once it is in
  // place (the rain starts there).
  heapsEl.inert = !heapsOn(vNow) || heapsCovered(vNow);
  const off = vNow < T.dropAt || heapsCovered(vNow);
  for (const h of heapEls) {
    h.btn.setAttribute("aria-disabled", String(off));
    h.box.classList.toggle("is-off", off);
  }
  if (off && pointing) {
    pointing = false;
    m.point();
  }
  const k = blockAt(vNow);
  if (k === shown) return;
  allBoxes[shown].setAttribute("aria-hidden", "true");
  allBoxes[k].removeAttribute("aria-hidden");
  shown = k;
});

// --- Order: tap a pile, a piece flies to the pill, the count goes up. Prices are examples.
const counts = PIECES.map(() => 0);
const pesan = $("pesan");
const total = () => counts.reduce((a, c) => a + c, 0);
function renderOrder() {
  const n = total();
  $("pesan-count").textContent = String(n);
  pesan.setAttribute("aria-label", `Pesanan, ${n} item`);
  const list = $("order-list");
  list.replaceChildren();
  let sum = 0;
  PIECES.forEach((p, j) => {
    if (!counts[j]) return;
    sum += counts[j] * p.price;
    const li = document.createElement("li");
    li.innerHTML = `<span class="qty"></span> <span class="what"></span> <span class="cost"></span>`;
    li.querySelector(".qty").textContent = `${counts[j]}×`;
    li.querySelector(".what").textContent = p.name;
    li.querySelector(".cost").textContent = rupiah(counts[j] * p.price);
    list.append(li);
  });
  $("order-empty").hidden = n > 0;
  $("order-total").textContent = rupiah(sum);
}
let flyN = 0;
// Add one of heap j: a piece flies from (x, y) in screen px to the pill.
function addFrom(j, x, y) {
  if (heapEls[j].btn.getAttribute("aria-disabled") === "true") return;
  const to = $("pesan-count").getBoundingClientRect();
  const n = flyN++ % flyEls.length;
  flyEls[n].querySelector("img").src = heapEls[j].fly;
  m.add(n, x, y, to.left + to.width / 2, to.top + to.height / 2);
  counts[j] += 1;
  $("live").textContent = `${PIECES[j].name} masuk kantong. ${total()} item.`;
  setTimeout(renderOrder, 600); // the count changes as the piece lands
}
heapEls.forEach((h, j) => {
  // A pointer click starts the piece where it was clicked and makes the pieces there hop; a
  // keyboard press (no pointer, detail 0) starts it at the price card.
  h.btn.addEventListener("click", (e) => {
    if (e.detail > 0) {
      m.poke(...toCam(e));
      addFrom(j, e.clientX, e.clientY);
    } else {
      const r = h.card.getBoundingClientRect();
      addFrom(j, r.left + r.width / 2, r.top + r.height / 2);
    }
  });
  h.card.addEventListener("click", (e) => addFrom(j, e.clientX, e.clientY));
});

// Hover (mouse and trackpad only): the pieces near the pointer make way and spring back.
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const stage = $("stage");
  stage.addEventListener("pointermove", (e) => {
    if (vNow < T.dropAt || heapsCovered(vNow)) return;
    pointing = true;
    m.point(...toCam(e));
  });
  stage.addEventListener("pointerleave", () => {
    pointing = false;
    m.point();
  });
}

const orderEl = $("order");
let closing = 0;
function openOrder(open) {
  clearTimeout(closing);
  pesan.setAttribute("aria-expanded", String(open));
  if (open) {
    renderOrder();
    orderEl.hidden = false;
    m.order(true);
    $("order-title").focus();
  } else {
    m.order(false);
    closing = setTimeout(() => (orderEl.hidden = true), 180);
  }
}
pesan.addEventListener("click", () => openOrder(orderEl.hidden));
$("order-close").addEventListener("click", () => {
  openOrder(false);
  pesan.focus();
});
$("order-clear").addEventListener("click", () => {
  counts.fill(0);
  renderOrder();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !orderEl.hidden) {
    openOrder(false);
    pesan.focus();
  }
});
document.addEventListener("pointerdown", (e) => {
  if (!orderEl.hidden && !orderEl.contains(e.target) && !pesan.contains(e.target)) openOrder(false);
});

$("mark").addEventListener("click", (e) => {
  e.preventDefault();
  window.scrollTo(0, 0);
});

// --- Load: the stills first (the checks wait for them), then the film frames.
const stills = [...document.querySelectorAll(".still, .layer img, .heap-img, .hp img, .pile")].map((img) =>
  img.decode().catch(() => {}),
);
ready(Promise.all(stills));
for (const f of films.values()) f.load();
