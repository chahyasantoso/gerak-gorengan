// The whole path: address, checks, rules, database.
import { exports } from "cloudflare:workers";
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createContoh } from "../src/connections/contoh.js";

const SITE = "https://gorengan.test";
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const newId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => LETTERS[b % 32]).join("");
let visitor = 0;
const newVisitor = () => `10.0.${++visitor >> 8}.${visitor & 255}`;

const call = (path, init = {}) => exports.default.fetch(new Request(SITE + path, { ...init, headers: { "cf-connecting-ip": newVisitor(), ...init.headers } }));
const get = async (path) => (await call(path)).json();
const post = (path, body, headers = {}) => call(path, { method: "POST", body: JSON.stringify(body), headers: { origin: SITE, "content-type": "application/json", ...headers } });
async function placed(items = { cireng: 3, tahu: 2 }) {
  const id = newId();
  expect((await post("/api/orders", { id, items })).status).toBe(201);
  return id;
}
const eventsOf = async (id) => (await env.DB.prepare("SELECT who, what FROM events WHERE order_id = ? ORDER BY id").bind(id).all()).results.map((e) => `${e.who} ${e.what}`);

describe("an order", () => {
  it("is saved with the shop's prices and shown without its id", async () => {
    const id = await placed();
    const order = await get(`/api/orders/${id}`);
    expect(order).toMatchObject({ code: id.slice(0, 4), desk: "contoh", total: 8500, status: "waiting", paid: false, payable: true, payment: null });
    expect(order).not.toHaveProperty("id");
    expect(order).not.toHaveProperty("can");
  });
  it("sent twice is one order, and cannot be replaced by another", async () => {
    const id = newId();
    const items = { bakwan: 2 };
    expect((await post("/api/orders", { id, items })).status).toBe(201);
    expect((await post("/api/orders", { id, items })).status).toBe(201);
    expect((await post("/api/orders", { id, items: { bakwan: 9 } })).status).toBe(409);
    expect((await get(`/api/orders/${id}`)).total).toBe(3000);
    expect(await eventsOf(id)).toEqual(["customer place"]);
  });
  it("cannot bring its own price, status or desk", async () => {
    const id = newId();
    await post("/api/orders", { id, items: { pisang: 1 }, total: 1, status: "done", desk: "dapur", price: 1 });
    expect(await get(`/api/orders/${id}`)).toMatchObject({ total: 2000, status: "waiting", desk: "contoh" });
  });
  it("that is not there is not found", async () => {
    for (const id of [newId(), "x", "K7P4'%20OR%201=1--", "%00", "../dapur"]) expect((await call(`/api/orders/${id}`)).status).toBe(404);
  });
  it("must be well formed", async () => {
    expect((await post("/api/orders", { id: "short", items: { pisang: 1 } })).status).toBe(400);
    expect((await post("/api/orders", { id: newId(), items: { pisang: -1 } })).status).toBe(400);
    expect((await post("/api/orders", null)).status).toBe(400);
    expect((await call("/api/orders", { method: "POST", body: "{", headers: { origin: SITE, "content-type": "application/json" } })).status).toBe(400);
    expect((await post("/api/orders", { id: newId(), items: { pisang: 1 }, more: "x".repeat(3000) })).status).toBe(400);
  });
});

