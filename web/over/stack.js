// What lies over a page, from the lowest to the top one, as a list of addresses: ["/bungkus", "/p/..."]. This keeps the list, the
// address and the browser's back button in step: "back" and a page's X both take the top one away, and nothing is loaded anew.
// Each step in the history remembers its list (`over`), the page it lies over (`base`), and how many of our own steps lie before
// it (`depth`).
import { goBack, onBack, pushStep } from "./back.js";

const same = (a, b) => a.length === b.length && a.every((path, k) => path === b[k]);

// What lies over the page `base` at a step in the history, by its address and by what it remembers (`state`). null: this page
// cannot show it, as when it was loaded again in the middle and the step belongs to what lay below it.
export function listAt({ pathname, state }, { base, first, shows }) {
  if (state?.base === base && state.over.every(shows) && (state.over.at(-1) ?? base) === pathname) return state.over;
  if (pathname === base) return [];
  return pathname === first ? [first] : null;
}

// `shows(path)`: can the page at this address lie over this one? `first` is the one that has nothing below it, and that this
// document is also loaded for. `show(over, ms)` puts the list on the screen, in `ms`, or in its own time when there is none.
export function createStack({ base, shows, first = null, show }) {
  // A copy of the site in a folder has other addresses: there they are left alone.
  const named = [base, first].includes(location.pathname);
  const addressOf = (list) => (named ? (list.at(-1) ?? base) : undefined);
  const read = () =>
    named ? listAt({ pathname: location.pathname, state: history.state }, { base, first, shows }) : (history.state?.over ?? []);
  let over = [];
  let busy = false; // on the way back

  function set(list, ms) {
    if (same(list, over)) return;
    over = list;
    show(over, ms);
  }
  // Goes `back` that many of our own steps, as far as there are, and makes the step there say `list`.
  async function change(list, { back = 0, ms } = {}) {
    if (busy) return;
    set(list, ms);
    const depth = history.state?.depth ?? 0;
    const steps = Math.min(back, depth);
    if (steps) {
      busy = true;
      await goBack(steps);
      busy = false;
    }
    const there = read();
    if (!there) return location.reload();
    if (same(there, list)) return;
    const state = { base, over: list, depth: depth - steps };
    if (list.length > there.length) pushStep({ ...state, depth: state.depth + 1 }, addressOf(list));
    else history.replaceState(state, "", addressOf(list));
  }

  onBack(() => {
    const list = read();
    if (list) set(list);
    else location.reload();
  });

  const open = (path, ms) => change(over.includes(path) ? over : [...over, path], { ms });
  const only = (list) => change(list, { back: over.length });
  return {
    // Whoever comes by the address of what lies over the page finds it open.
    start: () => set(read() ?? [], 0),
    top: () => over.at(-1) ?? null,
    open,
    close: (ms) => change(over.slice(0, -1), { back: 1, ms }),
    // Where a link inside one of them leads.
    go(path) {
      if (path === base) return only([]);
      if (!shows(path)) return location.assign(path);
      return path === first ? only([path]) : open(path);
    },
    // The X of the page `base` itself: to where the visitor came from, or else to the story.
    async leave() {
      if (!(window.navigation?.canGoBack ?? document.referrer.startsWith(location.origin))) return location.assign("/");
      await goBack();
      if (!read()) location.reload();
    },
  };
}
