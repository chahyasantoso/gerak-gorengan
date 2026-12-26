// The menu, on the site and on the order pages: three stripes at the top right that turn into an X, and an almost full-screen
// yellow sheet with four huge words. What moves is in nav.css, as transitions: they run beside the page's own work, and turn
// round halfway when somebody changes their mind.
import { SHOP, SOCIALS } from "../content.js";
import { button, make } from "./dom.js";
import { onRunning } from "./running.js";
import { stageOf, statusOf } from "./words.js";

const HOME = "/";
const ORDERS = "/pesanan";
// Parts of the story have an address too: the page opens there (page.js).
const LINKS = [
  ["/#ke-ambil", "Ambil"],
  ["/bungkus", "Bungkus"],
  [ORDERS, "Pesanan"],
  ["/#ke-mampir", "Mampir"],
];
const SCROLLS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

// `behind` are the parts of the page that lie under the menu. `here` has what this page itself can show, by address: it is
// called while the sheet still covers the page, and may return a promise to wait for. `dot` marks the stripes while an order
// is not paid yet; the pages that show the order themselves leave it off.
export function createNav(parent, { behind, here = {}, dot = false }) {
  const nav = make("nav", "nav", parent);
  nav.ariaLabel = "Menu";
  const knob = button("", "nav-knob", nav, () => (open ? shut() : show()));
  for (let k = 0; k < 3; k++) make("i", "", knob);
  make("b", "nav-dot", knob);
  make("div", "nav-rest", nav).addEventListener("click", () => shut());
  const sheet = make("div", "nav-sheet", nav);
  sheet.id = "nav-sheet";
  knob.setAttribute("aria-controls", sheet.id);
  make("div", "nav-fall", sheet);

  const link = (className, into, href, text) => {
    const el = make("a", className, into);
    make("span", "", el, text);
    el.href = href;
    el.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      follow(href);
    });
    return el;
  };
  const home = link("nav-mark", sheet, HOME, "gorengan.");
  const list = make("ul", "", sheet);
  const links = LINKS.map(([href, name]) => link("", make("li", "", list), href, name));
  const status = make("small", "", links[2]);
  status.hidden = true;
  const foot = make("div", "nav-foot", sheet);
  const facts = make("p", "", foot, SHOP.hours);
  make("br", "", facts);
  facts.append(SHOP.address);
  const social = make("p", "", foot);
  for (const { name, account, url } of SOCIALS) {
    const el = make("a", "", social, name);
    Object.assign(el, { href: url, target: "_blank", rel: "noopener", ariaLabel: `${name} ${account}` });
  }

  // --- opening and closing

  let open = false;
  let returning = null; // on the way back in the browser's history: what is done once there
  let going = false; // to another part of this page, which the menu still covers
  let asked = false;

  function set(to) {
    open = to;
    nav.classList.toggle("is-open", to);
    nav.classList.remove("is-leaving");
    knob.ariaExpanded = String(to);
    name();
    for (const part of behind) part.inert = to;
    if (!to && sheet.contains(document.activeElement)) knob.focus({ preventScroll: true });
  }
  let waits = false; // an order that is not paid yet
  const name = () => (knob.ariaLabel = open ? "Tutup menu" : waits ? "Menu. Ada pesanan yang belum dibayar" : "Menu");

  function show() {
    if (returning) return;
    // Its X, the shop's name and the words line up with the stripes, wherever the page is scrolled to.
    const { top, height } = knob.getBoundingClientRect();
    nav.style.setProperty("--nav-y", `${top + height / 2}px`);
    for (const el of links) el.ariaCurrent = !el.hash && el.pathname === location.pathname ? "page" : null;
    if (!asked) ask();
    set(true);
    // The browser's back button closes it, and leaves the page's scroll as it is.
    if (history.state?.menu) return;
    history.scrollRestoration = "manual";
    history.pushState({ menu: true }, "");
    history.scrollRestoration = "auto";
  }
  // Takes the menu out of the history again, and then does `next`.
  function leave(next) {
    if (!history.state?.menu) return next();
    const once = () => {
      if (returning !== once) return;
      returning = null;
      next();
    };
    returning = once;
    history.back();
    setTimeout(once, 400); // some apps' own browsers never say that they went back
  }
  function shut() {
    if (!open) return;
    set(false);
    leave(() => {});
  }
  addEventListener("popstate", () => {
    history.scrollRestoration = "auto";
    if (returning) returning();
    else if (open && !going) set(false);
  });
  // The page was left with the menu open, and is come back to.
  addEventListener("pageshow", ({ persisted }) => persisted && open && set(false));

  function follow(href) {
    const act = here[href];
    if (act) {
      nav.classList.add("is-leaving"); // the words answer the tap at once
      leave(async () => {
        for (const part of behind) part.inert = false; // so that the page can take the keyboard
        going = true;
        await act();
        going = false;
        set(false);
      });
    } else if (new URL(href, location).href === location.href) shut();
    else location.replace(href); // in place of the menu, so that "back" leads to where it was opened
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

  function ask() {
    asked = true;
    onRunning((orders) => {
      const says = statusOf(orders);
      status.textContent = says;
      status.hidden = !says;
      waits = dot && orders.some((order) => stageOf(order) === "choosing");
      nav.classList.toggle("has-dot", waits);
      name();
    });
  }
  if (dot) ask();
  set(false);
  return nav;
}