describe("a payment", () => {
  const pay = async (id) => (await post(`/api/orders/${id}/pay`, {})).json();
  const bank = createContoh(env.CONTOH_KEY);
  const notify = async (payment, change = {}) => {
    const request = await bank.payNow(payment, `${SITE}/api/payments/contoh`, change.time ?? Date.now());
    if (change.signature) request.headers.set("x-signature", change.signature);
    return exports.default.fetch(change.body ? new Request(request, { body: change.body }) : request);
  };

  it("confirms the order by itself", async () => {
    const id = await placed();
    const { payment, total } = await pay(id);
    expect(payment.qr).toBe(`${SITE}/p/${id}`);
    expect((await post("/api/bayar-contoh", { reference: payment.reference, amount: total })).status).toBe(200);
    expect(await get(`/api/orders/${id}`)).toMatchObject({ status: "frying", paid: true, owed: 0, payable: false, payment: null });
    expect(await eventsOf(id)).toEqual(["customer place", "contoh qris", "contoh accept"]);
  });
  it("keeps the same code while it is open", async () => {
    const id = await placed();
    expect((await pay(id)).payment.reference).toBe((await pay(id)).payment.reference);
  });
  it("counts once when the company says it twice", async () => {
    const id = await placed();
    const { payment } = await pay(id);
    const news = { reference: payment.reference, amount: 8500 };
    expect((await notify(news)).status).toBe(200);
    expect((await notify(news)).status).toBe(200);
    expect(await get(`/api/orders/${id}`)).toMatchObject({ paid: true, owed: 0 });
    expect(await eventsOf(id)).toHaveLength(3);
  });
  it("is refused when it is forged, old, changed or of another amount", async () => {
    const id = await placed();
    const { payment } = await pay(id);
    const news = { reference: payment.reference, amount: 8500 };
    expect((await notify(news, { signature: "0".repeat(64) })).status).toBe(403);
    expect((await notify(news, { signature: "nonsense" })).status).toBe(403);
    expect((await notify(news, { time: Date.now() - 6 * 60 * 1000 })).status).toBe(403);
    expect((await notify(news, { body: JSON.stringify({ ...news, status: "paid", amount: 1 }) })).status).toBe(403);
    expect((await notify({ ...news, amount: 1 })).status).toBe(400);
    expect((await notify({ ...news, reference: "other" })).status).toBe(404);
    expect((await call("/api/payments/contoh", { method: "POST", body: "{}" })).status).toBe(403);
    expect((await call("/api/payments/midtrans", { method: "POST", body: "{}" })).status).toBe(404);
    expect(await get(`/api/orders/${id}`)).toMatchObject({ status: "waiting", paid: false });
  });
  it("for a cancelled order is owed back", async () => {
    const id = await placed();
    const { payment } = await pay(id);
    await post(`/api/contoh/orders/${id}`, { action: "cancel" });
    await notify({ reference: payment.reference, amount: 8500 });
    expect(await get(`/api/orders/${id}`)).toMatchObject({ status: "cancelled", paid: false, owed: 8500 });
    expect((await post(`/api/orders/${id}/pay`, {})).status).toBe(409);
    expect(await (await post(`/api/contoh/orders/${id}`, { action: "refunded" })).json()).toMatchObject({ owed: 0, can: [] });
  });
});

describe("the customer", () => {
  const choose = (id, action) => post(`/api/orders/${id}`, { action });
  it("chooses to pay at the cart, once", async () => {
    const id = await placed();
    const { cancelsAt, times } = await get(`/api/orders/${id}`);
    expect(cancelsAt - times.waiting).toBe(60 * 60 * 1000);
    expect(await get(`/api/orders/${id}`)).toMatchObject({ atCart: false, may: ["atCart", "cancel"] });
    expect(await (await choose(id, "atCart")).json()).toMatchObject({ atCart: true, status: "waiting", payable: true, may: ["cancel"] });
    expect((await choose(id, "atCart")).status).toBe(409);
    expect(await eventsOf(id)).toEqual(["customer place", "customer atCart"]);
  });
  it("cancels until it is fried", async () => {
    const [early, late] = [await placed(), await placed()];
    expect(await (await choose(early, "cancel")).json()).toMatchObject({ status: "cancelled", may: [] });
    await post(`/api/contoh/orders/${late}`, { action: "accept" });
    expect((await choose(late, "cancel")).status).toBe(409);
    expect(await get(`/api/orders/${late}`)).toMatchObject({ status: "frying", may: [] });
  });
  it("cannot do what only the seller may", async () => {
    const id = await placed();
    for (const action of ["accept", "ready", "finish", "paid", "refunded", "constructor", null]) expect((await choose(id, action)).status).toBe(400);
    expect((await post(`/api/orders/${id}`, { action: "cancel" }, { origin: "https://evil.test" })).status).toBe(403);
    expect((await choose(newId(), "cancel")).status).toBe(404);
    expect(await eventsOf(id)).toEqual(["customer place"]);
  });
});

