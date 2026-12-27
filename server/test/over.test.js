// web/over/stack.js: what lies over a page, in step with the address and the browser's back button.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BUNGKUS_PAGE, HOME, ORDERS_PAGE, isSheet, orderIn, orderPage } from "../../web/over/paths.js";

const ONE = orderPage("K7P4CCCCCCCCCCCC");
const TWO = orderPage("M2XQCCCCCCCCCCCC");
const isOver = (path) => path === BUNGKUS_PAGE || isSheet(path);

// As much of a browser's history as is needed. The entries can outlive a document, as when a page is loaded again.
function createBrowser(entries = [{ path: HOME, state: null }], at = entries.length - 1) {
  const listeners = [];
  const browser = { entries, reloads: 0, assigned: [], pathname: () => entries[at].path };
  const go = (by) => {
    at = Math.min(entries.length - 1, Math.max(0, at + by));
    for (const tell of listeners) tell();
  };
  browser.go = go;
  vi.stubGlobal("addEventListener", (name, tell) => name === "popstate" && listeners.push(tell));
  vi.stubGlobal("location", {
    get pathname() {
      return entries[at].path;
    },
    get href() {
      return entries[at].path;
    },
    reload: () => browser.reloads++,
    assign: (path) => browser.assigned.push(path),
  });
  vi.stubGlobal("history", {
    get state() {
      return entries[at].state;
    },
    pushState(state, _, path = entries[at].path) {
      entries.splice(++at, Infinity, { path, state });
    },
    replaceState(state, _, path = entries[at].path) {
      entries[at] = { path, state };
    },
    go: (by) => queueMicrotask(() => go(by)),
  });
  return browser;
}
// The story, or an order page alone in its document.
async function load(base = HOME) {
  vi.resetModules();
  const { createStack } = await import("../../web/over/stack.js");
  const shown = [];
  const story = base === HOME;
  const stack = createStack({ base, first: story ? BUNGKUS_PAGE : null, shows: story ? isOver : isSheet, show: (over) => shown.push(over) });
  stack.start();
  return { stack, now: () => shown.at(-1) ?? [] };
}

describe("the addresses", () => {
  it("are those of an order only when they can be one", () => {
    expect(orderIn(ONE)).toBe("K7P4CCCCCCCCCCCC");
    for (const path of ["/p/", "/p/k7p4cccccccccccc", "/p/K7P4CCCCCCCCCCCC/x", "/p/../dapur", "/dapur"]) expect(orderIn(path)).toBe(null);
  });
});

describe("over the story", () => {
  let browser;
  beforeEach(() => (browser = createBrowser()));

  it("a page opens with its address, and its X goes back", async () => {
    const { stack, now } = await load();
    await stack.open(ORDERS_PAGE);
    await stack.open(ONE);
    expect([now(), browser.pathname()]).toEqual([[ORDERS_PAGE, ONE], ONE]);
    await stack.close();
    expect([now(), browser.pathname()]).toEqual([[ORDERS_PAGE], ORDERS_PAGE]);
    await stack.close();
    expect([now(), browser.pathname(), browser.reloads]).toEqual([[], HOME, 0]);
  });
  it("follows the browser's back and forward", async () => {
    const { stack, now } = await load();
    await stack.open(ORDERS_PAGE);
    await stack.open(ONE);
    browser.go(-2);
    expect(now()).toEqual([]);
    browser.go(2);
    expect(now()).toEqual([ORDERS_PAGE, ONE]);
    browser.go(-1);
    expect(now()).toEqual([ORDERS_PAGE]);
  });
  it("Bungkus takes the place of all the others", async () => {
    const { stack, now } = await load();
    await stack.open(ORDERS_PAGE);
    await stack.open(ONE);
    await stack.go(BUNGKUS_PAGE);
    expect([now(), browser.pathname(), browser.entries.length]).toEqual([[BUNGKUS_PAGE], BUNGKUS_PAGE, 2]);
    await stack.close();
    expect([now(), browser.pathname()]).toEqual([[], HOME]);
  });
  it("the shop's name leads to the story itself", async () => {
    const { stack, now } = await load();
    await stack.open(BUNGKUS_PAGE);
    await stack.open(ONE);
    await stack.go(HOME);
    expect([now(), browser.pathname()]).toEqual([[], HOME]);
  });
  it("leaves any other address to the browser", async () => {
    const { stack, now } = await load();
    await stack.go("/contoh");
    expect([now(), browser.assigned]).toEqual([[], ["/contoh"]]);
  });
  it("does not go back twice for two quick presses", async () => {
    browser = createBrowser([{ path: "/elsewhere", state: null }, { path: HOME, state: null }]);
    const { stack } = await load();
    await stack.open(ONE);
    await Promise.all([stack.close(), stack.close()]);
    expect(browser.pathname()).toBe(HOME);
  });
});

describe("by an address of its own", () => {
  it("Bungkus is open, and its X shows the story", async () => {
    const browser = createBrowser([{ path: BUNGKUS_PAGE, state: null }]);
    const { stack, now } = await load();
    expect(now()).toEqual([BUNGKUS_PAGE]);
    await stack.open(ONE);
    await stack.close();
    expect([now(), browser.pathname()]).toEqual([[BUNGKUS_PAGE], BUNGKUS_PAGE]);
    await stack.close();
    expect([now(), browser.pathname(), browser.entries.length]).toEqual([[], HOME, 2]);
  });
  it("an order opens over the list that is alone", async () => {
    const browser = createBrowser([{ path: ORDERS_PAGE, state: null }]);
    const { stack, now } = await load(ORDERS_PAGE);
    await stack.open(TWO);
    expect([now(), browser.pathname()]).toEqual([[TWO], TWO]);
    await stack.close();
    expect([now(), browser.pathname()]).toEqual([[], ORDERS_PAGE]);
  });
  it.each([
    ["the story", HOME, [ORDERS_PAGE, ONE]],
    ["the list", ORDERS_PAGE, [ONE]],
  ])("loaded again over %s, back loads what lay below", async (_, base, paths) => {
    const browser = createBrowser([{ path: base, state: null }]);
    const first = await load(base);
    for (const path of paths) await first.stack.open(path);
    const again = createBrowser(browser.entries);
    const { now } = await load(ONE);
    expect(now()).toEqual([]);
    again.go(-1);
    expect([now(), again.reloads]).toEqual([[], 1]);
  });
});
