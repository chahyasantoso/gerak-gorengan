// The orders of this phone that are under way, newest first, as the server tells them. The menu, the end of the story
// and Bungkus all show something of them, so one place asks for all.
import { call } from "./api.js";
import { oneAtATime } from "./live.js";
import { orders } from "./phone.js";
import { isRunning } from "./words.js";

const ASK = 15_000; // ms between questions, while there is one
const RECENT = 3 * 60 * 60 * 1000; // it does not look further back than to the first order older than this
const listeners = [];
const ended = new Set(); // ids that need not be asked for again
let running = [];
let asked = false;

const ask = oneAtATime(async () => {
  const found = [];
  for (const id of orders.all()) {
    if (ended.has(id)) continue;
    try {
      const order = await call(`/api/orders/${id}`);
      if (isRunning(order)) found.push({ ...order, id });
      else ended.add(id);
      if (order.times.waiting < Date.now() - RECENT) break;
    } catch (error) {
      if (error.reason !== "unknown") return; // no signal: what was known may still be so
      orders.drop(id);
    }
  }
  if (asked && JSON.stringify(found) === JSON.stringify(running)) return;
  asked = true;
  running = found;
  for (const tell of listeners) tell(running);
});

let watching = false;
function watch() {
  if (watching) return;
  watching = true;
  ask();
  setInterval(() => running.length && !document.hidden && ask(), ASK);
  document.addEventListener("visibilitychange", () => document.hidden || ask());
  addEventListener("pageshow", ({ persisted }) => persisted && ask());
}

// `tell(orders)` is called with the list as soon as it is known, and whenever it changes.
export function onRunning(tell) {
  listeners.push(tell);
  if (asked) tell(running);
  watch();
}

// Asks again now: an order was just made, or one of the order pages closed.
export function askRunning() {
  if (watching) ask();
}
