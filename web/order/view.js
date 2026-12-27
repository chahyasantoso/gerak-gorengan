// One order's page, /p/<id>. Whoever has the link sees the order; a seller who is logged in also gets buttons.
import { reducedMotion } from "/vendor/gerak.browser.js";
import { call, saidOf } from "../shared/api.js";
import { busy, button, make } from "../shared/dom.js";
import { keepFresh, oneAtATime } from "../shared/live.js";
import { BUNGKUS_PAGE } from "../over/paths.js";
import { bag } from "../shared/phone.js";
import { STATUS, stageOf } from "../shared/words.js";
import { createScene } from "./scene.js";
import { writeTicket } from "./ticket.js";

const status = (parent, className) => {
  const el = make("p", className, parent);
  el.role = "status";
  return el;
};

// Fills `page`, whose head is `top`. `on` and what is returned are those of ../over/mount.js; `signal` ends it all.
export function orderView({ page, top, id, on, signal }) {
  const demo = make("span", "tag", top, "Contoh");
  demo.hidden = true;
  const grounds = make("div", "grounds");
  page.prepend(grounds);
  const main = make("main", "", page);
  const word = make("h1", "word", main);
  word.tabIndex = -1;
  const picture = make("div", "scene bag", main);
  picture.ariaHidden = "true";
  const ticket = make("div", "ticket", main);
  const news = status(main, "news");
  const step = status(main, "unseen"); // for screen readers; everyone else sees it
  const scene = createScene({ word, scene: picture, grounds, onGround: (tint) => on.tell({ tint }), signal });

  let shown = null; // the order as it is on the page
  let seller = location.hash === "#dapur"; // in the demo anyone may look as the seller
  let expiry;
  let gone = false; // the server knows no such order
  signal.addEventListener("abort", () => clearTimeout(expiry));

  function show(order) {
    if (signal.aborted || JSON.stringify(order) === JSON.stringify(shown)) return;
    const first = !shown;
    const stage = stageOf(order);
    if (first || stage !== stageOf(shown)) {
      page.dataset.status = stage;
      on.tell({ title: `${order.code}: ${STATUS[stage]}. gorengan.` });
      scene.show(stage, order.items, first);
      if (first) news.textContent = "";
      else step.textContent = `${STATUS[stage]}.`;
    }
    shown = order;
    demo.hidden = order.desk !== "contoh";
    writeTicket(ticket, order, { act, choose, pay, payContoh, again, turn });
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

  const refresh = oneAtATime(async () => {
    try {
      show(await load());
    } catch (error) {
      if (!shown && !signal.aborted) lost(error);
    }
  });

  function lost(error) {
    if (page.dataset.status !== "lost") scene.show("lost", [], true);
    page.dataset.status = "lost";
    gone = error.reason === "unknown";
    news.textContent = gone ? "Pesanan ini tidak ada. Linknya keliru, atau pesanannya sudah lama." : saidOf(error);
    if (gone) return;
    const retry = button("Coba lagi", "pill", news, () => busy(retry, refresh));
  }

  async function change(path, body) {
    try {
      const answer = await call(path, body);
      news.textContent = "";
      return answer;
    } catch (error) {
      news.textContent = saidOf(error);
    } finally {
      const before = page.dataset.status;
      await refresh();
      if (page.dataset.status !== before) toTop();
    }
  }
  // What the visitor pressed is gone, and the news is the big word.
  function toTop() {
    word.focus({ preventScroll: true });
    page.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" });
  }
  const act = (action) => change(`/api/${shown.desk}/orders/${id}`, { action });
  const choose = (action) => change(`/api/orders/${id}`, { action });
  const pay = () => change(`/api/orders/${id}/pay`, {});
  const payContoh = (reference, amount) => change("/api/bayar-contoh", { reference, amount });

  // The same gorengan, back in the bag.
  function again() {
    bag.add(shown.items);
    on.go(BUNGKUS_PAGE);
  }

  function turn() {
    seller = !seller;
    history.replaceState(history.state, "", seller ? "#dapur" : location.pathname);
    refresh();
  }

  async function start() {
    await refresh();
    // On the real desk the login decides, so it is simply asked.
    if (shown?.desk === "dapur") {
      seller = true;
      await refresh();
    }
    if (!signal.aborted && !gone) keepFresh(`/api/orders/${id}/live`, refresh, signal);
  }
  return { ready: start(), refresh };
}
