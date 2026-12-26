// The site's side: what the phone remembers, and turning the bag into an order.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createOrdering } from "../../web/ordering.js";
import { bag, orders } from "../../web/shared/phone.js";
import { isLink } from "../src/rules/order.js";
import { visitorOf } from "../src/web/guard.js";

const BAG = { pisang: 2 };
let answers;
let sent;
let kept;

beforeEach(() => {
  [answers, sent, kept] = [[], [], new Map()];
  vi.stubGlobal("localStorage", { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value) });
  vi.stubGlobal("fetch", async (path, { body }) => {
    sent.push(JSON.parse(body));
    const status = answers.shift() ?? 201;
    if (!status) throw new TypeError("no signal");
    return Response.json(status < 400 ? {} : { error: "busy" }, { status });
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("placing an order", () => {
  it("sends the bag under an id that the server takes, and remembers it", async () => {
    const page = await createOrdering()(BAG);
    const id = page.split("/").pop();
    expect(isLink(id)).toBe(true);
    expect(sent).toEqual([{ id, items: BAG }]);
    expect(orders.all()).toEqual([id]);
  });
  it("is the same order when it is tried again, and remembered only once it is saved", async () => {
    answers = [0, 429, 201]; // 0: no signal
    const place = createOrdering();
    await expect(place(BAG)).rejects.toMatchObject({ reason: "offline" });
    await expect(place(BAG)).rejects.toMatchObject({ reason: "busy" });
    expect(orders.all()).toEqual([]);
    await place(BAG);
    expect(new Set(sent.map(({ id }) => id)).size).toBe(1);
  });
  it("is another order when the bag changed or the last one was saved", async () => {
    answers = [0];
    const place = createOrdering();
    await expect(place(BAG)).rejects.toThrow();
    await place({ pisang: 3 });
    await place({ pisang: 3 });
    expect(new Set(sent.map(({ id }) => id)).size).toBe(3);
  });
});

describe("the phone", () => {
  it("remembers the bag, and takes in the items of an order", () => {
    bag.keep(BAG);
    bag.add([{ id: "pisang", count: 1, price: 2000 }, { id: "tahu", count: 2, price: 2000 }]);
    expect(bag.items()).toEqual({ pisang: 3, tahu: 2 });
    bag.empty();
    expect(bag.items()).toEqual({});
  });
  it("leaves out what makes no sense", () => {
    kept.set("gorengan.bungkus", '{"pisang":-1,"bakwan":"9","tahu":2,"emas":4}');
    expect(bag.items()).toEqual({ tahu: 2 });
    kept.set("gorengan.pesanan", '["K7P4CCCCCCCCCCCC","../dapur",7]');
    expect(orders.all()).toEqual(["K7P4CCCCCCCCCCCC"]);
    for (const text of ["nonsense", "null", "{}"]) {
      kept.set("gorengan.pesanan", text);
      kept.set("gorengan.bungkus", text);
      expect([orders.all(), bag.items()]).toEqual([[], {}]);
    }
  });
  it("remembers without storage too, as long as the page is open", () => {
    const storage = localStorage;
    vi.stubGlobal("localStorage", undefined);
    bag.keep(BAG);
    orders.add("K7P4CCCCCCCCCCCC");
    expect([orders.all(), bag.items()]).toEqual([["K7P4CCCCCCCCCCCC"], BAG]);
    vi.stubGlobal("localStorage", storage);
    orders.drop("K7P4CCCCCCCCCCCC");
    bag.empty();
    expect([orders.all(), bag.items()]).toEqual([[], {}]);
  });
  it("keeps the newest orders", () => {
    const ids = Array.from({ length: 25 }, (_, k) => `K7P4CCCCCCCCCC${"23456"[k % 5]}${"23456"[Math.floor(k / 5)]}`);
    ids.forEach(orders.add);
    expect(orders.all()).toEqual(ids.toReversed().slice(0, 20));
  });
});

describe("a visitor, for the limits", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2"],
    ["2001:db8:1:2::9", "2001:db8:1:2"],
    ["2001:db8::9", "2001:db8::"],
  ])("%s counts as %s", (ip, visitor) => expect(visitorOf(ip)).toBe(visitor));
});
