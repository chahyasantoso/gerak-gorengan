// What the pages get to see of an order. Written out field by field, so that nothing new leaks by itself.
import { cancelsAt, codeOf } from "../rules/order.js";

export const forCustomer = ({ order, money, open, payable, may }, pretend) => ({
  code: codeOf(order.id),
  desk: order.desk,
  items: order.items,
  total: order.total,
  status: order.status,
  atCart: Boolean(order.atCartAt),
  times: { waiting: order.createdAt, frying: order.acceptedAt, ready: order.readyAt, [order.status === "cancelled" ? "cancelled" : "done"]: order.endedAt },
  cancelsAt: cancelsAt(order),
  paid: money.paid,
  owed: money.owed,
  payable,
  may,
  payment: open && { qr: open.qr, expiresAt: open.expiresAt, reference: pretend ? open.reference : undefined },
});

export const forSeller = (view, pretend) => ({ ...forCustomer(view, pretend), id: view.order.id, can: view.can });
