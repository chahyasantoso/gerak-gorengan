import { describe, expect, it } from "vitest";
import { MOST, priced } from "../src/rules/menu.js";
import { UNANSWERED, UNCOLLECTED, UNDECIDED, act, cancelsAt, isLink, moneyOf, newOrder, possible, settled, startOfDay, summary } from "../src/rules/order.js";

const MENU = [
  { id: "pisang", price: 2000 },
  { id: "bakwan", price: 1500 },
];
const ID = "K7P4M2XQT9RDW3HN";
const T = Date.UTC(2026, 11, 24, 9);
const order = (changes) => ({ ...newOrder({ id: ID, desk: "contoh", items: priced({ pisang: 2, bakwan: 3 }, MENU), now: T }), ...changes });
const paid = (amount) => [{ amount, paidAt: T }];

describe("prices", () => {
  it("come from the menu", () => {
    expect(order().total).toBe(8500);
  });
  it.each([
    ["nothing", {}],
    ["no object", null],
    ["a list", [1]],
    ["an unknown gorengan", { pisang: 1, emas: 1 }],
    ["a name every object has", { constructor: 1 }],
    ["zero pieces", { pisang: 0 }],
    ["less than nothing", { pisang: 5, bakwan: -1 }],
    ["half a piece", { pisang: 1.5 }],
    ["text", { pisang: "2" }],
    ["too many", { pisang: MOST, bakwan: 1 }],
  ])("refuses %s", (_, wanted) => {
    expect(() => priced(wanted, MENU)).toThrow("items");
  });
});

describe("links", () => {
  it.each(["", "K7P4", `${ID}2`, ID.toLowerCase(), "K7P4M2XQT9RDW3H0", "K7P4M2XQT9RDW3H'", `${ID}\n`, null, 7])("refuses %j", (id) => {
    expect(isLink(id)).toBe(false);
  });
});

describe("steps", () => {
  it("go from waiting to done", () => {
    const walked = ["accept", "ready", "finish"].reduce((o, name, k) => act("seller", name, o, [], T + k), order());
    expect(walked).toMatchObject({ status: "done", acceptedAt: T, readyAt: T + 1, endedAt: T + 2 });
  });
  it("cannot be skipped or taken back", () => {
    expect(() => act("seller", "ready", order(), [], T)).toThrow("ready while waiting");
    expect(() => act("seller", "accept", order({ status: "done" }), [], T)).toThrow();
    expect(() => act("seller", "cancel", order({ status: "done" }), [], T)).toThrow();
  });
  it("do not include anything else", () => {
    expect(() => act("seller", "toString", order(), [], T)).toThrow("action");
    expect(() => act("seller", undefined, order(), [], T)).toThrow("action");
  });
  it("are offered only when possible", () => {
    expect(possible("seller", order(), [], T)).toEqual(["accept", "cancel", "paid"]);
    expect(possible("seller", order({ status: "frying" }), paid(8500), T)).toEqual(["ready", "cancel"]);
    expect(possible("seller", order({ status: "cancelled" }), paid(8500), T)).toEqual(["refunded"]);
  });
});

describe("time", () => {
  it("is told while an order waits", () => {
    expect(cancelsAt(order())).toBe(T + UNDECIDED);
    expect(cancelsAt(order({ atCartAt: T }))).toBe(T + UNANSWERED);
    expect(cancelsAt(order({ status: "frying" }))).toBe(null);
  });
  it("cancels an order that nobody answers", () => {
    for (const [changes, patience] of [[{}, UNDECIDED], [{ atCartAt: T + 1 }, UNANSWERED]]) {
      expect(settled(order(changes), T + patience - 1).status).toBe("waiting");
      expect(settled(order(changes), T + patience)).toMatchObject({ status: "cancelled", endedAt: T + patience });
    }
  });
  it("finishes an order that is ready", () => {
    expect(settled(order({ status: "ready", readyAt: T }), T + UNCOLLECTED)).toMatchObject({ status: "done", endedAt: T + UNCOLLECTED });
  });
  it("starts the day at midnight in Jakarta", () => {
    expect(startOfDay(Date.UTC(2026, 11, 24, 17))).toBe(Date.UTC(2026, 11, 24, 17));
    expect(startOfDay(Date.UTC(2026, 11, 24, 16, 59))).toBe(Date.UTC(2026, 11, 23, 17));
  });
});

describe("money", () => {
  it("is paid by QRIS or by hand", () => {
    expect(moneyOf(order(), [])).toEqual({ paid: false, owed: 0 });
    expect(moneyOf(order(), paid(8500))).toEqual({ paid: true, owed: 0 });
    expect(act("seller", "paid", order(), [], T)).toMatchObject({ status: "frying", cashAt: T });
  });
  it("cannot be paid by hand twice", () => {
    expect(() => act("seller", "paid", order({ status: "ready", cashAt: T }), [], T)).toThrow("nothing to pay");
  });
  it("is owed back for a cancelled order, until it is given back", () => {
    const cancelled = order({ status: "cancelled" });
    expect(moneyOf(cancelled, paid(8500))).toEqual({ paid: false, owed: 8500 });
    const back = act("seller", "refunded", cancelled, paid(8500), T);
    expect(moneyOf(back, paid(8500)).owed).toBe(0);
    expect(() => act("seller", "refunded", back, paid(8500), T)).toThrow("nothing to give back");
  });
  it("is owed back when it came twice", () => {
    expect(moneyOf(order({ status: "frying", cashAt: T }), paid(8500))).toEqual({ paid: true, owed: 8500 });
  });
});

it("sums up only today's confirmed orders", () => {
  const orders = [order(), order({ status: "done" }), order({ status: "cancelled" }), order({ status: "frying", createdAt: T - 1e9 })];
  expect(summary(orders, startOfDay(T))).toEqual({ count: 1, total: 8500, best: "bakwan" });
  expect(summary([], 0)).toEqual({ count: 0, total: 0, best: null });
});
