// The addresses, and what each needs before it answers.
import { Refusal } from "../rules/refusal.js";
import { jsonOf, sameSite, small, within } from "./guard.js";
import { forCustomer, forSeller } from "./present.js";
import { failure, json, page } from "./respond.js";

export function createRoutes({ orders, payments, live, login, limits, assets }) {
  const pretend = Boolean(payments?.payNow);

  // The two dashboards. Each sees only its own orders; the demo's is open to all.
  const DESKS = {
    dapur: { who: "seller", check: (request) => login.check(request) },
    contoh: { who: "contoh", check: async () => {} },
  };
  const atDesk = (handler) => async (context) => {
    const { desk } = context.params;
    await DESKS[desk].check(context.request);
    return handler({ ...context, desk, who: DESKS[desk].who });
  };
  const orderPage = (request, id) => new URL(`/p/${id}`, request.url).href;

  async function hear({ request }) {
    await orders.receive(await small(request));
    return json({});
  }

  const table = [
    [
      "POST",
      "/api/orders",
      async ({ request }) => {
        await within(limits.orders, request);
        const { id, items } = await jsonOf(request);
        await orders.place({ id, items });
        return json({}, 201);
      },
    ],
    ["GET", "/api/orders/:id", async ({ params }) => json(forCustomer(await orders.see(params.id), pretend))],
    [
      "POST",
      "/api/orders/:id",
      async ({ request, params }) => {
        const { action } = await jsonOf(request);
        return json(forCustomer(await orders.changeAsCustomer(params.id, action), pretend));
      },
    ],
    ["POST", "/api/orders/:id/pay", async ({ request, params }) => json(forCustomer(await orders.pay(params.id, orderPage(request, params.id)), pretend))],
    [
      "GET",
      "/api/orders/:id/live",
      async ({ request, params }) => {
        sameSite(request);
        await orders.see(params.id); // no room for an order that is not there
        return live.join(`order:${params.id}`, request);
      },
    ],

    // Not from a page: the company proves itself with its signature.
    ["POST", "/api/payments/:company", (context) => (context.params.company === payments?.name ? hear(context) : gone()), { open: true }],
    // "Bayar (contoh)": the pretend company makes its notification, which is then heard and checked like a real one's.
    [
      "POST",
      "/api/bayar-contoh",
      async ({ request }) => {
        if (!pretend) return gone();
        const { reference, amount } = await jsonOf(request);
        return hear({ request: await payments.payNow({ reference, amount }, request.url, Date.now()) });
      },
    ],

    [
      "GET",
      "/api/:desk(dapur|contoh)/orders",
      atDesk(async ({ desk }) => {
        const { summary, orders: all } = await orders.list(desk);
        return json({ summary, orders: all.map((view) => forSeller(view, pretend)) });
      }),
    ],
    ["GET", "/api/:desk(dapur|contoh)/orders/:id", atDesk(async ({ desk, params }) => json(forSeller(await orders.see(params.id, desk), pretend)))],
    [
      "POST",
      "/api/:desk(dapur|contoh)/orders/:id",
      atDesk(async ({ request, desk, who, params }) => {
        const { action } = await jsonOf(request);
        return json(forSeller(await orders.changeAsSeller(params.id, desk, action, who), pretend));
      }),
    ],
    [
      "GET",
      "/api/:desk(dapur|contoh)/live",
      atDesk(({ request, desk }) => {
        sameSite(request);
        return live.join(`desk:${desk}`, request);
      }),
    ],

    ["GET", "/p/:id", ({ request }) => page(assets, "/order/", request)],
    ["GET", "/pesanan", ({ request }) => page(assets, "/pesanan/", request)],
    ["GET", "/contoh", ({ request }) => page(assets, "/desk/", request)],
    [
      "GET",
      "/dapur",
      async ({ request }) => {
        await login.check(request);
        return page(assets, "/desk/", request);
      },
    ],
  ].map(([method, pathname, handler, { open = false } = {}]) => ({ method, pattern: new URLPattern({ pathname }), handler, open }));

  function gone() {
    throw new Refusal("unknown", "address");
  }

  async function answer(request) {
    try {
      for (const { method, pattern, handler, open } of table) {
        const match = method === request.method && pattern.exec(request.url);
        if (!match) continue;
        await within(limits.calls, request);
        if (method !== "GET" && !open) sameSite(request);
        return await handler({ request, params: match.pathname.groups });
      }
      return gone();
    } catch (error) {
      return failure(error);
    }
  }
  return answer;
}
