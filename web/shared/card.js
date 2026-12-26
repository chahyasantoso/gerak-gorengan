// One order in a list: a card while it runs, a line once it has ended. `order.id` is the id of its link.
import { rupiah } from "../content.js";
import { orderPage } from "../over/paths.js";
import { make, picture } from "./dom.js";
import { STATUS, labelOf, piecesOf, stageOf, timeOf } from "./words.js";

function code(order, parent) {
  const link = make("a", "code", parent, order.code);
  link.href = orderPage(order.id);
  link.ariaLabel = `Pesanan ${order.code}, buka halamannya`;
}
const money = ({ paid, owed }) => (owed ? `kembalikan ${rupiah(owed)}` : paid ? "lunas" : "belum dibayar");
const wordsOf = (order) => [timeOf(order.times.waiting), `${piecesOf(order.items)} potong`, rupiah(order.total), stageOf(order) !== "choosing" && money(order)];

export function cardOf(order) {
  const card = make("article", "card");
  card.dataset.status = stageOf(order);
  const head = make("div", "head", card);
  code(order, head);
  make("span", "tag", head, STATUS[stageOf(order)]);
  make("p", "", card, wordsOf(order).filter(Boolean).join(" · "));
  const food = make("ul", "food", card);
  for (const { id, count } of order.items) {
    const item = make("li", "", food);
    picture(`${id}-1`, "", item).alt = labelOf(id);
    make("span", "", item, `×${count}`);
  }
  return card;
}

export function endedOf(order) {
  const line = make("li");
  code(order, line);
  make("span", "", line, order.owed ? `${STATUS[order.status]}, ${money(order)}` : STATUS[order.status]);
  make("span", "", line, rupiah(order.total));
  return line;
}
