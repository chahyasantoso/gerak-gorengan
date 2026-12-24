// One order on the dashboard: a card while it runs, a line once it has ended.
import { rupiah } from "/content.js";
import { actionButtons } from "/shared/actions.js";
import { make, picture } from "/shared/dom.js";
import { STATUS, labelOf, piecesOf, timeOf } from "/shared/words.js";

function code(order, parent) {
  const link = make("a", "code", parent, order.code);
  link.href = `/p/${order.id}`;
  link.target = "_blank";
  link.rel = "noopener";
  link.ariaLabel = `Pesanan ${order.code}, buka halamannya`;
}
const money = ({ paid, owed }) => (owed ? `kembalikan ${rupiah(owed)}` : paid ? "lunas" : "belum dibayar");

export function cardOf(order, act) {
  const card = make("article", "card");
  card.dataset.status = order.status;
  const head = make("div", "head", card);
  code(order, head);
  make("span", "tag", head, STATUS[order.status]);
  make("p", "", card, `${timeOf(order.times.waiting)} · ${piecesOf(order.items)} potong · ${rupiah(order.total)} · ${money(order)}`);
  const food = make("ul", "food", card);
  for (const { id, count } of order.items) {
    const item = make("li", "", food);
    picture(`${id}-1`, "", item).alt = labelOf(id);
    make("span", "", item, `×${count}`);
  }
  actionButtons(order, card, act);
  return card;
}

export function endedOf(order, act) {
  const line = make("li");
  code(order, line);
  make("span", "", line, order.owed ? `${STATUS[order.status]}, ${money(order)}` : STATUS[order.status]);
  make("span", "", line, rupiah(order.total));
  actionButtons(order, line, act);
  return line;
}
