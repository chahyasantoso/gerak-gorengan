// The claw machine on the page (version.js): its parts, its stick and button, and the order in which the claw fetches what
// was tapped. capit.js moves it; how it is drawn is in make/capit.py.
import { ITEMS } from "./content.js";
import { CORD, MOST, NEST } from "./capit.js";

const GAP = 85; // ms from one piece that falls to the next
const HURRY = 0.72; // the share of its time a trip takes while others wait
// What each picture shows, in stage units from its own middle: left, top, right, bottom. The same as in make/capit.py.
const BOX = {
  "capit-badan": [-70, -136, 70, 40],
  "capit-kiri": [-160, -30, 10, 230],
  "capit-kanan": [-10, -30, 160, 230],
  "capit-belakang": [-30, -30, 30, 230],
  "capit-troli": [-90, -30, 90, 64],
  "tuas-kaki": [-72, -62, 72, 34],
  tuas: [-40, -196, 40, 0],
  "tekan-cincin": [-102, -60, 102, 50],
  tekan: [-72, -76, 72, 22],
};

// `picture` and `make` are page.js's own. The parts lie over the heaps and their prices, and behind the cart's front.
export function makeMachine({ make, picture, stage }) {
  const part = (src, parent, name) => {
    const [left, top, right, bottom] = BOX[src];
    const img = picture(src, parent, "", name, right - left, bottom - top, left, top);
    img.style.transformOrigin = `${-left}px ${-top}px`;
    return img;
  };
  const box = make("section", "item over", stage, "mesin");
  box.setAttribute("aria-hidden", "true"); // the prices are the buttons for the keyboard and for screen readers
  make("div", "point cord", box, "capit-kabel").style.height = `${CORD}px`;
  const trolley = make("div", "point", box, "capit-troli");
  part("capit-troli", trolley);
  const claw = make("div", "point", box, "capit");
  part("capit-belakang", claw, "capit-belakang");
  const slots = Array.from({ length: MOST }, (_, k) => {
    const img = make("img", "", make("div", "point", claw, `isi-${k}`));
    img.alt = "";
    return img;
  });
  // A prong turns about its hinge, 38 units from the middle.
  part("capit-kiri", claw, "capit-kiri").style.transformOrigin = "122px 28px";
  part("capit-kanan", claw, "capit-kanan").style.transformOrigin = "48px 28px";
  part("capit-badan", claw);

  const deck = make("div", "deck", box, "meja");
  make("i", "bulbs", deck);
  make("p", "deck-says", deck).innerHTML = "Ketuk gorengannya, nanti dicapit.<br>Mau setir sendiri juga boleh.";
  make("p", "deck-says is-last", deck).innerHTML = "Sudah cukup?<br>Ketuk kantongnya.";
  const joystick = make("div", "point", deck);
  part("tuas-kaki", joystick);
  part("tuas", make("div", "point", joystick, "tuas"));
  const stick = make("div", "stick", joystick);
  const button = make("div", "point", deck);
  part("tekan-cincin", button);
  const cap = make("div", "point", button, "tekan");
  part("tekan", cap);
  make("b", "", cap).textContent = "CAPIT";
  const push = make("div", "push", button);
  return {
    deck,
    trolley,
    slots,
    stick,
    push,
    // The window has got another shape: `machine` is its layout.
    fit: ({ deck: tall, stick, button: at }) => {
      stage.style.setProperty("--deck", String(tall));
      for (const [el, p] of [[joystick, stick], [button, at]]) el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.k})`;
    },
  };
}

// `claw` moves it (capit.js). `on` is what the page does: `top(i)` says where heap `i` can be grabbed, `under(x)` what lies under
// the claw there, `at(el)` where the middle of an element is, `pluck(i)` lets a heap give way, `drop(piece, falls)` puts a
// piece in the bag, falling from the claw or thrown, and `waits(i, n)` shows how many of a kind are still to come. `place()` is the machine's layout.
export function runMachine({ parts, claw, place, on }) {
  const trips = []; // { i, x, y, n }: `n` pieces of kind `i`, from (x, y)
  let carried = []; // what is in the claw: { i, look, turn }
  let steps = null; // the trip it is on
  let timer = 0;
  let made = 0;

  const waiting = (i) => trips.reduce((sum, trip) => sum + (trip.i === i ? trip.n : 0), 0);
  const tell = () => ITEMS.forEach((_, i) => on.waits(i, waiting(i)));
  const next = (i) => ({ i, look: `${ITEMS[i].id}-${1 + (made++ % 3)}`, turn: ((made * 47) % 50) - 25 });

  function show(pieces) {
    carried = pieces;
    pieces.forEach(({ look, turn }, k) => {
      parts.slots[k].src = on.picture(look);
      parts.slots[k].style.rotate = `${turn}deg`;
    });
  }
  // Everything the claw does for one trip. Each `yield` waits so many ms.
  function* fetch(trip) {
    const hurry = trips.length > 1 ? HURRY : 1;
    yield claw.travel(trip.x, hurry);
    yield claw.lower(trip.y, hurry);
    trips.shift(); // from here on another tap on the heap is for another trip
    show(Array.from({ length: trip.n }, () => next(trip.i)));
    tell();
    on.pluck(trip.i);
    yield claw.close(trip.n);
    yield claw.raise(hurry) * 0.6;
    yield claw.travel(place().bag.x, hurry) + 60;
    const pieces = carried.map((piece, k) => ({ ...piece, ...on.at(parts.slots[k]), size: NEST[trip.n - 1][k][2] * place().size }));
    yield claw.open() * 0.2;
    for (const piece of pieces) {
      carried.shift();
      on.drop(piece, true);
      yield GAP;
    }
    yield 150;
  }
  function step() {
    const { value, done } = steps.next();
    if (!done) timer = setTimeout(step, value);
    else if (trips.length) begin();
    else {
      stop();
      claw.travel(place().home);
    }
  }
  function begin() {
    parts.deck.classList.add("is-busy");
    steps = fetch(trips[0]);
    step();
  }
  function stop() {
    clearTimeout(timer);
    steps = null;
    parts.deck.classList.remove("is-busy");
  }
  // One piece of kind `i`, from (x, y). The claw takes as many of a kind along as it can hold.
  function ask({ i, x, y }) {
    const trip = trips.find((it) => it.i === i && it.n < MOST);
    if (trip) trip.n += 1;
    else trips.push({ i, x, y, n: 1 });
    tell();
    if (!steps) begin();
  }

  // The stick steers for as long as it is held to a side, and the button sends the claw down where it is.
  const { stick, push } = parts;
  let grip = null; // { id, x, side }
  const steer = (side) => {
    if (side === grip.side) return;
    grip.side = side;
    claw.push(side, on.at(parts.trolley).x);
  };
  stick.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || steps) return;
    grip = { id: e.pointerId, x: e.clientX, side: 0 };
    stick.setPointerCapture(e.pointerId);
  });
  stick.addEventListener("pointermove", (e) => {
    if (grip?.id !== e.pointerId) return;
    const by = e.clientX - grip.x;
    steer(Math.abs(by) < 7 ? 0 : Math.sign(by));
  });
  for (const type of ["pointerup", "pointercancel"])
    stick.addEventListener(type, (e) => {
      if (grip?.id !== e.pointerId) return;
      steer(0);
      grip = null;
    });
  push.addEventListener("click", () => {
    claw.press();
    if (steps) return;
    const spot = on.under(on.at(parts.trolley).x);
    if (spot) ask(spot);
  });

  return {
    ask,
    // The cursor is over the heaps at `x`: an idle claw hangs above it.
    follow: (x) => !steps && !grip && claw.follow(x),
    // The page leaves the pile, or Bungkus opens: what was asked for goes into the bag at once.
    finish() {
      if (grip) claw.push(0, on.at(parts.trolley).x);
      grip = null;
      if (!steps) return;
      stop();
      const rest = carried.map((piece, k) => ({ ...piece, ...on.at(parts.slots[k]) }));
      carried = [];
      claw.open();
      claw.raise();
      claw.travel(place().home);
      for (const { i, x, y, n } of trips.splice(0)) for (let k = 0; k < n; k++) rest.push({ ...next(i), x, y });
      for (const piece of rest) on.drop(piece, false);
      tell();
    },
  };
}
