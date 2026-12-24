// Gives an order from the bag a page of its own (/p/<id>, see server/). The browser makes the id, so WhatsApp opens at once
// with the link in the message, and the order is saved on the side. Without the server there is no link and all else works.
const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32, so that a random byte falls evenly on them
const WAITS = [2_000, 6_000, 20_000, 60_000]; // before each next try to save

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => LETTERS[byte % LETTERS.length]).join("");

// `changed` is called when links become possible.
export function createOrdering(changed) {
  let asked = false;
  let ready = false;
  let id = newId();
  let sent = null; // the bag that was ordered under `id`

  async function ask() {
    asked = true;
    try {
      ready = (await (await fetch("/api/ready")).json()).ready === true;
    } catch {} // no server
    if (ready) changed();
  }

  async function save(body, tries = 0) {
    try {
      const { status } = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
      if (status < 500 && status !== 429) return; // saved, or refused for good
    } catch {} // no signal
    if (tries < WAITS.length) setTimeout(save, WAITS[tries], body, tries + 1);
  }

  return {
    // The page of an order of `items` ({ pisang: 2 }), or null. An order that was sent keeps its page until the bag changes.
    pageOf(items) {
      if (!asked) ask();
      if (!ready) return null;
      if (sent && sent !== JSON.stringify(items)) [id, sent] = [newId(), null];
      return { href: `${location.origin}/p/${id}`, code: id.slice(0, 4), sent: Boolean(sent) };
    },
    place(items) {
      if (!ready || sent) return;
      sent = JSON.stringify(items);
      save(JSON.stringify({ id, items }));
    },
  };
}
