// The written part of the order page: code, steps, list, payment, and the seller's buttons.
import { rupiah } from "/content.js";
import { actionButtons } from "/shared/actions.js";
import { busy, button, make } from "/shared/dom.js";
import { labelOf, timeOf } from "/shared/words.js";
import { drawQr } from "./qr.js";

const SAYS = {
  waiting: "Penjual menerima pesananmu lewat WhatsApp. Pastikan pesannya sudah terkirim.",
  frying: "Pesananmu lagi di wajan. Sabar sebentar.",
  ready: "Pesananmu sudah siap. Ambil di gerobak selagi panas dan sebut kodenya.",
  done: "Terima kasih sudah jajan. Sampai besok!",
  cancelled: "Pesanan ini batal. Kalau ini keliru, tanya penjual lewat WhatsApp.",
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

function payment({ paid, owed, payable, payment: open, total }, parent, { pay, payContoh }) {
  const box = make("section", "pay", parent);
  if (owed) make("p", "owed", box, `Uangmu ${rupiah(owed)} akan dikembalikan. Hubungi penjual lewat WhatsApp.`);
  if (paid) make("span", "tag", box, "Sudah dibayar");
  if (!payable) return;
  if (!open) {
    const el = button("Bayar pakai QRIS", "pill", box, () => busy(el, pay));
    make("p", "", box, "Atau bayar di gerobak waktu ambil.");
    return;
  }
  const paper = make("div", "paper", box);
  drawQr(open.qr, `Kode QR untuk membayar ${rupiah(total)} rupiah`, paper);
  make("p", "", paper, `Bayar ${rupiah(total)}. Kodenya berlaku sampai ${timeOf(open.expiresAt)}.`);
  if (!open.reference) return;
  const el = button("Bayar (contoh)", "pill", paper, () => busy(el, () => payContoh(open.reference, total)));
  make("p", "", paper, "Ini pembayaran contoh, tidak ada uang sungguhan.").style.margin = "12px 0 0";
}

export function writeTicket(root, order, does) {
  root.replaceChildren();
  make("p", "code", root, order.code);
  make("p", "says", root, SAYS[order.status]);
  if (order.can) {
    const box = make("section", "paper seller", root);
    make("h2", "", box, order.desk === "contoh" ? "Penjual (contoh)" : "Penjual");
    if (order.can.length) actionButtons(order, box, does.act);
    else make("p", "", box, "Tidak ada yang perlu dilakukan.");
    box.style.marginBottom = "18px";
  }
  steps(order, root);
  list(order, root);
  payment(order, root, does);
  if (order.desk === "contoh") button(order.can ? "Lihat sebagai pembeli" : "Lihat sebagai penjual (contoh)", "plain", root, does.turn);
}
