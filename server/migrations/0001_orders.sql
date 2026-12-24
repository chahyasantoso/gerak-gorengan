-- Times are milliseconds since 1970. No table holds a name, a phone number or an address: those stay in WhatsApp.
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  desk TEXT NOT NULL CHECK (desk IN ('contoh', 'dapur')),
  items TEXT NOT NULL, -- JSON: [{ id, count, price }], with the prices of that moment
  total INTEGER NOT NULL CHECK (total > 0),
  status TEXT NOT NULL CHECK (status IN ('waiting', 'frying', 'ready', 'done', 'cancelled')),
  created_at INTEGER NOT NULL,
  accepted_at INTEGER,
  ready_at INTEGER,
  ended_at INTEGER,
  cash_at INTEGER, -- the seller said that it was paid
  refunded INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1 -- goes up with every change, so that two at once cannot overwrite each other
) STRICT;
CREATE INDEX orders_by_time ON orders (desk, created_at);
CREATE INDEX orders_by_status ON orders (desk, status);

CREATE TABLE payments (
  reference TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  qr TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  paid_at INTEGER
) STRICT;
CREATE INDEX payments_by_order ON payments (order_id);

-- Who changed what, and when.
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  who TEXT NOT NULL,
  what TEXT NOT NULL
) STRICT;
CREATE INDEX events_by_order ON events (order_id);
