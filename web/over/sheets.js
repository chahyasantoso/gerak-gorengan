// The order pages over the page that is open: each slides in from the right over the whole window and pushes what is there out to
// the left. Closing, both go back the same way. Styles: sheets.css.
import { make } from "../shared/dom.js";
import { makeFrame } from "./frame.js";

const IN = 700; // ms
const OUT = 460;
const PATIENCE = 250; // ms that a sheet waits to have something to show; after that it comes and says what it waits for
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
  let early = null; // a sheet that is made before it is asked for
  let leaving = Promise.resolve(); // done once the last sheet that was closed is gone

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
    const frame = makeFrame(make("div", "sheet-room", el), on.leave);
    const sheet = { path, el, edge, frame, says: { ...own }, view: null };
    const arrived = new Promise((resolve) => (sheet.arrive = resolve));
    sheet.ready = load().then(({ mount }) => {
      if (!sheets.includes(sheet) && sheet !== early) return;
      sheet.view = mount(frame.host, path, {
        ...on,
        tell(says) {
          Object.assign(sheet.says, says);
          el.ariaLabel = sheet.says.title;
          if (says.tint) el.style.setProperty("--tint", says.tint);
          if (sheet === sheets.at(-1)) tell();
        },
        arrived,
      });
      return sheet.view.ready;
    });
    frame.until(sheet.ready);
    return sheet;
  }
  function drop(sheet) {
    sheet.view?.close();
    sheet.el.remove();
  }
  // The sheet for `path`: the one that was prepared, or else a new one.
  function take(path) {
    const sheet = early?.path === path ? early : open(path);
    if (sheet === early) early = null;
    sheet.el.classList.remove("is-early");
    return sheet;
  }

  // Comes in once whatever was still on its way out (`before`) is gone.
  async function enter(sheet, ms, pushed, before) {
    const { el, frame } = sheet;
    el.classList.add("is-waiting");
    frame.host.inert = true; // a second tap on what opened it must not press what comes under the finger
    await Promise.all([before, Promise.race([sheet.ready.catch(() => {}), wait(PATIENCE)])]);
    if (!sheets.includes(sheet)) return;
    el.classList.remove("is-waiting");
    await slide(sheet, true, ms, pushed);
    frame.host.inert = false;
    if (sheet !== sheets.at(-1)) return;
    frame.focus();
    on.cover(true);
  }
  async function exit(sheet, ms, pushed) {
    sheet.view?.close();
    sheet.el.inert = true;
    if (!sheet.el.classList.contains("is-waiting")) await slide(sheet, false, ms, pushed);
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
    // Fetches what the pages are made of, before one is asked for.
    warm: () => load().catch(() => {}),
    // Makes the page at `path` out of sight, so that it is there when the way to it is free. Unless it is opened next, it goes.
    prepare(path) {
      if (early) drop(early);
      early = open(path);
      early.el.classList.add("is-early");
      early.el.inert = true;
    },
    // The top one did not slide in but was uncovered: what is in it may come up now.
    arrive: () => sheets.at(-1)?.arrive(),
    // Puts these pages over the page, the last one on top. Resolves when all stands still.
    async set(paths, ms) {
      const old = sheets;
      const kept = old.filter(({ path }) => paths.includes(path));
      const gone = old.filter((sheet) => !kept.includes(sheet));
      const fresh = paths.filter((path) => !kept.some((sheet) => sheet.path === path));
      sheets = kept;
      const added = fresh.map((path) => {
        const sheet = take(path);
        sheets.push(sheet);
        return sheet;
      });
      if (early) drop(early);
      early = null;
      const top = sheets.at(-1);
      sheets.forEach((sheet) => (sheet.el.inert = sheet !== top));
      document.documentElement.classList.toggle("has-sheet", sheets.length > 0);
      if (!top && old.length) on.cover(false);
      tell();
      if (top && !fresh.length && gone.length) {
        top.view?.refresh();
        top.frame.focus();
      }
      // Only what is on top is seen to move, and what was or will be in sight beside it.
      const beside = added.length ? old.at(-1) : top;
      const pushed = beside ? [beside.el] : below();
      const time = (sheet, own) => (calm ? 0 : sheet === (added.at(-1) ?? old.at(-1)) ? (ms ?? own) : 0);
      const before = leaving;
      const left = Promise.all(gone.map((sheet) => exit(sheet, time(sheet, OUT), pushed)));
      if (gone.length) leaving = left;
      await Promise.all([left, ...added.map((sheet) => enter(sheet, time(sheet, IN), pushed, before))]);
    },
  };
}
