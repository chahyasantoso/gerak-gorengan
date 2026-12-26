// The story's menu: three stripes at the top right that turn into an X, and a yellow sheet with huge words that comes from the
// right and pushes the page to the left.
// What moves is in nav.css, as transitions: they run beside the page's own work, and turn round halfway when somebody
// changes their mind. Bungkus and the order pages have no menu, only an X.
import { SHOP, SOCIALS } from "./content.js";
import { signOf } from "./hours.js";
import { MENU } from "./menu.js";
import { goBack, onBack, pushStep } from "./over/back.js";
import { HOME, ORDERS_PAGE, isSheet } from "./over/paths.js";
import { button, make } from "./shared/dom.js";
import { onRunning } from "./shared/running.js";
import { stageOf, statusOf } from "./shared/words.js";

const LINKS = [
  ["/#ke-ambil", "Ambil"],
  [ORDERS_PAGE, "Pesanan"],
  ["/#ke-mampir", "Mampir"],
];
const SCROLLS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

// `goes` has what each address does, HOME too: the menu closes once the promise it returns is kept. An order page pushes the menu
// away, and it closes under it; for a place on the story the menu goes back to the right. `on.cover(open)` is told when the menu lies over the page and when it is gone, `on.open()` when it is opened.
export function createNav(parent, { goes, on }) {
  const nav = make("nav", "nav", parent);
  nav.ariaLabel = "Menu";
  const knob = button("", "nav-knob", nav, () => (open ? shut() : show()));
  for (let k = 0; k < 3; k++) make("i", "", knob);
  make("b", "nav-dot", knob); // an order is not paid yet
  make("div", "nav-rest", nav).addEventListener("click", () => shut());
  const sheet = make("div", "nav-sheet", nav);
  sheet.id = "nav-sheet";
  knob.setAttribute("aria-controls", sheet.id);
  make("div", "nav-field", sheet);

  const link = (className, into, href, text) => {
    const el = make("a", className, into);
    make("span", "", el, text);
    el.href = href;
    el.addEventListener("click", (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      follow(href);
    });
    return el;
  };
  const home = link("nav-mark", sheet, HOME, "gorengan.");
  const list = make("ul", "", sheet);
  const links = LINKS.map(([href, name]) => link("", make("li", "", list), href, name));
  const status = make("small", "", links[LINKS.findIndex(([href]) => href === ORDERS_PAGE)]);
  status.hidden = true;

  // The foot: whether the shop is open, where it stands, and its accounts.
  const foot = make("div", "nav-foot", sheet);
  const sign = make("p", "nav-sign", foot);
  const state = make("b", "", sign);
  const until = make("span", "", sign);
  make("p", "", foot, SHOP.address);
  const social = make("div", "nav-social", foot);
  for (const { name, url } of SOCIALS) Object.assign(make("a", "", social, name), { href: url, target: "_blank", rel: "noopener" });

  // --- opening and closing

  let open = false;
  let busy = false; // on the way back in the browser's history, or to another part of the page, which the menu still covers

  function set(to) {
    open = to;
    nav.classList.toggle("is-open", to);
    nav.classList.remove("is-leaving", "is-under");
    parent.classList.toggle("has-menu", to); // the page makes room
    knob.ariaExpanded = String(to);
    name();
    on.cover(to);
    if (!to && sheet.contains(document.activeElement)) knob.focus({ preventScroll: true });
  }
  let waits = false; // an order that is not paid yet
  const name = () => (knob.ariaLabel = open ? "Tutup menu" : waits ? "Menu. Ada pesanan yang belum dibayar" : "Menu");

  function show() {
    if (busy) return;
    // The shop's name lines up with the stripes, wherever the page is scrolled to.
    const { top, height } = knob.getBoundingClientRect();
    nav.style.setProperty("--nav-y", `${top + height / 2}px`);
    const is = signOf(MENU.shop.hours);
    foot.classList.toggle("is-shut", !is.open);
    state.textContent = is.word;
    until.textContent = is.line;
    set(true);
    on.open();
    // The browser's back button closes it, and leaves the page's scroll as it is.
    if (!history.state?.menu) pushStep({ menu: true });
  }
  // Takes the menu out of the history again.
  async function leave() {
    if (!history.state?.menu) return;
    busy = true;
    await goBack();
    busy = false;
  }
  function shut() {
    if (!open || busy) return;
    set(false);
    leave();
  }
  onBack(() => open && set(false));
  // The page was left with the menu open, and is come back to.
  addEventListener("pageshow", ({ persisted }) => persisted && open && set(false));

  async function follow(href) {
    if (busy) return;
    nav.classList.add(isSheet(href) ? "is-under" : "is-leaving");
    await leave();
    on.cover(false); // so that the page can take the keyboard
    busy = true;
    await goes[href]();
    busy = false;
    set(false);
  }

  // --- while it is open the page stands still, and the keyboard stays here

  const stops = [knob, home, ...links, ...social.children];
  addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.key === "Escape") shut();
    else if (e.key === "Tab") {
      const [first, last] = [stops[0], stops.at(-1)];
      const [from, to] = e.shiftKey ? [first, last] : [last, first];
      if (document.activeElement !== from && stops.includes(document.activeElement)) return;
      e.preventDefault();
      to.focus();
    } else if (SCROLLS.has(e.key) && !(e.key === " " && e.target.closest?.("button"))) e.preventDefault();
  });
  addEventListener("wheel", (e) => open && !e.ctrlKey && e.preventDefault(), { passive: false });

  // --- the orders of this phone

  onRunning((orders) => {
    const says = statusOf(orders);
    status.textContent = says;
    status.hidden = !says;
    waits = orders.some((order) => stageOf(order) === "choosing");
    nav.classList.toggle("has-dot", waits);
    name();
  });
  set(false);
  // `parts` are what an order page pushes away together with the story.
  return { el: nav, parts: [knob, sheet], focus: () => knob.focus({ preventScroll: true }) };
}
