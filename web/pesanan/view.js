// "Pesanan": the orders that were made on this phone. The phone knows which, the server knows how they stand.
// Those under way are bands in the colors of their own page, with their gorengan; the others are rows below.
import { rupiah } from "../content.js";
import { BUNGKUS_PAGE, HOME, orderPage } from "../over/paths.js";
import { call, saidOf } from "../shared/api.js";
import { button, make, picture } from "../shared/dom.js";
import { drawFood, handful } from "../shared/food.js";
import { every, oneAtATime } from "../shared/live.js";
import { bag, orders } from "../shared/phone.js";
import { fitWord, setWord } from "../shared/word.js";
import { STATUS, dayOf, isRunning, namesOf, stageOf, timeOf } from "../shared/words.js";

const ASK = 10_000; // ms from one question to the next, while an order is under way
const PIECES = 3; // in the small picture of an old order

const whenOf = ({ times }) => `${dayOf(times.waiting)}, ${timeOf(times.waiting)}`;
const moneyOf = ({ paid, owed, total }) => (owed ? `${rupiah(owed)} akan dikembalikan` : paid ? `${rupiah(total)}, lunas` : rupiah(total));

// Returns the band, and the word in it that has to fill its line.
function bandOf(order) {
  const stage = stageOf(order);
  const band = make("a", "band");
  band.href = orderPage(order.id);
  band.dataset.status = stage;
  drawFood(make("div", "", make("div", "sight", band)), stage === "frying" ? "pan" : "bag", order.items);
  const says = make("div", "says", band);
  const head = make("p", "head", says);
  make("b", "code", head, order.code);
  make("span", "", head, whenOf(order));
  const word = make("h2", "state", says);
  setWord(word, STATUS[stage]);
  make("p", "", says, namesOf(order.items));
  const foot = make("p", "foot", says);
  make("b", "", foot, moneyOf(order));
  make("span", "pill", foot, stage === "choosing" ? "Bayar" : "Lihat");
  return { band, word };
}

function rowOf(order, again) {
  const row = make("li", "row");
  const link = make("a", "old", row);
  link.href = orderPage(order.id);
  const food = make("span", "few", link);
  handful(order.items).slice(0, PIECES).forEach((id, k) => picture(`${id}-${1 + k}`, "", food));
  const says = make("span", "told", link);
  const head = make("span", "head", says);
  make("b", "code", head, order.code);
  if (order.status === "cancelled") make("span", "tag", head, STATUS.cancelled);
  make("span", "", says, namesOf(order.items));
  make("small", "", says, `${whenOf(order)} · ${moneyOf(order)}`);
  button("Pesan lagi", "pill quiet", row, () => again(order)).ariaLabel = `Pesan lagi isi ${order.code}`;
  return row;
}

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
  setWord(word, "PESANAN");
  const news = make("p", "news", main);
  news.role = "status";
  const list = make("div", "list", main);
  let bands = [];

  const fit = () => {
    fitWord(word, innerWidth < 800 ? 130 : innerHeight * 0.24);
    for (const { word } of bands) fitWord(word, innerWidth < 800 ? 96 : 110);
  };
  addEventListener("resize", fit, { signal });
  document.fonts.load('900 20px "Anybody"').then(fit);

  function again(order) {
    bag.add(order.items);
    on.go(BUNGKUS_PAGE);
  }

  let shown = null;
  function show() {
    const all = orders.all().flatMap((id) => (known.has(id) ? [{ ...known.get(id), id }] : []));
    const now = JSON.stringify([all, orders.all().length]);
    if (now === shown) return; // so that nothing moves under a finger
    shown = now;
    list.replaceChildren();
    const past = all.filter((order) => !isRunning(order));
    bands = all.filter(isRunning).map(bandOf);
    if (bands.length) make("section", "bands", list).append(...bands.map(({ band }) => band));
    if (past.length) {
      const old = make("section", "past", list);
      make("h2", "", old, "Yang sudah lewat");
      make("ul", "", old).append(...past.map((order) => rowOf(order, again)));
    }
    if (!orders.all().length) list.append(emptyOf());
    fit();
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

  on.tell({ title: "Pesananmu. gorengan.", tint: "#c9f20a" });
  every(ASK, () => !document.hidden && [...known.values()].some(isRunning) && refresh(), signal);
  document.addEventListener("visibilitychange", () => document.hidden || refresh(), { signal });
  addEventListener("pageshow", ({ persisted }) => persisted && refresh(), { signal });
  return { ready: refresh(), refresh };
}