describe("the demo dashboard", () => {
  it("has sample orders and the visitor's own", async () => {
    const id = await placed();
    const { orders, summary } = await get("/api/contoh/orders");
    expect(orders.map((o) => o.code)).toEqual(expect.arrayContaining(["K7P4", "M2XQ", "T9RD", id.slice(0, 4)]));
    expect(summary.best).toBeTruthy();
  });
  it("moves an order, one step at a time", async () => {
    const id = await placed();
    const move = async (action) => (await post(`/api/contoh/orders/${id}`, { action })).status;
    expect(await move("ready")).toBe(409);
    expect(await move("accept")).toBe(200);
    expect(await move("accept")).toBe(409);
    expect(await move("__proto__")).toBe(400);
    expect(await eventsOf(id)).toEqual(["customer place", "contoh accept"]);
  });
  it("lets only one of two taps at the same moment through", async () => {
    const id = await placed();
    const taps = await Promise.all(["accept", "accept", "accept"].map((action) => post(`/api/contoh/orders/${id}`, { action })));
    expect(taps.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await eventsOf(id)).toEqual(["customer place", "contoh accept"]);
  });
  it("cannot see or touch a real order", async () => {
    const id = await placed();
    await env.DB.prepare("UPDATE orders SET desk = 'dapur' WHERE id = ?").bind(id).run();
    expect((await call(`/api/contoh/orders/${id}`)).status).toBe(404);
    expect((await post(`/api/contoh/orders/${id}`, { action: "accept" })).status).toBe(404);
    expect((await get("/api/contoh/orders")).orders.map((o) => o.id)).not.toContain(id);
  });
});

describe("the seller's dashboard", () => {
  it("is shut without a login", async () => {
    const pass = { "cf-access-jwt-assertion": "eyJhbGciOiJub25lIn0.eyJlbWFpbCI6InhAeC54In0." };
    for (const headers of [{}, pass, { cookie: "CF_Authorization=x" }]) {
      for (const path of ["/dapur", "/api/dapur/orders", "/api/dapur/orders/K7P4CCCCCCCCCCCC", "/api/dapur/live"]) expect((await call(path, { headers })).status).toBe(403);
      expect((await post("/api/dapur/orders/K7P4CCCCCCCCCCCC", { action: "accept" }, headers)).status).toBe(403);
    }
  });
  it.each(["/dapur/", "/DAPUR", "/api//dapur/orders", "/api/dapur%2Forders", "/api/Dapur/orders", "/api/dapur/orders/"])("has no side door at %s", async (path) => {
    expect((await call(path)).status).toBeGreaterThanOrEqual(400);
  });
});

describe("the doors", () => {
  it("refuse changes that come from another site", async () => {
    const id = await placed();
    for (const origin of ["https://evil.test", "null", "http://gorengan.test", ""]) {
      expect((await post("/api/orders", { id: newId(), items: { pisang: 1 } }, { origin })).status).toBe(403);
      expect((await post(`/api/contoh/orders/${id}`, { action: "accept" }, { origin })).status).toBe(403);
      expect((await call("/api/contoh/live", { headers: { origin, upgrade: "websocket" } })).status).toBe(403);
    }
  });
  it("take only JSON", async () => {
    expect((await post("/api/orders", { id: newId(), items: { pisang: 1 } }, { "content-type": "text/plain" })).status).toBe(400);
  });
  it("slow down who orders too often", async () => {
    const ip = { "cf-connecting-ip": "10.9.9.9" };
    const codes = [];
    for (let k = 0; k < 12; k++) codes.push((await post("/api/orders", { id: newId(), items: { pisang: 1 } }, ip)).status);
    expect(codes.filter((c) => c === 429).length).toBeGreaterThan(0);
  });
  it("send strict headers with the pages", async () => {
    for (const path of ["/contoh", "/pesanan", "/p/K7P4CCCCCCCCCCCC"]) {
      const { status, headers } = await call(path);
      expect(status).toBe(200);
      expect(headers.get("content-security-policy")).toContain("default-src 'none'; script-src 'self'");
      expect(headers.get("content-security-policy")).not.toContain("unsafe");
      expect(headers.get("referrer-policy")).toBe("no-referrer");
      expect(headers.get("cache-control")).toBe("no-store");
    }
  });
  it("say nothing about what broke", async () => {
    const response = await call("/api/nothing");
    expect([response.status, await response.text()]).toEqual([404, '{"error":"unknown"}']);
  });
});

describe("an open page", () => {
  it("hears that something changed, and only that", async () => {
    const id = await placed();
    const heard = [];
    for (const path of [`/api/orders/${id}/live`, "/api/contoh/live"]) {
      const { status, webSocket } = await call(path, { headers: { origin: SITE, upgrade: "websocket" } });
      expect(status).toBe(101);
      webSocket.accept();
      webSocket.addEventListener("message", ({ data }) => void heard.push(data));
    }
    await post(`/api/contoh/orders/${id}`, { action: "accept" });
    await expect.poll(() => heard).toEqual(["changed", "changed"]);
  });
  it("cannot listen to an order that is not there", async () => {
    expect((await call(`/api/orders/${newId()}/live`, { headers: { origin: SITE, upgrade: "websocket" } })).status).toBe(404);
  });
});
