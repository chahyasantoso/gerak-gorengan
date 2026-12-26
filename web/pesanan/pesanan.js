// "Pesanan": the orders that were made on this phone. The phone knows which, the server knows how they stand.
import { call, saidOf } from "/shared/api.js";
import { cardOf, endedOf } from "/shared/card.js";
import { button, make } from "/shared/dom.js";
import { oneAtATime } from "/shared/live.js";
import { createNav } from "/shared/nav.js";
import { bag, orders } from "/shared/phone.js";
import { fitWord, setWord } from "/shared/word.js";
import { isRunning, stageOf } from "/shared/words.js";

const ASK = 10_000;
const $ = (name) => document.getElementById(name);
const known = new Map(); // by id, as the server last told it

function openCard(order) {
  const card = cardOf(order);
  const choosing = stageOf(order) === "choosing";
  const link = make("a", choosing ? "pill" : "pill quiet", card, choosing ? "Pilih cara bayar" : "Lihat pesanan");
  link.href = `/p/${order.id}`;
  return card;
}
function pastLine(order) {
  const line = endedOf(order);
  button("Pesan lagi", "plain", line, () => {
    bag.add(order.items);
    location.assign("/bungkus");
  });
  return line;
}

let shown = "";
function show() {
  const all = orders.all().flatMap((id) => (known.has(id) ? [{ ...known.get(id), id }] : []));
  const now = JSON.stringify(all);
  if (now === shown) return; // so that nothing moves under a finger
  shown = now;
  const past = all.filter((order) => !isRunning(order));
  $("open").replaceChildren(...all.filter(isRunning).map(openCard));
  $("ended").replaceChildren(...past.map(pastLine));
  $("past").hidden = !past.length;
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
  show();
  $("none").hidden = orders.all().length > 0;
  $("news").textContent = said;
});

setWord($("word"), "PESANAN");
const fit = () => fitWord($("word"), innerWidth < 800 ? 130 : innerHeight * 0.24);
addEventListener("resize", fit);
document.fonts.load('900 20px "Anybody"').then(fit);
fit();
createNav(document.querySelector(".top"), { behind: document.querySelectorAll("main, .mark") });
await refresh();
setInterval(() => !document.hidden && [...known.values()].some(isRunning) && refresh(), ASK);
document.addEventListener("visibilitychange", () => document.hidden || refresh());
addEventListener("pageshow", ({ persisted }) => persisted && refresh());
