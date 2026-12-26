// The seller's dashboard. /dapur is the real one, behind a login; /contoh is the demo, open to all.
import { createDomWriter, createEngine, createFrameClock, kick, reducedMotion } from "/vendor/gerak.browser.js";
import { rupiah } from "/content.js";
import { actionButtons } from "/shared/actions.js";
import { call, saidOf } from "/shared/api.js";
import { cardOf, endedOf } from "/shared/card.js";
import { make } from "/shared/dom.js";
import { keepFresh, oneAtATime } from "/shared/live.js";
import { fitWord, setWord } from "/shared/word.js";
import { isRunning, labelOf, stageOf } from "/shared/words.js";
import { createBell } from "./bell.js";

const desk = location.pathname.split("/")[1];
const home = `/api/${desk}`;
const $ = (name) => document.getElementById(name);
const news = (text) => ($("news").textContent = text);

const engine = createEngine({ clock: createFrameClock(), writer: createDomWriter() });
const calm = reducedMotion();
const bell = createBell();
const letters = setWord($("word"), "PESANAN").map((node) => engine.element(node, { y: 0, rotate: 0 }));
const fit = () => fitWord($("word"), innerWidth < 800 ? 130 : innerHeight * 0.24);

// A new order drops onto the desk: its card lands and the word jumps.
function land(card) {
  if (calm) return;
  const now = engine.time().current;
  engine.element(card, { y: 0, rotate: 0 }).run(kick, { speed: { y: -500, rotate: 40 }, stiffness: 240, damping: 14 }, { at: now });
  letters.forEach((el, k) =>
    el.run(kick, { speed: { y: -380, rotate: k % 2 ? 60 : -60 }, stiffness: 250, damping: 12 }, { lane: `land-${now}`, at: now + 30 * k }),
  );
}

let certain = null; // the ids of the orders in the main list
const cards = new Map(); // by order: what it was made from, and its element

// Makes only the cards that changed, so that a button does not vanish under a finger.
function place(parent, list, build) {
  const els = list.map((order) => {
    const text = JSON.stringify(order);
    const known = cards.get(order.id);
    if (known?.text === text) return known.el;
    const el = build(order);
    actionButtons(order, el, (action) => change(order.id, action));
    const held = known?.el.contains(document.activeElement);
    known?.el.replaceWith(el);
    if (held) el.querySelector("button, a")?.focus();
    cards.set(order.id, { text, el });
    return el;
  });
  els.forEach((el, k) => parent.children[k] !== el && parent.insertBefore(el, parent.children[k] ?? null));
  while (parent.children.length > els.length) parent.lastChild.remove();
}

function show({ summary, orders: all }) {
  $("sums").replaceChildren();
  for (const [value, name] of [
    [summary.count, "pesanan hari ini"],
    [rupiah(summary.total), "total rupiah"],
    [summary.best ? labelOf(summary.best) : "Belum ada", "paling laku"],
  ]) {
    const div = make("div", "", $("sums"));
    make("dt", "", div, name);
    make("dd", "", div, value);
  }
  // An order is certain once it is paid, or will be paid at the cart. The others wait out of the way.
  const isUnsure = (order) => stageOf(order) === "choosing";
  const running = all.filter(isRunning).sort((a, b) => a.times.waiting - b.times.waiting);
  const open = running.filter((order) => !isUnsure(order));
  $("open").querySelector(".empty")?.remove();
  place($("open"), open, cardOf);
  if (!open.length) make("p", "empty", $("open"), "Belum ada pesanan. Wajannya masih sepi.");
  const unsure = running.filter(isUnsure);
  place($("unsure"), unsure, cardOf);
  $("unsure-box").hidden = !unsure.length;
  $("unsure-count").textContent = unsure.length;
  const past = all.filter((order) => !isRunning(order)).sort((a, b) => b.times.waiting - a.times.waiting);
  place($("ended"), past, endedOf);
  $("past").hidden = !past.length;

  const waiting = open.filter(({ status }) => status === "waiting").length;
  document.title = `${waiting ? `(${waiting}) ` : ""}Pesanan. gorengan.`;
  const fresh = certain ? open.filter(({ id }) => !certain.has(id)) : [];
  certain = new Set(open.map(({ id }) => id));
  if (!fresh.length) return;
  news(`Pesanan baru: ${fresh.map(({ code }) => code).join(", ")}.`);
  fresh.forEach(({ id }) => land(cards.get(id).el));
  bell.ring();
}

const refresh = oneAtATime(async () => {
  try {
    show(await call(`${home}/orders`));
  } catch (error) {
    // Logged out meanwhile: loading the page again leads to the login.
    news(error.reason === "forbidden" ? "Kamu sudah keluar. Muat ulang halaman ini untuk masuk lagi." : saidOf(error));
  }
});

async function change(id, action) {
  try {
    await call(`${home}/orders/${id}`, { action });
    news("");
  } catch (error) {
    news(saidOf(error));
  }
  await refresh();
}

$("demo").hidden = desk !== "contoh";
$("bell").addEventListener("click", ({ currentTarget }) => {
  currentTarget.textContent = bell.toggle() ? "Matikan bunyi" : "Nyalakan bunyi";
});
addEventListener("resize", fit);
document.fonts.load('900 20px "Anybody"').then(fit);
fit();
await refresh();
keepFresh(`${home}/live`, refresh);
