// Puts the parts together. This is the only file that knows which connection is used for what.
import { MENU } from "../../web/menu.js";
import { createOrders } from "./actions/orders.js";
import { createContoh } from "./connections/contoh.js";
import { createLive } from "./connections/live.js";
import { createLogin } from "./connections/login.js";
import { createStore } from "./connections/store.js";
import { createRoutes } from "./web/routes.js";

export { Room } from "./connections/live.js";

const CEILING = 1000; // orders a day

// The payment companies there are. A real one gets its line here.
const COMPANIES = { "": () => null, contoh: (env) => createContoh(env.CONTOH_KEY) };

function build(env) {
  if (!["contoh", "dapur"].includes(env.DESK)) throw new Error(`DESK is "${env.DESK}"`);
  if (!Object.hasOwn(COMPANIES, env.PAYMENT)) throw new Error(`PAYMENT is "${env.PAYMENT}"`);
  if (env.DESK === "dapur" && env.PAYMENT === "contoh") throw new Error("Real orders cannot be paid with pretend money");

  const payments = COMPANIES[env.PAYMENT](env);
  const live = createLive(env.ROOMS);
  const orders = createOrders({ store: createStore(env.DB), payments, live, menu: MENU.items, desk: env.DESK, ceiling: CEILING });
  const login = createLogin({ team: env.ACCESS_TEAM, audience: env.ACCESS_AUDIENCE, sellers: env.SELLERS });
  const limits = { orders: env.ORDER_LIMIT, calls: env.CALL_LIMIT };
  return { orders, answer: createRoutes({ orders, payments, live, login, limits, assets: env.ASSETS }) };
}

export default {
  fetch: (request, env) => build(env).answer(request),
  scheduled: (event, env) => build(env).orders.tidy(),
};
