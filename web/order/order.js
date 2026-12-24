// One order's page, /p/<id>. Whoever has the link sees the order; a seller who is logged in also gets buttons.
import { call, saidOf } from "/shared/api.js";
import { keepFresh } from "/shared/live.js";
import { STATUS } from "/shared/words.js";
import { createScene } from "./scene.js";
import { writeTicket } from "./ticket.js";

const id = location.pathname.split("/").pop();
const $ = (name) => document.getElementById(name);
const scene = createScene({ word: $("word"), scene: $("scene"), grounds: $("grounds") });

let shown = null; // the order as it is on the page
let seller = location.hash === "#dapur"; // in the demo anyone may look as the seller
let expiry;

const news = (text) => ($("news").textContent = text);

function show(order) {
  const same = JSON.stringify(order) === JSON.stringify(shown);
  if (same) return;
  const first = !shown;
  if (order.status !== shown?.status) {
    document.body.dataset.status = order.status;
    document.title = `${order.code}: ${STATUS[order.status]}. gorengan.`;
    scene.show(order.status, order.items, first);
    if (first) news("");
    else $("step").textContent = `${STATUS[order.status]}.`; // for screen readers; everyone else sees it
  }
  shown = order;
  $("demo").hidden = order.desk !== "contoh";
  writeTicket($("ticket"), order, { act, pay, payContoh, turn });
  // Once the code to pay has run out, the page asks for how things stand.
  clearTimeout(expiry);
  if (order.payment) expiry = setTimeout(refresh, Math.max(1_000, order.payment.expiresAt - Date.now() + 1_000));
}

// Asks as the seller where that may be, otherwise as the customer.
async function load() {
  if (seller) {
    try {
      return await call(`/api/${shown?.desk ?? "contoh"}/orders/${id}`);
    } catch (error) {
      if (error.reason === "offline" || error.reason === "busy") throw error;
      seller = false;
    }
  }
  return call(`/api/orders/${id}`);
}

let round = 0;
async function refresh() {
  const mine = ++round;
  try {
    const order = await load();
    if (mine === round) show(order); // an older answer may come later
  } catch (error) {
    if (!shown) lost(error);
  }
}

function lost(error) {
  if (document.body.dataset.status !== "lost") scene.show("lost", [], true);
  document.body.dataset.status = "lost";
  news(error.reason === "unknown" ? "Pesanan ini belum sampai atau linknya keliru. Tanya penjual lewat WhatsApp, ya." : saidOf(error));
}

async function change(path, body) {
  try {
    const answer = await call(path, body);
    news("");
    return answer;
  } catch (error) {
    news(saidOf(error));
  } finally {
    await refresh();
  }
}
const act = (action) => change(`/api/${shown.desk}/orders/${id}`, { action });
const pay = () => change(`/api/orders/${id}/pay`, {});
const payContoh = (reference, amount) => change("/api/bayar-contoh", { reference, amount });

function turn() {
  seller = !seller;
  history.replaceState(null, "", seller ? "#dapur" : location.pathname);
  refresh();
}

await refresh();
// On the real desk the login decides, so it is simply asked.
if (shown?.desk === "dapur") {
  seller = true;
  await refresh();
}
keepFresh(`/api/orders/${id}/live`, refresh);
