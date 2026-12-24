// The seller's dashboard. /dapur is the real one, behind a login; /contoh is the demo, open to all.
import { createDomWriter, createEngine, createFrameClock, kick, reducedMotion } from "/vendor/gerak.browser.js";
import { rupiah } from "/content.js";
import { call, saidOf } from "/shared/api.js";
import { busy, make } from "/shared/dom.js";
import { keepFresh } from "/shared/live.js";
import { fitWord, setWord } from "/shared/word.js";
import { labelOf } from "/shared/words.js";
import { cardOf, endedOf } from "./card.js";

const desk = location.pathname.split("/")[1];
const home = `/api/${desk}`;
const $ = (name) => document.getElementById(name);
const news = (text) => ($("news").textContent = text);

const engine = createEngine({ clock: createFrameClock(), writer: createDomWriter() });
const calm = reducedMotion();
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

let orders = null;
const cards = new Map(); // by order: what it was made from, and its element

// Makes only the cards that changed, so that a button does not vanish under a finger.
function place(parent, list, build) {
  const els = list.map((order) => {
    const text = JSON.stringify(order);
    const known = cards.get(order.id);
    if (known?.text === text) return known.el;
    const el = build(order, (action) => change(order.id, action));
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
  const before = orders && new Set(orders.map(({ id }) => id));
  orders = all;
  const ended = (order) => ["done", "cancelled"].includes(order.status);
  const open = all.filter((order) => !ended(order)).sort((a, b) => a.times.waiting - b.times.waiting);
  $("open").querySelector(".empty")?.remove();
  place($("open"), open, cardOf);
  if (!open.length) make("p", "empty", $("open"), "Belum ada pesanan. Wajannya masih sepi.");
  const past = all.filter(ended).sort((a, b) => b.times.waiting - a.times.waiting);
  place($("ended"), past, endedOf);
  $("past").hidden = !past.length;

  const waiting = open.filter(({ status }) => status === "waiting").length;
  document.title = `${waiting ? `(${waiting}) ` : ""}Pesanan. gorengan.`;
  $("arrive").disabled = !waiting;
  const fresh = before ? open.filter(({ id }) => !before.has(id)) : [];
  if (fresh.length) news(`Pesanan baru: ${fresh.map(({ code }) => code).join(", ")}.`);
  fresh.forEach(({ id }) => land(cards.get(id).el));
}

let round = 0;
async function refresh() {
  const mine = ++round;
  try {
    const answer = await call(`${home}/orders`);
    if (mine === round) show(answer); // an older answer may come later
  } catch (error) {
    // Logged out meanwhile: loading the page again leads to the login.
    news(error.reason === "forbidden" ? "Kamu sudah keluar. Muat ulang halaman ini untuk masuk lagi." : saidOf(error));
  }
}

async function change(id, action) {
  try {
    await call(`${home}/orders/${id}`, { action });
    news("");
  } catch (error) {
    news(saidOf(error));
  }
  await refresh();
}

if (desk === "contoh") {
  $("demo").hidden = false;
  $("arrive").hidden = false;
  // Imitates the customer's message arriving in WhatsApp, which would confirm the order by itself.
  $("arrive").addEventListener("click", (e) =>
    busy(e.currentTarget, async () => {
      const newest = orders.filter(({ status }) => status === "waiting").sort((a, b) => b.times.waiting - a.times.waiting)[0];
      if (!newest) return;
      await change(newest.id, "accept");
      news(`Pesan WhatsApp dari ${newest.code} masuk, pesanannya diterima.`);
    }),
  );
}
addEventListener("resize", fit);
document.fonts.load('900 20px "Anybody"').then(fit);
fit();
await refresh();
keepFresh(`${home}/live`, refresh);
