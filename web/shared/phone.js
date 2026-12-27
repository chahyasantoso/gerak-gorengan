// What this phone remembers: the bag, and the orders that were made on it. There is no account, so a browser that is
// cleared forgets them; the link to an order works anywhere.
import { ITEMS } from "../content.js";

const BAG = "gorengan.bungkus";
const ORDERS = "gorengan.pesanan";
const MOST = 20; // orders, newest first

const memory = {}; // some browsers allow no storage: then it is remembered only while the page is open
function read(key) {
  if (key in memory) return memory[key];
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    delete memory[key];
  } catch {
    memory[key] = value;
  }
}

// The bag is { pisang: 2, tahu: 1 }.
export const bag = {
  items() {
    const kept = read(BAG) ?? {};
    return Object.fromEntries(ITEMS.map(({ id }) => [id, kept[id]]).filter(([, n]) => Number.isInteger(n) && n > 0));
  },
  keep: (items) => write(BAG, items),
  empty: () => write(BAG, {}),
  // The items of an order, once more.
  add(items) {
    const all = bag.items();
    for (const { id, count } of items) all[id] = (all[id] ?? 0) + count;
    bag.keep(all);
  },
};

// The ids of the orders' links.
export const orders = {
  all() {
    const kept = read(ORDERS);
    return Array.isArray(kept) ? kept.filter((id) => /^[2-9A-Z]{16}$/.test(id)) : [];
  },
  add: (id) => write(ORDERS, [id, ...orders.all().filter((other) => other !== id)].slice(0, MOST)),
  drop: (id) => write(ORDERS, orders.all().filter((other) => other !== id)),
};
