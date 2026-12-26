// The ticket in Bungkus of an order that nobody has said how to pay yet: a way back to its page, above the list of the new
// bag. The two stay apart, so that nobody pays for the same gorengan twice. "Bayar di gerobak" is an answer too: no ticket then.
import { rupiah } from "./content.js";
import { ORDERS_PAGE, orderPage } from "./over/paths.js";
import { stageOf, timeOf } from "./shared/words.js";

// What the ticket says for these orders, or null.
export function ticketOf(orders) {
  const unpaid = orders.filter((order) => stageOf(order) === "choosing");
  if (!unpaid.length) return null;
  const total = rupiah(unpaid.reduce((sum, order) => sum + order.total, 0));
  const until = timeOf(Math.min(...unpaid.map((order) => order.cancelsAt)));
  const [{ id, code }] = unpaid;
  if (unpaid.length === 1) return { href: orderPage(id), big: code, total, then: `Batal sendiri jam ${until}`, act: "Bayar", read: `Pesanan ${code}` };
  return { href: ORDERS_PAGE, big: `${unpaid.length} pesanan`, total, then: `Yang pertama batal sendiri jam ${until}`, act: "Lihat", read: `${unpaid.length} pesanan` };
}

// `onChange(shown)` is told when the ticket comes or goes.
export function makeTicket({ make, parent, onChange }) {
  const ticket = make("a", "ticket", parent);
  ticket.hidden = true;
  return (orders) => {
    const says = ticketOf(orders);
    ticket.hidden = !says;
    onChange(Boolean(says));
    if (!says) return;
    ticket.href = says.href;
    ticket.setAttribute("aria-label", `${says.read} belum dibayar, ${says.total} rupiah. ${says.then}. ${says.act}`);
    ticket.replaceChildren();
    const part = make("span", "says", ticket);
    make("span", "", part).textContent = "Belum dibayar";
    const row = make("span", "what", part);
    make("b", "", row).textContent = says.big;
    make("b", "", row).textContent = says.total;
    make("span", "", part).textContent = says.then;
    make("span", "act", ticket).textContent = says.act;
  };
}
