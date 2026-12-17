// Wires the page to the motion module: builds the DOM from content.js, maps node names
// to elements, scales the camera box and draws the scrubbed film.
import { createEngine } from "gerak";
import { createDomWriter, createFrameClock, ready, scrollValue, splitText } from "gerak/dom";
import motion from "./motion.js";
import { FRAMES, HEAPS, HEAP_COPY, MENU, PIECES, STEPS, T, TOTAL, menuStop, rupiah } from "./content.js";

const $ = (id) => document.getElementById(id);
const cam = $("cam");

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

// --- The heaps: per heap, its photo, its cut-out pieces, a button shaped like the heap's outline,
// and its price card on the peak (the card is a second pointer target for the same button).
const heapsEl = $("heaps");
const pct = (n) => `${(n * 100).toFixed(2)}%`;
// ?heaps=video: the heaps that have a clip grow in steps under the drops (a version on trial).
const VIDEO = new URLSearchParams(location.search).get("heaps") === "video";
const heapEls = HEAPS.map((hp, j) => {
  const p = PIECES[j];
  const box = document.createElement("div");
  box.className = "heap";
  Object.assign(box.style, { left: `${hp.left}px`, top: `${hp.top}px`, width: `${hp.w}px`, height: `${hp.h}px` });
  box.style.setProperty("--z", String(hp.z));
  box.style.setProperty("--px", pct((hp.peak.x - hp.left) / hp.w));
  box.style.setProperty("--py", pct((hp.peak.y - hp.top) / hp.h));
  box.style.setProperty("--outline", `polygon(${hp.outline.map(([x, y]) => `${pct(x)} ${pct(y)}`).join(", ")})`);

  const photo = document.createElement("img");
  photo.className = "heap-img";
  photo.alt = "";
  photo.draggable = false;
  photo.src = hp.img;
  box.append(photo);

  // The growing version: the clip's stills over the photo, one shown at a time (by --step).
  if (VIDEO && hp.grow) {
    box.classList.add("is-grow");
    hp.grow.states.forEach((src, k) => {
      const img = document.createElement("img");
      img.className = "heap-img heap-state";
      img.alt = "";
      img.draggable = false;
      img.src = src;
      img.style.setProperty("--k", String(k));
      box.append(img);
    });
  }

  const cutOut = (q, src) => {
    const el = document.createElement("div");
    el.className = "hp";
    Object.assign(el.style, { left: `${q.x - hp.left}px`, top: `${q.y - hp.top}px`, width: `${q.w}px` });
    el.style.setProperty("--flip", q.flip ? "-1" : "1");
    el.style.setProperty("--dim", String(q.dim));
    const img = document.createElement("img");
    img.alt = "";
    img.draggable = false;
    img.decoding = "async";
    if (src) img.src = src;
    el.append(img);
    box.append(el);
    return el;
  };
  const pieces = hp.pieces.map((q) => cutOut(q, q.img));
  // The drops get their images only when the growing version is on.
  const drops = (hp.grow?.drops ?? []).map((d) => cutOut(d, VIDEO ? d.img : null));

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
  return { box, photo, pieces, drops, btn, card, fly: hp.pieces[0].img };
});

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

// --- The film: frames of V2 then V4 on one canvas, drawn by the `frame` pose key.
const film = $("film");
const ctx = film.getContext("2d");
const frameCount = FRAMES.v2 + FRAMES.v4;
const frameSrc = (n) =>
  n < FRAMES.v2
    ? `frames/v2/${String(n + 1).padStart(3, "0")}.webp`
    : `frames/v4/${String(n - FRAMES.v2 + 1).padStart(3, "0")}.webp`;
const frames = new Array(frameCount);
let wanted = 0;
function draw(n) {
  // Nearest frame already loaded, so a fast scrub never shows a blank.
  for (let d = 0; d < frameCount; d++) {
    for (const m of [n - d, n + d]) {
      const img = frames[m];
      if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, 0, 0, 1280, 720);
        return;
      }
    }
  }
}
function loadFrames() {
  // Coarse pass first (every 8th), then fill in.
  const seen = new Set();
  for (const step of [8, 4, 2, 1]) {
    for (let n = 0; n < frameCount; n += step) {
      if (seen.has(n)) continue;
      seen.add(n);
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (Math.abs(n - wanted) < 3) draw(wanted);
      };
      img.src = frameSrc(n);
      frames[n] = img;
    }
  }
}

// --- Engine and node map.
const writer = createDomWriter({
  custom: {
    frame: (node, value) => {
      if (value === undefined) return;
      wanted = Math.round(value);
      draw(wanted);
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
    case "heapPiece":
      return heapEls[props.j].pieces[props.i];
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
if (VIDEO) m.video(true);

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
// The price cards stay on screen: where the window crops the camera's sides, a card near the edge
// moves inward off its peak (screen px margins: 24 on the left, clear of the step dots on the right).
function fitCards() {
  const lo = (24 - camFit.x) / camFit.s;
  const hi = (window.innerWidth - Math.max(24, window.innerWidth * 0.022 + 64) - camFit.x) / camFit.s;
  HEAPS.forEach((hp, j) => {
    const half = heapEls[j].card.offsetWidth / 2;
    const x = Math.min(Math.max(hp.peak.x, lo + half), hi - half);
    heapEls[j].card.style.setProperty("--shift", `${(x - hp.peak.x).toFixed(1)}px`);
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
  heapsEl.inert = !heapsOn(vNow);
  const off = vNow < T.dropAt;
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
    if (vNow < T.dropAt) return;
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
const stills = [...document.querySelectorAll(".still, .heap-img, .hp img")].map((img) => img.decode().catch(() => {}));
ready(Promise.all(stills));
loadFrames();
