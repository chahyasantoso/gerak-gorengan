// What the system does: take an order, move it, get it paid. It knows the rules and asks its connections for the rest:
// `store` keeps things, `payments` is the payment company (null without one), `live` tells open pages, `clock` is the time.
import { priced } from "../rules/menu.js";
import { act, isLink, moneyOf, newOrder, possible, settled, startOfDay, summary } from "../rules/order.js";
import { Refusal } from "../rules/refusal.js";
import { samples } from "./samples.js";

const DAY = 24 * 60 * 60 * 1000;
const TRIES = 3; // when somebody else changes the same order at the same moment

export function createOrders({ store, payments, live, menu, desk, ceiling, clock = Date.now }) {
  // The order as it stands, with its payments. `on` is the desk it must belong to, if any.
  async function find(id, on) {
    const order = isLink(id) ? await store.order(id) : null;
    if (!order || (on && order.desk !== on)) throw new Refusal("unknown", "order");
    return { order: settled(order, clock()), paid: await store.paymentsOf([id]) };
  }

  const view = ({ order, paid }) => {
    const now = clock();
    const open = paid.find((p) => !p.paidAt && p.expiresAt > now) ?? null;
    return { order, money: moneyOf(order, paid), open, can: possible("seller", order, paid, now), may: possible("customer", order, paid, now), payable: Boolean(payments) && payable(order, paid) };
  };
  const payable = (order, paid) => !["done", "cancelled"].includes(order.status) && !moneyOf(order, paid).paid;

  async function place({ id, items }) {
    const now = clock();
    const order = newOrder({ id, desk, items: priced(items, menu), now });
    if ((await store.countSince(desk, startOfDay(now))) >= ceiling) throw new Refusal("full", "orders today");
    if (await store.add(order)) await live.changed(order);
    // The same order sent twice is one order. Another one may not take its place.
    else if (JSON.stringify((await store.order(id)).items) !== JSON.stringify(order.items)) throw new Refusal("conflict", "id in use");
  }

  // `role` is what they may do, `who` is written down.
  async function change(role, { id, on, name, who }) {
    const { order, paid } = await find(id, on);
    const next = act(role, name, order, paid, clock());
    if (!(await store.save(next, { at: clock(), who, what: name }))) throw new Refusal("conflict", "changed meanwhile");
    await live.changed(next);
    return view({ order: next, paid });
  }

  // A code to pay with. While one is open it is the same one.
  async function pay(id, page) {
    if (!payments) throw new Refusal("unknown", "payment");
    const now = clock();
    const { order, paid } = await find(id);
    if (!payable(order, paid)) throw new Refusal("conflict", "nothing to pay");
    if (!paid.some((p) => !p.paidAt && p.expiresAt > now)) {
      const { reference, qr, expiresAt } = await payments.create({ orderId: id, amount: order.total, now, page });
      await store.addPayment({ reference, orderId: id, company: payments.name, amount: order.total, qr, createdAt: now, expiresAt, paidAt: null });
      await live.changed(order);
    }
    return view(await find(id));
  }

  // The payment company says something. It may say it twice, late, or for an order that is no more.
  async function receive(request) {
    if (!payments) throw new Refusal("unknown", "payment");
    const news = await payments.read(request, clock());
    const payment = await store.payment(news.reference);
    if (!payment || payment.company !== payments.name) throw new Refusal("unknown", "payment");
    if (news.amount !== payment.amount) throw new Refusal("invalid", "amount");
    if (!news.paid) return;
    await store.markPaid(payment, { at: clock(), who: payments.name, what: "qris" });
    await live.changed(await confirm(payment.orderId));
  }
  // Whoever paid has ordered. If this fails the company sends its news again, and it is tried again.
  async function confirm(id) {
    for (let i = 0; i < TRIES; i++) {
      const { order, paid } = await find(id);
      if (order.status !== "waiting") return order;
      const next = act("seller", "accept", order, paid, clock());
      if (await store.save(next, { at: clock(), who: payments.name, what: "accept" })) return next;
    }
    throw new Refusal("conflict", "changed meanwhile");
  }

  async function list(on) {
    const now = clock();
    if (on === "contoh") await store.renew(samples(menu, now));
    const orders = (await store.recent(on, startOfDay(now))).map((order) => settled(order, now));
    const paid = await store.paymentsOf(orders.map((o) => o.id));
    return {
      summary: summary(orders, startOfDay(now)),
      orders: orders.map((order) => view({ order, paid: paid.filter((p) => p.orderId === order.id) })),
    };
  }

  // Once a night: writes down what time alone has ended, and forgets old demo orders.
  async function tidy() {
    const now = clock();
    for (const order of await store.unfinished()) {
      const next = settled(order, now);
      if (next !== order) await store.save(next, { at: next.endedAt, who: "timer", what: next.status === "done" ? "finish" : "cancel" });
    }
    await store.forget("contoh", now - DAY);
  }

  return {
    place,
    pay,
    receive,
    list,
    tidy,
    changeAsSeller: (id, on, name, who) => change("seller", { id, on, name, who }),
    changeAsCustomer: (id, name) => change("customer", { id, name, who: "customer" }),
    see: async (id, on) => view(await find(id, on)),
  };
}
