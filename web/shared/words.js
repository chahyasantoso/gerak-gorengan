// How an order is told, the same on every page.
import { ITEMS } from "../content.js";

const DISH = Object.fromEntries(ITEMS.map((it) => [it.id, it]));
export const labelOf = (id) => DISH[id]?.label ?? id;

// Where an order stands for whoever looks at it: one that waits has no way to pay yet, or waits for the seller.
export const stageOf = ({ status, atCart }) => (status === "waiting" && !atCart ? "choosing" : status);
export const isRunning = ({ status }) => ["waiting", "frying", "ready"].includes(status);

export const STATUS = { choosing: "Belum dibayar", waiting: "Menunggu", frying: "Digoreng", ready: "Siap diambil", done: "Selesai", cancelled: "Batal" };

// How the orders under way stand, in a few words. One that is not paid yet comes first: it still needs something.
export function statusOf(orders) {
  const unpaid = orders.filter((order) => stageOf(order) === "choosing");
  if (unpaid.length > 1) return `${unpaid.length} belum dibayar`;
  const order = unpaid[0] ?? orders[0];
  return order ? `${order.code} ${STATUS[stageOf(order)].toLowerCase()}` : "";
}

// What a seller can do, in the order of the buttons. The first that is possible is the main one; `sure` asks once more.
export const ACTIONS = [
  { name: "refunded", text: "Uangnya sudah dikembalikan" },
  { name: "accept", text: "Terima" },
  { name: "ready", text: "Siap diambil" },
  { name: "finish", text: "Sudah diambil" },
  { name: "paid", text: "Sudah dibayar" },
  { name: "cancel", text: "Batal", sure: "Yakin batal?" },
];

const clock = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
export const timeOf = (ms) => clock.format(ms).replace(":", ".");
const day = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
// "Hari ini", "Kemarin" or "24 Des".
export function dayOf(ms, now = Date.now()) {
  const name = day.format(ms);
  if (name === day.format(now)) return "Hari ini";
  return name === day.format(now - 86_400_000) ? "Kemarin" : name;
}
// A count stays on the line of its dish.
export const namesOf = (items) => items.map(({ id, count }) => `${count}\u00a0${labelOf(id).toLowerCase()}`).join(", ");
export const piecesOf = (items) => items.reduce((sum, { count }) => sum + count, 0);
