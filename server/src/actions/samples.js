// The demo's own orders, so that its dashboard is never empty: one of each kind, made a few minutes ago.
import { priced } from "../rules/menu.js";
import { act, newOrder } from "../rules/order.js";

const MINUTE = 60 * 1000;
export const FRESH = 90 * MINUTE; // after which they are made anew

const SAMPLES = [
  { id: "H5NBCCCCCCCCCCCC", items: { mendoan: 3 }, age: 1, steps: [] },
  { id: "K7P4CCCCCCCCCCCC", items: { pisang: 2, bakwan: 2, tahu: 2 }, age: 3, steps: ["atCart"] },
  { id: "M2XQCCCCCCCCCCCC", items: { cireng: 3, tahu: 2 }, age: 12, steps: ["accept"] },
  { id: "T9RDCCCCCCCCCCCC", items: { risoles: 4 }, age: 25, steps: ["paid", "ready"] },
  { id: "W3HNCCCCCCCCCCCC", items: { bakwan: 6, mendoan: 4 }, age: 48, steps: ["paid", "ready", "finish"] },
  { id: "R8VBCCCCCCCCCCCC", items: { bakwan: 5, pisang: 5 }, age: 61, steps: ["paid", "ready", "finish"] },
];

export function samples(menu, now) {
  const orders = SAMPLES.map(({ id, items, age, steps }) => {
    const start = now - age * MINUTE;
    const order = newOrder({ id, desk: "contoh", items: priced(items, menu), now: start });
    return steps.reduce((o, name, k) => act(name === "atCart" ? "customer" : "seller", name, o, [], start + (k + 1) * MINUTE), order);
  });
  return { orders, staleBefore: now - FRESH };
}
