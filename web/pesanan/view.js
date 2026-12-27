// "Pesanan": the orders that were made on this phone. The phone knows which, the server knows how they stand.
// Those under way are paper receipts on a wheel (wheel.js); the others are small slips below.
import { rupiah } from "../content.js";
import { BUNGKUS_PAGE, HOME, ORDERS_GROUND, orderPage } from "../over/paths.js";
import { call, saidOf } from "../shared/api.js";
import { busy, button, make } from "../shared/dom.js";
import { drawFood } from "../shared/food.js";
import { every, oneAtATime } from "../shared/live.js";
import { bag, orders } from "../shared/phone.js";
import { fitWord, setWord } from "../shared/word.js";
import { STATUS, dayOf, isRunning, labelOf, namesOf, stageOf, timeOf } from "../shared/words.js";
import { makeWheel } from "./wheel.js";

const ASK = 10_000; // ms from one question to the next, while an order is under way

// One after another, from below: a little too far, and back.
function comeUp(els, { from, ms, apart }) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const easing = "cubic-bezier(0.2, 1.2, 0.4, 1)";
  [...els].forEach((el, k) => el.animate({ translate: [from, "0 0"] }, { duration: ms, delay: apart * k, easing, fill: "backwards" }));
}

const whenOf = ({ times }) => `${dayOf(times.waiting)}, ${timeOf(times.waiting)}`;
const moneyOf = ({ paid, owed, total }) => (owed ? `${rupiah(owed)} akan dikembalikan` : paid ? `${rupiah(total)}, lunas` : rupiah(total));

function paperOf(order) {
  const stage = stageOf(order);
  const paper = make("a", "paper");
  paper.href = orderPage(order.id);
  paper.dataset.status = stage;
  const head = make("div", "head", paper);
  make("b", "code", head, order.code);
  make("b", "state", head, STATUS[stage]);
  make("span", "when", head, whenOf(order));
  const line = (className, name, amount) => {
    const row = make("p", className, paper);
    make("span", "", row, name);
    make("span", "", row, rupiah(amount));
  };
  for (const { id, count, price } of order.items) line("", `${count} ${labelOf(id).toLowerCase()}`, count * price);
  line("sum", order.paid ? "Total, lunas" : "Total", order.total);
  make("span", "pill", paper, stage === "choosing" ? "Bayar" : "Lihat");
  return paper;
}

function slipOf(order, again) {
  const slip = make("li", "slip");
  const link = make("a", "old", slip);
  link.href = orderPage(order.id);
  const head = make("span", "", link);
  make("b", "code", head, order.code);
  make("span", "", head, whenOf(order));
  if (order.status === "cancelled") make("b", "off", head, STATUS.cancelled);
  make("span", "", link, `${namesOf(order.items)} · ${moneyOf(order)}`);
  button("Pesan lagi", "plain", slip, () => again(order)).ariaLabel = `Pesan lagi isi ${order.code}`;
  return slip;
}

// Newest first, but with three or more the newest has one on each side of it.
const fromLeft = ([newest, second, ...rest]) => (rest.length ? [second, newest, ...rest] : [newest, second].filter(Boolean));

function emptyOf() {
  const box = make("section", "none");
  drawFood(make("div", "", box), "bag", []);
  const says = make("div", "", box);
  make("p", "", says, "Belum ada pesanan dari HP ini.");
  make("a", "pill", says, "Lihat gorengannya").href = HOME;
  return box;
}

// Fills `page`. `on` and what is returned are those of ../over/mount.js; `signal` ends it all.
export function listView({ page, on, signal }) {
  const known = new Map(); // by id, as the server last told it
  const main = make("main", "", page);
  const word = make("h1", "word", main);
  const letters = setWord(word, "PESANAN");
  const news = make("p", "news", main);
  news.role = "status";
  const list = make("div", "list", main);

  const fit = () => {
    fitWord(word, innerWidth < 800 ? 130 : innerHeight * 0.24);
    main.style.setProperty("--above", `${word.offsetTop + word.offsetHeight}px`); // the wheel fills what is left of the screen
  };
  addEventListener("resize", fit, { signal });
  document.fonts.load('900 20px "Anybody"').then(fit);

  function again(order) {
    bag.add(order.items);
    on.go(BUNGKUS_PAGE);
  }

  // A page that was uncovered brings its orders up, once: at that moment, or when they are there.
  let seen = false;
  function bringUp() {
    if (!seen || !list.childElementCount) return;
    seen = false;
    comeUp([...(wheel?.parts() ?? []), ...list.querySelectorAll(".past, .none")], { from: "0 80vh", ms: 620, apart: 60 });
  }

  // The wheel starts at an order that waits to be paid, or else at the newest. Drawn anew, it keeps the one in the middle there.
  let wheel = null;
  let turned = []; // the orders on it
  function turn(running) {
    const held = turned[wheel?.at()]?.id;
    const first = running.find(({ id }) => id === held) ?? running.find((order) => stageOf(order) === "choosing") ?? running[0];
    turned = fromLeft(running);
    const cards = turned.map((order) => ({ items: order.items, paper: paperOf(order) }));
    wheel = makeWheel(list, cards, turned.indexOf(first));
  }

  let shown = null;
  function show() {
    const all = orders.all().flatMap((id) => (known.has(id) ? [{ ...known.get(id), id }] : []));
    const now = JSON.stringify([all, orders.all().length]);
    if (now === shown) return; // so that nothing moves under a finger
    shown = now;
    list.replaceChildren();
    const running = all.filter(isRunning);
    const past = all.filter((order) => !isRunning(order));
    if (running.length) turn(running);
    else wheel = null;
    if (past.length) {
      const old = make("section", "past", list);
      make("h2", "", old, "Yang sudah lewat");
      make("ul", "", old).append(...past.map((order) => slipOf(order, again)));
    }
    if (!orders.all().length) list.append(emptyOf());
    bringUp();
    if (all.length < orders.all().length) {
      const retry = button("Coba lagi", "pill retry", list, () => busy(retry, refresh));
    }
  }

  const refresh = oneAtATime(async () => {
    let said = "";
    // What has ended stays as it is, unless money is still owed.
    const asked = orders.all().filter((id) => !known.has(id) || isRunning(known.get(id)) || known.get(id).owed);
    await Promise.all(
      asked.map(async (id) => {
        try {
          known.set(id, await call(`/api/orders/${id}`));
        } catch (error) {
          if (error.reason === "unknown") orders.drop(id);
          else said = saidOf(error);
        }
      }),
    );
    if (signal.aborted) return;
    show();
    news.textContent = said;
  });

  on.tell({ title: "Pesananmu. gorengan.", tint: ORDERS_GROUND });
  on.arrived?.then(() => {
    comeUp(letters, { from: "0 115%", ms: 520, apart: 35 });
    word.animate({ clipPath: ["inset(-10% -5% -2%)", "inset(-10% -5% -2%)"] }, 520 + 35 * letters.length);
    seen = true;
    bringUp();
  });
  // Also when one of them could not be had yet.
  const isDue = () => orders.all().some((id) => !known.has(id) || isRunning(known.get(id)));
  every(ASK, () => !document.hidden && isDue() && refresh(), signal);
  addEventListener("online", refresh, { signal });
  document.addEventListener("visibilitychange", () => document.hidden || refresh(), { signal });
  addEventListener("pageshow", ({ persisted }) => persisted && refresh(), { signal });
  return { ready: refresh(), refresh };
}
