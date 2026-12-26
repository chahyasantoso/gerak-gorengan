// What the ending is made of, and what it says: the map behind the cart, the sign, the address, the buttons and the
// stickers. mampir.js and stickers.js move it. `make(tag, class, parent, name)` is the page's own: what has a name can be moved.
import { SHOP, SOCIALS, TOWN, VISIT } from "./content.js";
import { MENU } from "./menu.js";
import { signOf } from "./hours.js";
import { stageOf } from "./shared/words.js";
import { sizeToFill } from "./type.js";

const LOOK = 15_000; // ms from one look at the clock to the next

// Behind the cart, in the pile's section: the yellow, the word, and the map that the word pops up from.
export function makeTown({ make, letters, parent, onLoad }) {
  make("div", "field is-round", parent, "field-mampir").style.background = VISIT.field;
  const word = make("div", "word visit-word", parent);
  word.style.color = VISIT.ink;
  letters(word, VISIT.word, "visit");
  const town = make("div", "town", parent, "town");
  const map = make("img", "", make("div", "peta", town, "peta"));
  Object.assign(map.style, { width: `${TOWN.w}px`, height: `${TOWN.h}px` });
  map.alt = "";
  onLoad(map, "img/peta.svg");
  return { word, town };
}

function link(make, className, parent, href, name) {
  const el = make("a", className, parent, name);
  el.href = href;
  el.target = "_blank";
  el.rel = "noopener";
  return el;
}

// In front of the cart. `on` has what the big button can do: `pick` more gorengan, `open` the bag. It also `turns` the sign.
export function makeVisit({ make, stage, on }) {
  const section = make("section", "item over", stage, "mampir");
  make("h2", "sr", section).textContent = "Mampir";

  const stickers = SOCIALS.map((it, k) => {
    const el = make("div", "point sticker", section, `sticker-${k}`);
    const face = link(make, "picture", el, it.url);
    face.draggable = false;
    face.style.background = it.field;
    face.style.color = it.ink;
    face.setAttribute("aria-label", `${it.name} ${it.account}`);
    make("b", "", face).textContent = it.word;
    make("span", "", face).textContent = it.account;
    return el;
  });

  const sign = make("div", "point sign", section, "sign");
  const board = make("p", "board", sign);
  const state = make("b", "", board);
  const until = make("span", "", board);

  // The left column: a row for each fact, its label right above it, and the big button.
  const visit = make("div", "visit", section, "visit");
  const facts = make("dl", "", visit);
  const fact = (className, name, value) => {
    const row = make("div", className, facts);
    make("dt", "", row).textContent = name;
    make("dd", "", row).textContent = value;
    return row;
  };
  const spot = fact("spot", "Mangkal di", SHOP.address);
  link(make, "more route", make("dd", "way", spot), SHOP.route).textContent = "Rute";
  fact("hours", SHOP.when, SHOP.times).style.setProperty("--fill", String(sizeToFill(SHOP.times, 100)));
  const go = make("a", "order go", visit);

  // The sign goes by the shop's own clock.
  let shown;
  function write() {
    section.classList.toggle("is-shut", !shown.open);
    state.textContent = shown.word;
    until.textContent = shown.line;
  }
  function look() {
    const is = signOf(MENU.shop.hours);
    if (is.word === shown?.word && is.line === shown.line) return;
    const first = !shown;
    const turned = is.word !== shown?.word;
    shown = is;
    if (first || !turned) write();
    else on.turns(write);
    offer();
  }

  // One big button, for what this visitor most likely wants: the bag that waits, the order that runs, or to start.
  let wants = { pieces: 0, order: null };
  let act = null;
  function offer() {
    const { pieces, order } = wants;
    if (pieces) [go.textContent, go.href, act] = [`Buka kantong, ${pieces} potong`, "/bungkus", on.open];
    else if (order) [go.textContent, go.href, act] = [`${stageOf(order) === "choosing" ? "Bayar" : "Lihat"} pesanan ${order.code}`, `/p/${order.id}`, null];
    // While the shop is shut it does not say "sekarang".
    else [go.textContent, go.href, act] = [shown.open ? "Pesan sekarang" : "Ambil gorengan dulu", "#pile", on.pick];
  }
  go.addEventListener("click", (e) => act && (e.preventDefault(), act()));

  return {
    section,
    sign: board,
    stickers,
    // Once the page can move: from now on the sign is looked after.
    tend() {
      look();
      setInterval(() => document.hidden || look(), LOOK);
      document.addEventListener("visibilitychange", () => document.hidden || look());
    },
    // What this visitor has: { pieces } in the bag, or the newest { order } under way.
    tell(news) {
      wants = { ...wants, ...news };
      if (shown) offer();
    },
  };
}
