// "Pesan": makes an order of what is in the bag. The browser makes the order's id, so that a second try after a lost
// answer is the same order and not another one.
import { orderPage } from "./over/paths.js";
import { call } from "./shared/api.js";
import { orders } from "./shared/phone.js";

const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32, so that a random byte falls evenly on them
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => LETTERS[byte % LETTERS.length]).join("");

export function createOrdering() {
  let trying = null; // { id, items } of the last try

  // Saves an order of `items` ({ pisang: 2 }) and returns the address of its page. Throws an ApiError.
  return async function place(items) {
    if (JSON.stringify(trying?.items) !== JSON.stringify(items)) trying = { id: newId(), items };
    const { id } = trying;
    await call("/api/orders", { id, items });
    trying = null;
    orders.add(id);
    return orderPage(id);
  };
}
