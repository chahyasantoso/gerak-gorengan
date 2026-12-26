// What the ending is made of, and what it says: the map behind the cart, the sign, and beside the map the address, the hours,
// the shop's accounts and the buttons. mampir.js and visit.js move it. `make(tag, class, parent, name)` is the page's own: what has a name can be moved.
import { ON_MAP, SHOP, SOCIALS, TOWN, VISIT } from "./content.js";
import { MENU } from "./menu.js";
import { signOf } from "./hours.js";
import { stageOf } from "./shared/words.js";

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
  for (const { id, left, top, w, h } of ON_MAP) {
    const place = make("img", "", make("div", "point place", map.parentElement, `place-${id}`));
    Object.assign(place.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` });
    place.alt = "";
    onLoad(place, `img/tempat.svg#${id}`);
  }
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
export function makeVisit({ make, letters, stage, on }) {
  const section = make("section", "item over", stage, "mampir");
  make("h2", "sr", section).textContent = "Mampir";

  const sign = make("div", "point sign", section, "sign");
  const board = make("p", "board", sign);
  const state = make("b", "", board);
  const until = make("span", "", board);

  // The left column: a row for each fact, its name right above it, and the big button. What pops up from behind its own line is
  // in a `slot`, which hides it until then.
  const visit = make("div", "visit", section, "visit");
  const facts = make("dl", "", visit);
  const inSlot = (parent, text, name) => (make("span", "", make("span", "slot", parent), name).textContent = text);
  const fact = (className, name, id) => {
    const row = make("div", className, facts);
    inSlot(make("dt", "", row), name, id);
    return row;
  };
  // Read out as a whole, and shown letter by letter.
  const spelled = (className, row, text) => {
    const el = make("dd", className, row);
    make("span", "sr", el).textContent = text;
    return el;
  };
  const spot = fact("spot", "Mangkal di", "where");
  const address = make("span", "", spelled("address", spot, SHOP.address));
  address.setAttribute("aria-hidden", "true");
  let j = 0;
  for (const word of SHOP.address.split(" ")) {
    const slot = make("span", "slot", address);
    for (const c of word) make("span", "", slot, `address-${j++}`).textContent = c;
    j++; // the space
    address.append(" ");
  }
  link(make, "more route", make("dd", "way", spot), SHOP.route, "route").textContent = "Rute";
  const open = fact("hours", SHOP.when, "when");
  const times = make("span", "times", spelled("", open, SHOP.times));
  letters(times, SHOP.times, "times");
  const social = make("p", "social", visit);
  SOCIALS.forEach(({ name, url }, k) => inSlot(link(make, "", social, url), name, `social-${k}`));
  const go = make("a", "order go", visit, "go");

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
    times,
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
