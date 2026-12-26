// The database (Cloudflare D1). Values always travel beside the query, never inside it.
const FIELDS = {
  id: "id",
  desk: "desk",
  items: "items",
  total: "total",
  status: "status",
  createdAt: "created_at",
  atCartAt: "at_cart_at",
  acceptedAt: "accepted_at",
  readyAt: "ready_at",
  endedAt: "ended_at",
  cashAt: "cash_at",
  refunded: "refunded",
  version: "version",
};
const toOrder = (row) => row && { ...Object.fromEntries(Object.entries(FIELDS).map(([key, column]) => [key, row[column]])), items: JSON.parse(row.items) };
const toPayment = (row) =>
  row && {
    reference: row.reference,
    orderId: row.order_id,
    company: row.company,
    amount: row.amount,
    qr: row.qr,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    paidAt: row.paid_at,
  };
const PAGE = 200; // orders on the dashboard at most
const AT_ONCE = 90; // values in one query; D1 takes 100

export function createStore(db) {
  const insert = (order) =>
    db
      .prepare(`INSERT OR IGNORE INTO orders (${Object.values(FIELDS).join(", ")}) VALUES (${Object.keys(FIELDS).map(() => "?").join(", ")})`)
      .bind(...Object.keys(FIELDS).map((key) => (key === "items" ? JSON.stringify(order.items) : order[key])));

  return {
    order: async (id) => toOrder(await db.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first()),

    async countSince(desk, since) {
      return db.prepare("SELECT count(*) AS n FROM orders WHERE desk = ? AND created_at >= ?").bind(desk, since).first("n");
    },

    // False when there is one with this id.
    async add(order) {
      const [added] = await db.batch([
        insert(order),
        db
          .prepare("INSERT INTO events (order_id, at, who, what) SELECT id, ?, 'customer', 'place' FROM orders WHERE id = ? AND NOT EXISTS (SELECT 1 FROM events WHERE order_id = ?)")
          .bind(order.createdAt, order.id, order.id),
      ]);
      return added.meta.changes === 1;
    },

    // Writes the changed order and the event, both or neither. False when the order was changed by somebody else since
    // it was read.
    async save(order, event) {
      const [, saved] = await db.batch([
        db.prepare("INSERT INTO events (order_id, at, who, what) SELECT id, ?, ?, ? FROM orders WHERE id = ? AND version = ?").bind(event.at, event.who, event.what, order.id, order.version),
        db
          .prepare("UPDATE orders SET status = ?, at_cart_at = ?, accepted_at = ?, ready_at = ?, ended_at = ?, cash_at = ?, refunded = ?, version = version + 1 WHERE id = ? AND version = ?")
          .bind(order.status, order.atCartAt, order.acceptedAt, order.readyAt, order.endedAt, order.cashAt, order.refunded, order.id, order.version),
      ]);
      return saved.meta.changes === 1;
    },

    // A desk's orders since a time, and older ones that are not finished. Newest first.
    async recent(desk, since) {
      const { results } = await db
        .prepare("SELECT * FROM orders WHERE desk = ?1 AND (created_at >= ?2 OR status IN ('waiting', 'frying', 'ready')) ORDER BY created_at DESC LIMIT ?3")
        .bind(desk, since, PAGE)
        .all();
      return results.map(toOrder);
    },
    async unfinished() {
      const { results } = await db.prepare("SELECT * FROM orders WHERE status IN ('waiting', 'ready')").all();
      return results.map(toOrder);
    },
    forget: (desk, before) => db.prepare("DELETE FROM orders WHERE desk = ? AND created_at < ?").bind(desk, before).run(),

    // Puts these orders in the place of their older selves, once the newest of those is stale.
    async renew({ orders, staleBefore }) {
      const newest = await db.prepare("SELECT created_at FROM orders WHERE id = ?").bind(orders[0].id).first("created_at");
      if (newest !== null && newest >= staleBefore) return;
      await db.batch(orders.flatMap((order) => [db.prepare("DELETE FROM orders WHERE id = ?").bind(order.id), insert(order)]));
    },

    async paymentsOf(ids) {
      const parts = Array.from({ length: Math.ceil(ids.length / AT_ONCE) }, (_, k) => ids.slice(k * AT_ONCE, (k + 1) * AT_ONCE));
      if (!parts.length) return [];
      const answers = await db.batch(parts.map((part) => db.prepare(`SELECT * FROM payments WHERE order_id IN (${part.map(() => "?").join(", ")}) ORDER BY created_at`).bind(...part)));
      return answers.flatMap(({ results }) => results.map(toPayment));
    },
    payment: async (reference) => toPayment(await db.prepare("SELECT * FROM payments WHERE reference = ?").bind(reference).first()),
    addPayment: (p) =>
      db
        .prepare("INSERT INTO payments (reference, order_id, company, amount, qr, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(p.reference, p.orderId, p.company, p.amount, p.qr, p.createdAt, p.expiresAt)
        .run(),
    // Counts once, however often it is said.
    markPaid: ({ reference, orderId }, event) =>
      db.batch([
        db.prepare("INSERT INTO events (order_id, at, who, what) SELECT ?, ?, ?, ? FROM payments WHERE reference = ? AND paid_at IS NULL").bind(orderId, event.at, event.who, event.what, reference),
        db.prepare("UPDATE payments SET paid_at = ? WHERE reference = ? AND paid_at IS NULL").bind(event.at, reference),
      ]),
  };
}
