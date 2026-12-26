// The written part of the order page: code, steps, list, payment, what the customer can do, and the seller's buttons.
import { rupiah } from "../content.js";
import { actionButtons, sureButton } from "../shared/actions.js";
import { busy, button, make } from "../shared/dom.js";
import { isRunning, labelOf, stageOf, timeOf } from "../shared/words.js";
import { drawQr } from "./qr.js";

const SAYS = {
  choosing: "Pilih cara bayarnya, lalu pesananmu digoreng.",
  waiting: "Penjual sebentar lagi menerima pesananmu. Bayarnya nanti di gerobak.",
  frying: "Pesananmu lagi di wajan. Sabar sebentar.",
  ready: "Pesananmu sudah siap. Ambil di gerobak selagi panas dan sebut kodenya.",
  done: "Terima kasih sudah jajan. Sampai besok!",
  cancelled: "Pesanan ini batal.",
};
const STEPS = [
  ["waiting", "Pesanan masuk"],
  ["frying", "Digoreng"],
  ["ready", "Siap diambil"],
  ["done", "Selesai"],
];

function steps({ times, status }, parent) {
  const list = make("ol", "steps", parent);
  const shown = status === "cancelled" ? [...STEPS.filter(([name]) => times[name]), ["cancelled", "Batal"]] : STEPS;
  for (const [name, text] of shown) {
    const line = make("li", times[name] ? "was" : "later", list);
    if (name === status) line.ariaCurrent = "step";
    make("span", "", line, text);
    if (times[name]) make("time", "", line, timeOf(times[name]));
  }
}

function list({ items, total }, parent) {
  const dl = make("dl", "items", parent);
  const line = (name, amount, className) => {
    const div = make("div", className, dl);
    make("dt", "", div, name);
    make("dd", "", div, rupiah(amount));
  };
  for (const { id, count, price } of items) line(`${labelOf(id)} ×${count}`, count * price);
  line("Total", total, "sum");
}

// A button that also says what comes of it.
function way(text, then, className, parent, press) {
  const el = button(text, `pill way ${className}`, parent, () => busy(el, press));
  make("small", "", el, then);
}

function payment({ paid, owed, payable, may, payment: open, total }, parent, { pay, payContoh, choose }) {
  const box = make("section", "pay", parent);
  if (owed) make("p", "owed", box, `Uangmu ${rupiah(owed)} akan dikembalikan. Sebut kodenya di gerobak.`);
  if (paid) make("span", "tag", box, "Sudah dibayar");
  if (payable && open) code(open, total, box, payContoh);
  else if (payable) way("Bayar pakai QRIS", may.includes("atCart") ? "Langsung digoreng" : "Atau nanti di gerobak", "", box, pay);
  if (may.includes("atCart")) way("Bayar di gerobak", "Digoreng setelah diterima penjual", "quiet", box, () => choose("atCart"));
}

function code(open, total, parent, payContoh) {
  const paper = make("div", "paper", parent);
  drawQr(open.qr, `Kode QR untuk membayar ${rupiah(total)} rupiah`, paper);
  make("p", "", paper, `Bayar ${rupiah(total)}. Kodenya berlaku sampai ${timeOf(open.expiresAt)}.`);
  if (!open.reference) return;
  const el = button("Bayar (contoh)", "pill", paper, () => busy(el, () => payContoh(open.reference, total)));
  make("p", "", paper, "Ini pembayaran contoh, tidak ada uang sungguhan.").style.margin = "12px 0 0";
}

export function writeTicket(root, order, does) {
  root.replaceChildren();
  make("p", "code", root, order.code);
  make("p", "says", root, SAYS[stageOf(order)]);
  if (order.can) {
    const box = make("section", "paper seller", root);
    make("h2", "", box, order.desk === "contoh" ? "Penjual (contoh)" : "Penjual");
    if (order.can.length) actionButtons(order, box, does.act);
    else make("p", "", box, "Tidak ada yang perlu dilakukan.");
    box.style.marginBottom = "18px";
  }
  // Whoever still has to choose how to pay finds that first.
  const parts = stageOf(order) === "choosing" ? [payment, steps, list] : [steps, list, payment];
  for (const part of parts) part(order, root, does);
  if (order.may.includes("cancel")) sureButton("Batalkan pesanan", "Yakin batal?", root, () => does.choose("cancel"));
  if (!isRunning(order)) button("Pesan lagi", "plain", root, does.again);
  if (order.desk === "contoh") button(order.can ? "Lihat sebagai pembeli" : "Lihat sebagai penjual (contoh)", "plain", root, does.turn);
}
