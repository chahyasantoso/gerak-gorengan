// What time does, the ceiling, and the seller's side behind a login: with a clock and a login of our own.
import { env } from "cloudflare:workers";
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from "jose";
import { describe, expect, it } from "vitest";
import { createOrders } from "../src/actions/orders.js";
import { createLogin } from "../src/connections/login.js";
import { createStore } from "../src/connections/store.js";
import { createRoutes } from "../src/web/routes.js";

const HOUR = 60 * 60 * 1000;
const MENU = [
  { id: "pisang", price: 2000 },
  { id: "bakwan", price: 1500 },
  { id: "cireng", price: 1500 },
  { id: "tahu", price: 2000 },
  { id: "risoles", price: 2500 },
  { id: "mendoan", price: 1500 },
];
const quiet = { changed: async () => {}, join: () => new Response() };
function shop({ desk = "dapur", ceiling = 1000, start = Date.now() } = {}) {
  const time = { now: start };
  const orders = createOrders({ store: createStore(env.DB), payments: null, live: quiet, menu: MENU, desk, ceiling, clock: () => time.now });
  return { orders, time };
}
const row = (id) => env.DB.prepare("SELECT status FROM orders WHERE id = ?").bind(id).first("status");

describe("time", () => {
  it("ends what nobody answered or collected, and the night writes it down", async () => {
    const { orders, time } = shop();
    const [left, collected] = ["LEFT222222222222", "CARR222222222222"];
    for (const id of [left, collected]) await orders.place({ id, items: { pisang: 1 } });
    await orders.changeAsSeller(collected, "dapur", "accept", "seller");
    await orders.changeAsSeller(collected, "dapur", "ready", "seller");
    time.now += 1 * HOUR;
    expect((await orders.see(left)).order.status).toBe("cancelled");
    await expect(orders.changeAsSeller(left, "dapur", "accept", "seller")).rejects.toThrow("accept while cancelled");
    time.now += 1 * HOUR;
    expect([await row(left), await row(collected)]).toEqual(["waiting", "ready"]);
    await orders.tidy();
    expect([await row(left), await row(collected)]).toEqual(["cancelled", "done"]);
  });
  it("clears demo orders after a day and never real ones", async () => {
    const real = shop();
    const demo = shop({ desk: "contoh" });
    await real.orders.place({ id: "REAL222222222222", items: { pisang: 1 } });
    await demo.orders.place({ id: "DEM2222222222222", items: { pisang: 1 } });
    demo.time.now += 25 * HOUR;
    await demo.orders.tidy();
    expect([await row("REAL222222222222"), await row("DEM2222222222222")]).toEqual(["cancelled", null]);
  });
  it("renews the samples once they are stale", async () => {
    const { orders, time } = shop({ desk: "contoh" });
    const sample = async () => (await orders.list("contoh")).orders.find(({ order }) => order.id.startsWith("K7P4")).order;
    const first = await sample();
    await orders.changeAsSeller(first.id, "contoh", "accept", "contoh");
    expect((await sample()).status).toBe("frying");
    time.now += 2 * HOUR;
    expect(await sample()).toMatchObject({ status: "waiting", createdAt: first.createdAt + 2 * HOUR });
  });
});

it("stops at the day's ceiling", async () => {
  const { orders } = shop({ ceiling: 1, start: Date.now() + 100 * 24 * HOUR });
  await orders.place({ id: "FXRST22222222222", items: { pisang: 1 } });
  await expect(orders.place({ id: "SEC2222222222222", items: { pisang: 1 } })).rejects.toMatchObject({ reason: "full" });
});

it("offers no QRIS without a payment company", async () => {
  const { orders } = shop();
  await orders.place({ id: "CASH222222222222", items: { pisang: 1 } });
  expect(await orders.see("CASH222222222222")).toMatchObject({ payable: false });
  await expect(orders.pay("CASH222222222222", "x")).rejects.toMatchObject({ reason: "unknown" });
});

describe("the login", async () => {
  const [team, audience, issuer] = ["warung", "aud-1", "https://warung.cloudflareaccess.com"];
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), kid: "k", alg: "RS256" }] });
  const pass = ({ email = "Ibu@warung.test", aud = audience, iss = issuer, exp = "1h", key = privateKey, alg = "RS256" } = {}) =>
    new SignJWT({ email }).setProtectedHeader({ alg, kid: "k" }).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key);
  const ask = (token) => new Request("https://gorengan.test/api/dapur/orders", { headers: token ? { "cf-access-jwt-assertion": token } : {} });
  const login = (change = {}) => createLogin({ team, audience, sellers: "ibu@warung.test, bapak@warung.test", ...change }, keys);

  it("lets a seller in", async () => {
    await expect(login().check(ask(await pass()))).resolves.toBeUndefined();
  });
  it("lets nobody else in", async () => {
    const stranger = (await generateKeyPair("RS256")).privateKey;
    const bad = [
      undefined,
      "nonsense",
      await pass({ email: "x@evil.test" }),
      await pass({ aud: "another-app" }),
      await pass({ iss: "https://evil.cloudflareaccess.com" }),
      await pass({ exp: Math.floor(Date.now() / 1000) - 60 }),
      await pass({ key: stranger }),
      await pass({ key: new TextEncoder().encode("0123456789abcdef0123456789abcdef"), alg: "HS256" }),
    ];
    for (const token of bad) await expect(login().check(ask(token))).rejects.toMatchObject({ reason: "forbidden" });
  });
  it("is shut while something is not set up", async () => {
    const token = await pass();
    for (const missing of [{ team: "" }, { audience: "" }, { sellers: "" }, { sellers: undefined }]) await expect(login(missing).check(ask(token))).rejects.toMatchObject({ reason: "forbidden" });
  });
  it("opens the seller's own orders, and not the demo's", async () => {
    const { orders } = shop();
    await orders.place({ id: "MANE222222222222", items: { bakwan: 2 } });
    const open = { limit: async () => ({ success: true }) };
    const answer = createRoutes({ orders, payments: null, live: quiet, login: login(), limits: { orders: open, calls: open }, assets: null });
    const { orders: list } = await (await answer(ask(await pass()))).json();
    expect(list.map((o) => o.id)).toContain("MANE222222222222");
    expect(list.every((o) => o.desk === "dapur")).toBe(true);
    expect((await answer(ask())).status).toBe(403);
  });
});
