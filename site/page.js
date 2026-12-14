// Wires the page to the motion module: builds the DOM from content.js, maps node names
// to elements, scales the camera box and draws the scrubbed film.
import { createEngine } from "gerak";
import { createDomWriter, createFrameClock, ready, scrollValue, splitText } from "gerak/dom";
import motion from "./motion.js";
import {
  CASE,
  CASE_COPY,
  DROP,
  FRAMES,
  LAND,
  MENU,
  PIECES,
  STEPS,
  T,
  TOTAL,
  TRAYS,
  fillAt,
  menuStop,
  rupiah,
} from "./content.js";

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
const s3 = buildBlocks($("copy3"), [CASE_COPY], true);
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

// --- The glass case: E1, the falling pieces (clipped to the glass), the pile tiles cut from E2,
// and one button per tray with its price card.
const caseEl = $("case");
caseEl.style.setProperty("--drop-top", `${DROP.top}px`);
caseEl.style.setProperty("--drop-bottom", `${CASE.h - DROP.bottom}px`);
const dropEls = TRAYS.map((tr, j) =>
  LAND.map(() => {
    const el = document.createElement("div");
    el.className = "drop";
    el.style.setProperty("--w", `${PIECES[j].box[0]}px`);
    el.style.setProperty("--h", `${PIECES[j].box[1]}px`);
    const img = document.createElement("img");
    img.alt = "";
    img.src = PIECES[j].img;
    el.append(img);
    $("drops").append(el);
    return el;
  }),
);
const tileEls = TRAYS.map((tr, j) => {
  const img = document.createElement("img");
  img.className = "tile";
  img.alt = "";
  img.src = `img/pile-${j + 1}.webp`;
  Object.assign(img.style, {
    left: `${tr.tile.x}px`,
    top: `${tr.tile.y}px`,
    width: `${tr.tile.w}px`,
    height: `${tr.tile.h}px`,
  });
  $("tiles").append(img);
  return img;
});
const trayBtns = TRAYS.map((tr, j) => {
  const p = PIECES[j];
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "tray";
  btn.style.setProperty("--cx", `${tr.cx}px`);
  btn.setAttribute("aria-label", `Tambah ${p.name}, ${rupiah(p.price)}`);
  btn.innerHTML = `<span class="card"><span class="card-name"></span><span class="card-price"></span><span class="card-add">+ Tambah</span></span>`;
  btn.querySelector(".card-name").textContent = p.name;
  btn.querySelector(".card-price").textContent = rupiah(p.price);
  $("trays").append(btn);
  return btn;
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
    case "case":
    case "copy3":
    case "order":
      return $(name);
    case "drop":
      return dropEls[props.j][props.k];
    case "tile":
      return tileEls[props.j];
    case "fly":
      return flyEls[props.n];
    default:
      throw new Error(`no node ${name}`);
  }
};

const m = motion({ engine, clock, node });

// --- Camera: cover the screen with the 1920x1080 box, centred.
function fitCam() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const s = Math.max(w / 1920, h / 1080);
  cam.style.transform = `translate(${(w - 1920 * s) / 2}px, ${(h - 1080 * s) / 2}px) scale(${s})`;
  // The copy columns slide in camera px too, so they keep pace with the page.
  $("stage").style.setProperty("--cam-s", String(s));
}
fitCam();
window.addEventListener("resize", fitCam);

// --- Scroll: progress through the pinned track, fed to the module.
const scroll = scrollValue(engine, { section: $("track"), span: "pin" });
engine.watch(scroll.value, (n) => m.progress(n));

// Screen readers: only the copy block on screen is exposed.
const caseOn = (v) => v >= (T.page2[0] + T.page2[1]) / 2;
const blockAt = (v) => {
  if (caseOn(v)) return allBoxes.length - 1;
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
engine.watch(scroll.value, (n) => {
  vNow = n * TOTAL;
  // The case's buttons are reachable only while the case is on screen; a tray not yet filled waits.
  caseEl.inert = !caseOn(vNow);
  trayBtns.forEach((btn, j) => btn.setAttribute("aria-disabled", String(vNow < fillAt(j))));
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
trayBtns.forEach((btn, j) => {
  btn.addEventListener("click", () => {
    if (btn.getAttribute("aria-disabled") === "true") return;
    const from = btn.getBoundingClientRect();
    const to = $("pesan-count").getBoundingClientRect();
    const n = flyN++ % flyEls.length;
    flyEls[n].querySelector("img").src = PIECES[j].img;
    m.add(n, from.left + from.width / 2, from.top + from.height * 0.62, to.left + to.width / 2, to.top + to.height / 2);
    counts[j] += 1;
    $("live").textContent = `${PIECES[j].name} masuk kantong. ${total()} item.`;
    setTimeout(renderOrder, 600); // the count changes as the piece lands
  });
  // Keyboard: a tray off screen scrolls into view when it takes focus.
  btn.addEventListener("focus", () => {
    const r = btn.getBoundingClientRect();
    if (r.left >= 0 && r.right <= window.innerWidth) return;
    const f = Math.min(1, Math.max(0, (TRAYS[j].cx - 1300) / CASE.pan));
    const v = Math.max(T.page2[1] + 4, T.pan[0] + f * (T.pan[1] - T.pan[0]));
    window.scrollTo(0, $("track").offsetTop + (v / 100) * window.innerHeight);
  });
});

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
const stills = [...document.querySelectorAll(".still, .case-img, .tile")].map((img) => img.decode().catch(() => {}));
ready(Promise.all(stills));
loadFrames();
