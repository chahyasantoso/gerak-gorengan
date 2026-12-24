// How an order is told, the same on the order page and the dashboard.
import { ITEMS } from "../content.js";

const DISH = Object.fromEntries(ITEMS.map((it) => [it.id, it]));
export const labelOf = (id) => DISH[id]?.label ?? id;

export const STATUS = { waiting: "Belum pasti", frying: "Digoreng", ready: "Siap diambil", done: "Selesai", cancelled: "Batal" };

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
export const piecesOf = (items) => items.reduce((sum, { count }) => sum + count, 0);
