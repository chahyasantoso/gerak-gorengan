// The menu at the top right of the pages. While the phone's newest order is under way, its button says how that stands.
import { button, make } from "./dom.js";
import { onRunning } from "./running.js";
import { STATUS, stageOf } from "./words.js";

const PAGES = [
  ["/", "Gorengan"],
  ["/bungkus", "Bungkus"],
  ["/pesanan", "Pesanan"],
];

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

  if (status)
    onRunning(([order]) => {
      word.textContent = order ? STATUS[stageOf(order)] : "Menu";
      knob.ariaLabel = order ? `Menu. Pesanan ${order.code}: ${STATUS[stageOf(order)]}` : null;
    });
  return nav;
}
