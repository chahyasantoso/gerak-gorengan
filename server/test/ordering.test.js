// web/ordering.js, the site's side: it must never stand between the visitor and WhatsApp.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createOrdering } from "../../web/ordering.js";
import { isLink } from "../src/rules/order.js";
import { visitorOf } from "../src/web/guard.js";

const BAG = { pisang: 2 };
let answers;
let sent;
const idOf = ({ href }) => href.split("/").pop();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("location", { origin: "https://gorengan.test" });
  sent = [];
  answers = [];
  vi.stubGlobal("fetch", async (path, options) => {
    if (path === "/api/ready") return Response.json({ ready: true });
    sent.push(JSON.parse(options.body));
    const status = answers.shift() ?? 201;
    if (!status) throw new TypeError("no signal");
    return Response.json({}, { status });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function readyOrdering() {
  const changed = vi.fn();
  const ordering = createOrdering(changed);
  expect(ordering.pageOf(BAG)).toBeNull(); // it asks the server only now
  await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce());
  return ordering;
}

describe("the order's link", () => {
  it("is not there without a server, and nothing is sent", async () => {
    vi.stubGlobal("fetch", async () => new Response("<h1>404</h1>", { status: 404 }));
    const changed = vi.fn();
    const ordering = createOrdering(changed);
    ordering.pageOf(BAG);
    await vi.advanceTimersByTimeAsync(100);
    ordering.place(BAG);
    expect(ordering.pageOf(BAG)).toBeNull();
    expect(changed).not.toHaveBeenCalled();
  });
  it("is one that the server takes, and is what gets sent", async () => {
    const ordering = await readyOrdering();
    const page = ordering.pageOf(BAG);
    expect(isLink(idOf(page))).toBe(true);
    expect(page.code).toBe(idOf(page).slice(0, 4));
    ordering.place(BAG);
    expect(sent).toEqual([{ id: idOf(page), items: BAG }]);
  });
  it("stays while the bag stays, and a bag changed after ordering gets a new one", async () => {
    const ordering = await readyOrdering();
    const first = ordering.pageOf(BAG);
    ordering.place(BAG);
    ordering.place(BAG);
    expect(sent).toHaveLength(1);
    expect(ordering.pageOf(BAG)).toEqual({ ...first, sent: true });
    const next = ordering.pageOf({ pisang: 3 });
    expect(next.sent).toBe(false);
    expect(next.href).not.toBe(first.href);
  });
});

describe("saving", () => {
  it("tries again without a signal or when the server is busy, with the same order", async () => {
    answers = [0, 429, 500, 201]; // 0: no signal
    const ordering = await readyOrdering();
    ordering.place(BAG);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(sent).toHaveLength(4);
    expect(new Set(sent.map(({ id }) => id)).size).toBe(1);
  });
  it("takes no for an answer", async () => {
    answers = [400];
    const ordering = await readyOrdering();
    ordering.place(BAG);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(sent).toHaveLength(1);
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
