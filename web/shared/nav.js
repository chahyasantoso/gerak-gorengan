// The menu at the top right of the pages. While the phone's newest order is under way, its button says how that stands.
import { call } from "./api.js";
import { button, make } from "./dom.js";
import { orders } from "./phone.js";
import { STATUS, isRunning, stageOf } from "./words.js";

const PAGES = [
  ["/", "Gorengan"],
  ["/bungkus", "Bungkus"],
  ["/pesanan", "Pesanan"],
];
const ASK = 15_000;

// `status` is off on the pages that show the order themselves.
export function createNav(parent, { status = true } = {}) {
  const nav = make("nav", "nav", parent);
  nav.ariaLabel = "Menu";
  const list = make("div", "nav-list");
  list.popover = "auto";
  for (const [href, name] of PAGES) {
    const link = make("a", "", list, name);
    link.href = href;
    link.addEventListener("click", () => list.hidePopover());
  }
  const knob = button("", "nav-knob", nav, () => {});
  const word = make("span", "", knob, "Menu");
  nav.append(list);
  knob.popoverTargetElement = list;
  // It hangs from the button, wherever the page is scrolled to.
  list.addEventListener("beforetoggle", () => {
    const { bottom, right } = knob.getBoundingClientRect();
    list.style.top = `${bottom + 6}px`;
    list.style.right = `${document.documentElement.clientWidth - right}px`;
    for (const link of list.children) link.ariaCurrent = link.pathname === location.pathname ? "page" : null;
  });

  let running = false;
  async function tell() {
    const [newest] = orders.all();
    let order = null;
    try {
      order = newest ? await call(`/api/orders/${newest}`) : null;
    } catch (error) {
      if (error.reason !== "unknown") return; // no signal: what it said may still be so
      orders.drop(newest);
    }
    running = order !== null && isRunning(order);
    word.textContent = running ? STATUS[stageOf(order)] : "Menu";
    knob.ariaLabel = running ? `Menu. Pesanan ${order.code}: ${STATUS[stageOf(order)]}` : null;
  }
  if (status) {
    tell();
    setInterval(() => running && !document.hidden && tell(), ASK);
    document.addEventListener("visibilitychange", () => document.hidden || tell());
    addEventListener("pageshow", ({ persisted }) => persisted && tell());
  }
  return nav;
}
