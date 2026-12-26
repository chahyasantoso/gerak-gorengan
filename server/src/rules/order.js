// What an order is and what may happen to it. No database, no web, no clock: the time comes in as `now`.
import { Refusal } from "./refusal.js";

const HOUR = 60 * 60 * 1000;
export const UNDECIDED = 1 * HOUR; // after which an order is cancelled that has no way to pay yet
export const UNANSWERED = 3 * HOUR; // and one that the seller has not accepted
export const UNCOLLECTED = 2 * HOUR; // after which an order that is ready counts as finished

// The steps, and the field that keeps when each was taken.
const STEPS = {
  accept: { from: ["waiting"], to: "frying", at: "acceptedAt" },
  ready: { from: ["frying"], to: "ready", at: "readyAt" },
  finish: { from: ["ready"], to: "done", at: "endedAt" },
  cancel: { from: ["waiting", "frying", "ready"], to: "cancelled", at: "endedAt" },
};

// Link ids are 16 of these 32 characters, 80 random bits. None of them looks like another.
const LINK = /^[2-9A-HJ-NP-Z]{16}$/;
export const isLink = (id) => typeof id === "string" && LINK.test(id);
export const codeOf = (id) => id.slice(0, 4); // what people say to each other

export function newOrder({ id, desk, items, now }) {
  if (!isLink(id)) throw new Refusal("invalid", "id");
  return {
    id,
    desk,
    items,
    total: items.reduce((sum, item) => sum + item.count * item.price, 0),
    status: "waiting",
    createdAt: now,
    atCartAt: null,
    acceptedAt: null,
    readyAt: null,
    endedAt: null,
    cashAt: null,
    refunded: 0,
    version: 1,
  };
}

// When an order that waits is cancelled by itself, or null.
export const cancelsAt = ({ status, createdAt, atCartAt }) => (status === "waiting" ? createdAt + (atCartAt ? UNANSWERED : UNDECIDED) : null);

// The order as it is now: time alone ends one that nobody answers or collects.
export function settled(order, now) {
  const end = cancelsAt(order);
  if (end !== null && now >= end) return step(order, "cancel", end);
  if (order.status === "ready" && now >= order.readyAt + UNCOLLECTED) return step(order, "finish", order.readyAt + UNCOLLECTED);
  return order;
}

function step(order, name, now) {
  const { from, to, at } = STEPS[name];
  if (!from.includes(order.status)) throw new Refusal("conflict", `${name} while ${order.status}`);
  return { ...order, status: to, [at]: now };
}

// Where the money stands. `payments` are those of this order. Money for a cancelled order, or paid twice, is owed back.
export function moneyOf(order, payments) {
  const byQris = payments.filter((p) => p.paidAt).reduce((sum, p) => sum + p.amount, 0);
  const due = order.status === "cancelled" ? 0 : order.total;
  const kept = byQris + (order.cashAt ? order.total : 0) - order.refunded;
  return { paid: due > 0 && kept >= due, owed: Math.max(0, kept - due) };
}

// All that each can do. An action takes the order, its money and the time, and returns the changed order.
const SELLER = {
  accept: (order, money, now) => step(order, "accept", now),
  ready: (order, money, now) => step(order, "ready", now),
  finish: (order, money, now) => step(order, "finish", now),
  cancel: (order, money, now) => step(order, "cancel", now),
  // Paid at the cart or on the stall's own QRIS. Whoever paid has ordered.
  paid(order, money, now) {
    if (money.paid || order.status === "cancelled") throw new Refusal("conflict", "nothing to pay");
    return { ...(order.status === "waiting" ? step(order, "accept", now) : order), cashAt: now };
  },
  refunded(order, money) {
    if (!money.owed) throw new Refusal("conflict", "nothing to give back");
    return { ...order, refunded: order.refunded + money.owed };
  },
};
const CUSTOMER = {
  atCart(order, money, now) {
    if (order.status !== "waiting" || order.atCartAt) throw new Refusal("conflict", "already chosen");
    return { ...order, atCartAt: now };
  },
  // Until it is in the wok.
  cancel(order, money, now) {
    if (order.status !== "waiting") throw new Refusal("conflict", `cancel while ${order.status}`);
    return step(order, "cancel", now);
  },
};
const ACTIONS = { seller: SELLER, customer: CUSTOMER };

export function act(role, name, order, payments, now) {
  if (!Object.hasOwn(ACTIONS[role], name)) throw new Refusal("invalid", "action");
  return ACTIONS[role][name](order, moneyOf(order, payments), now);
}

export function possible(role, order, payments, now) {
  return Object.keys(ACTIONS[role]).filter((name) => {
    try {
      return Boolean(act(role, name, order, payments, now));
    } catch {
      return false;
    }
  });
}

// The day so far. Only confirmed orders count.
export function summary(orders, since) {
  const sold = orders.filter((o) => o.createdAt >= since && ["frying", "ready", "done"].includes(o.status));
  const pieces = {};
  for (const { id, count } of sold.flatMap((o) => o.items)) pieces[id] = (pieces[id] ?? 0) + count;
  const [best = null] = Object.keys(pieces).sort((a, b) => pieces[b] - pieces[a]);
  return { count: sold.length, total: sold.reduce((sum, o) => sum + o.total, 0), best };
}

const JAKARTA = 7 * HOUR; // ahead of UTC, all year
export const startOfDay = (now) => Math.floor((now + JAKARTA) / (24 * HOUR)) * 24 * HOUR - JAKARTA;
