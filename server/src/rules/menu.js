// What can be ordered, and for how much. The prices are the shop's, never those a browser sends.
import { Refusal } from "./refusal.js";

export const MOST = 100; // pieces in one order

// `wanted` is what a browser asks for: { pisang: 2, tahu: 1 }. Returns [{ id, count, price }] in menu order.
export function priced(wanted, menu) {
  if (!wanted || typeof wanted !== "object" || Array.isArray(wanted)) throw new Refusal("invalid", "items");
  const known = menu.filter(({ id }) => Object.hasOwn(wanted, id));
  const items = known.map(({ id, price }) => ({ id, count: wanted[id], price }));
  const fine = items.length > 0 && known.length === Object.keys(wanted).length && items.every(({ count }) => Number.isInteger(count) && count > 0);
  if (!fine || items.reduce((sum, { count }) => sum + count, 0) > MOST) throw new Refusal("invalid", "items");
  return items;
}
