// The story's menu: three stripes at the top right that turn into an X, and a yellow sheet with huge words that drops in from the
// top. The page under it still scrolls, but takes no taps. When a word is chosen, a round color pushes the menu out and takes over (wipe.js).
// What moves is in nav.css, as transitions: they run beside the page's own work, and turn round halfway when somebody
// changes their mind. Bungkus and the order pages have no menu, only an X.
import { SHOP, SOCIALS } from "./content.js";
import { signOf } from "./hours.js";
import { MENU } from "./menu.js";
import { goBack, onBack, pushStep } from "./over/back.js";
import { HOME, ORDERS_PAGE } from "./over/paths.js";
import { button, make } from "./shared/dom.js";
import { onRunning } from "./shared/running.js";
import { stageOf, statusOf } from "./shared/words.js";

const LINKS = [
  ["/#ke-ambil", "Ambil"],
  [ORDERS_PAGE, "Pesanan"],
  ["/#ke-mampir", "Mampir"],
];
const SCROLLS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

// `on.cover(open)` is told when the menu lies over the page and when it goes, `on.open()` when it is opened. `on.choose(address)`
// is asked at once when something in it is chosen, and says false when the visitor is there already. Otherwise
// `travel(address, { push, gone })` brings them there: `push` is the sheet, `gone()` is called once it is out of sight and
// resolves when the browser's history is ready for the next step.
export function createNav(parent, { travel, on }) {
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
  const roll = make("div", "nav-roll", sheet); // scrolls when the window is too short for all of it

  const link = (className, into, href, text) => {
    const el = make("a", className, into);
    make("span", "", el, text);
    el.href = href;
    el.addEventListener("click", (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      follow(el, href);
    });
    return el;
  };
  const home = link("nav-mark", roll, HOME, "gorengan.");
  const list = make("ul", "", roll);
  const links = LINKS.map(([href, name]) => link("", make("li", "", list), href, name));
  const status = make("small", "", links[LINKS.findIndex(([href]) => href === ORDERS_PAGE)]);
  status.hidden = true;

  // The foot: whether the shop is open, where it stands, and its accounts.
  const foot = make("div", "nav-foot", roll);
  const shop = make("div", "", foot);
  const sign = make("p", "nav-sign", shop);
  const state = make("b", "", sign);
  const until = make("span", "", sign);
  make("p", "", shop, SHOP.address);
  const social = make("div", "nav-social", foot);
  for (const { name, url } of SOCIALS) Object.assign(make("a", "", social, name), { href: url, target: "_blank", rel: "noopener" });

  // --- opening and closing

  let open = false;
  let busy = false; // on the way back in the browser's history
  let going = false; // to what was chosen

  function set(to, held = to) {
    open = to;
    nav.classList.toggle("is-open", to);
    knob.ariaExpanded = String(to);
    name();
    on.cover(held);
    if (!to && sheet.contains(document.activeElement)) knob.focus({ preventScroll: true });
  }
  let waits = false; // an order that is not paid yet
  const name = () => (knob.ariaLabel = open ? "Tutup menu" : waits ? "Menu. Ada pesanan yang belum dibayar" : "Menu");

  function show() {
    if (busy || going) return;
    // The shop's name lines up with the stripes and the sheet ends beside them, wherever the page has them.
    const { top, height, right } = knob.getBoundingClientRect();
    nav.style.setProperty("--nav-y", `${top + height / 2}px`);
    nav.style.setProperty("--nav-beside", `${document.documentElement.clientWidth - right}px`);
    const is = signOf(MENU.shop.hours);
    foot.classList.toggle("is-shut", !is.open);
    state.textContent = is.word;
    until.textContent = is.line;
    roll.scrollTop = 0;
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

  // Until the visitor is there, the menu does not open again and the page stays out of reach.
  async function follow(link, href) {
    if (!open || busy) return;
    if (!on.choose(href)) return shut();
    going = true;
    link.classList.add("is-chosen");
    nav.classList.add("is-going");
    set(false, true);
    // Its step stays in the history until then, so that going back meanwhile does not leave the site.
    const gone = () => {
      nav.classList.replace("is-going", "is-covered");
      link.classList.remove("is-chosen");
      sheet.getAnimations().forEach((move) => move.cancel());
      return leave();
    };
    try {
      await travel(href, { push: sheet, gone });
    } finally {
      nav.classList.remove("is-covered");
      going = false;
      on.cover(false);
    }
  }

  // --- while it is open the keyboard stays here; on the way to what was chosen the page stands still

  const stops = [knob, home, ...links, ...social.children];
  addEventListener("keydown", (e) => {
    if (going && SCROLLS.has(e.key)) e.preventDefault();
    if (!open) return;
    if (e.key === "Escape") shut();
    else if (e.key === "Tab") {
      const [first, last] = [stops[0], stops.at(-1)];
      const [from, to] = e.shiftKey ? [first, last] : [last, first];
      if (document.activeElement !== from && stops.includes(document.activeElement)) return;
      e.preventDefault();
      to.focus();
    }
  });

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
  return { el: nav, knob, focus: () => knob.focus({ preventScroll: true }) };
}
