// The order pages over the page that is open: each slides in from the right over the whole window, and out again, as Bungkus
// does. The page below stays as it was. Styles: sheets.css.
import { make } from "../shared/dom.js";

const IN = 700; // ms
const OUT = 460;
const PATIENCE = 700; // ms that a sheet waits to have something to show
const EASE_IN = "cubic-bezier(0.3, 0, 0.1, 1)";
const EASE_OUT = "cubic-bezier(0.6, 0, 0.7, 0.4)";
const AWAY = "translateX(calc(100% + var(--round)))";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const load = () => import("./mount.js");

// `on.leave` and `on.go` are those of the stack. `on.cover(true)` is called once the top sheet hides all below it, and
// `on.cover(false)` before the last one leaves. `calm` leaves the sliding out.
export function createSheets(parent, { calm, on }) {
  const room = make("div", "sheets", parent);
  const own = { title: document.title, tint: document.querySelector("meta[name=theme-color]").content }; // of the page itself
  let sheets = [];

  // What the browser shows of the page: that of the top sheet, or else of the page itself.
  function tell() {
    const { title, tint } = sheets.at(-1)?.says ?? own;
    document.title = title;
    document.querySelector("meta[name=theme-color]").content = tint;
    document.documentElement.style.setProperty("--sheet-tint", tint);
  }

  async function slide(sheet, open, ms) {
    if (!ms) return;
    const way = (from, to) => (open ? [from, to] : [to, from]);
    const how = { duration: ms, easing: open ? EASE_IN : EASE_OUT, fill: "forwards" };
    const move = sheet.el.animate({ transform: way(AWAY, "none") }, how);
    sheet.edge.animate({ transform: way("none", "scaleX(0)") }, how);
    await move.finished.catch(() => {});
    if (open) move.cancel(); // so that it stands in the window itself again
  }

  function open(path) {
    const el = make("section", "sheet", room);
    const edge = make("div", "sheet-edge", el);
    const host = make("div", "sheet-page", make("div", "sheet-room", el));
    const sheet = { path, el, edge, says: { ...own }, view: null };
    sheet.ready = load().then(({ mount }) => {
      if (!sheets.includes(sheet)) return;
      sheet.view = mount(host, path, {
        ...on,
        tell(says) {
          Object.assign(sheet.says, says);
          el.ariaLabel = sheet.says.title;
          if (says.tint) el.style.setProperty("--tint", says.tint);
          if (sheet === sheets.at(-1)) tell();
        },
      });
      return sheet.view.ready;
    });
    return sheet;
  }

  async function enter(sheet, ms) {
    sheet.el.classList.add("is-waiting");
    await Promise.race([sheet.ready.catch(() => {}), wait(PATIENCE)]);
    sheet.el.classList.remove("is-waiting");
    if (!sheets.includes(sheet)) return;
    await slide(sheet, true, ms);
    if (sheet !== sheets.at(-1)) return;
    sheet.view?.focus();
    on.cover(true);
  }
  async function exit(sheet, ms) {
    sheet.view?.close();
    sheet.el.inert = true;
    await slide(sheet, false, ms);
    sheet.el.remove();
  }

  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || !sheets.length) return;
    e.preventDefault(); // what lies below does not close too
    on.leave();
  });

  return {
    any: () => sheets.length > 0,
    // The page below has another title or color now.
    tellOwn(says) {
      Object.assign(own, says);
      tell();
    },
    // Resolves when the top one can be seen.
    ready: () => Promise.race([sheets.at(-1)?.ready.catch(() => {}), wait(PATIENCE)]),
    // Fetches what the pages are made of, before one is asked for.
    warm: () => load().catch(() => {}),
    // Puts these pages over the page, the last one on top. Resolves when all stands still.
    async set(paths, ms) {
      const old = sheets;
      const kept = old.filter(({ path }) => paths.includes(path));
      const gone = old.filter((sheet) => !kept.includes(sheet));
      const fresh = paths.filter((path) => !kept.some((sheet) => sheet.path === path));
      sheets = kept;
      const added = fresh.map((path) => {
        const sheet = open(path);
        sheets.push(sheet);
        return sheet;
      });
      const top = sheets.at(-1);
      sheets.forEach((sheet) => (sheet.el.inert = sheet !== top));
      document.documentElement.classList.toggle("has-sheet", sheets.length > 0);
      if (!top && old.length) on.cover(false);
      tell();
      if (top && !fresh.length && gone.length) {
        top.view?.refresh();
        top.view?.focus();
      }
      // Only what is on top is seen to move.
      const time = (sheet, own) => (calm ? 0 : sheet === (added.at(-1) ?? old.at(-1)) ? (ms ?? own) : 0);
      await Promise.all([...added.map((sheet) => enter(sheet, time(sheet, IN))), ...gone.map((sheet) => exit(sheet, time(sheet, OUT)))]);
    },
  };
}
