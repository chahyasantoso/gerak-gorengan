// The order pages over the page that is open: each slides in from the right over the whole window and pushes what is there out to
// the left. Closing, both go back the same way. Styles: sheets.css.
import { make } from "../shared/dom.js";

const IN = 700; // ms
const OUT = 460;
const PATIENCE = 700; // ms that a sheet waits to have something to show
const EASE_IN = "cubic-bezier(0.3, 0, 0.1, 1)";
const EASE_OUT = "cubic-bezier(0.6, 0, 0.7, 0.4)";

const xOf = (el) => parseFloat(getComputedStyle(el).translate) || 0; // px; "none" is 0
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const load = () => import("./mount.js");

// `on.leave` and `on.go` are those of the stack. `on.cover(true)` is called once the top sheet hides all below it, and
// `on.cover(false)` before the last one leaves. `below()` has the parts of the page itself that are pushed. `calm` leaves the
// sliding out.
export function createSheets(parent, { calm, below = () => [], on }) {
  const room = make("div", "sheets", parent);
  const own = { title: document.title, tint: document.querySelector("meta[name=theme-color]").content }; // of the page itself
  let sheets = [];
  let still = Promise.resolve(); // kept when the last move is over

  // What the browser shows of the page: that of the top sheet, or else of the page itself.
  function tell() {
    const { title, tint } = sheets.at(-1)?.says ?? own;
    document.title = title;
    document.querySelector("meta[name=theme-color]").content = tint;
    document.documentElement.style.setProperty("--sheet-tint", tint);
  }

  // Moves a sheet in or out, and `pushed`, the elements to its left, by just as much. Only `translate` moves, so that these keep
  // their own `transform`. A sheet that is still on its way in turns round where it is.
  async function slide(sheet, open, ms, pushed) {
    if (!ms) return;
    const wide = sheet.el.offsetWidth;
    const at = open ? wide : xOf(sheet.el);
    const how = { duration: ms, easing: open ? EASE_IN : EASE_OUT };
    const move = (el, from, to) => el.animate({ translate: [`${from}px`, `${to}px`] }, how);
    const main = move(sheet.el, at, open ? 0 : wide);
    for (const el of pushed) {
      const own = open ? xOf(el) : 0;
      if (open) move(el, own, own - wide);
      else move(el, at - wide, own);
    }
    // The round edge swells on the way and is flat at both ends, so that no gap opens to what it pushes.
    sheet.edge.animate({ transform: ["scaleX(0)", "none", "scaleX(0)"], offset: [0, 0.45, 1] }, { duration: ms });
    await main.finished.catch(() => {});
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

  async function enter(sheet, ms, pushed) {
    sheet.el.classList.add("is-waiting");
    await Promise.race([sheet.ready.catch(() => {}), wait(PATIENCE)]);
    sheet.el.classList.remove("is-waiting");
    if (!sheets.includes(sheet)) return;
    await slide(sheet, true, ms, pushed);
    if (sheet !== sheets.at(-1)) return;
    sheet.view?.focus();
    on.cover(true);
  }
  async function exit(sheet, ms, pushed) {
    sheet.view?.close();
    sheet.el.inert = true;
    await slide(sheet, false, ms, pushed);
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
    still: () => still,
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
      // Only what is on top is seen to move, and what was or will be in sight beside it.
      const beside = added.length ? old.at(-1) : top;
      const pushed = beside ? [beside.el] : below();
      const time = (sheet, own) => (calm ? 0 : sheet === (added.at(-1) ?? old.at(-1)) ? (ms ?? own) : 0);
      still = Promise.all([
        ...added.map((sheet) => enter(sheet, time(sheet, IN), pushed)),
        ...gone.map((sheet) => exit(sheet, time(sheet, OUT), pushed)),
      ]);
      await still;
    },
  };
}
