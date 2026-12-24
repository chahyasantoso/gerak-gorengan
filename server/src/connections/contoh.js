// The pretend payment company, for the demo. It does what a real one does: it makes a code for each order and sends a
// signed notification when that is paid. No money moves. A real company takes its place with a file that offers the same
// `name`, `create` and `read` (and no `payNow`).
import { Refusal } from "../rules/refusal.js";

const LASTS = 15 * 60 * 1000; // how long a code can be paid
const LATE = 5 * 60 * 1000; // how old a notification may be
const text = new TextEncoder();
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const bytes = (string) => Uint8Array.from(string.match(/../g) ?? [], (pair) => parseInt(pair, 16));

export function createContoh(secret) {
  if (!secret || secret.length < 32) throw new Error("CONTOH_KEY must have at least 32 characters");
  const key = crypto.subtle.importKey("raw", text.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const signed = (time, body) => text.encode(`${time}.${body}`);

  return {
    name: "contoh",

    // The code opens the order's page: whoever scans it can press "Bayar (contoh)" there. No bank app can pay it.
    async create({ now, page }) {
      return { reference: crypto.randomUUID(), qr: page, expiresAt: now + LASTS };
    },

    // Checks that a notification is genuine and returns what it says.
    async read(request, now) {
      const time = request.headers.get("x-time") ?? "";
      const signature = request.headers.get("x-signature") ?? "";
      const body = await request.text();
      const fresh = Math.abs(now - Number(time)) <= LATE;
      const genuine = /^[0-9a-f]{64}$/.test(signature) && (await crypto.subtle.verify("HMAC", await key, bytes(signature), signed(time, body)));
      if (!fresh || !genuine) throw new Refusal("forbidden", "signature");
      const { reference, amount, status } = JSON.parse(body);
      return { reference, amount, paid: status === "paid" };
    },

    // The customer's bank app: pays a code by sending the notification. Only the pretend company has this.
    async payNow({ reference, amount }, url, now) {
      const body = JSON.stringify({ reference, amount, status: "paid" });
      const signature = hex(await crypto.subtle.sign("HMAC", await key, signed(now, body)));
      return new Request(url, { method: "POST", body, headers: { "content-type": "application/json", "x-time": String(now), "x-signature": signature } });
    },
  };
}
