// What every request must pass before it is looked at.
import { Refusal } from "../rules/refusal.js";

const BIGGEST = 2048; // bytes in a request

// A browser says which site a change comes from. Only our own pages may make one, so another site cannot use the
// seller's login behind their back.
export function sameSite(request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) throw new Refusal("forbidden", "origin");
}

// One visitor has a whole range of IPv6 addresses (the last four groups are theirs to choose), so the range counts as one.
export const visitorOf = (ip) => (ip.includes(":") ? [...ip.split("::")[0].split(":"), "", "", ""].slice(0, 4).join(":") : ip);

export async function within(limiter, request) {
  const { success } = await limiter.limit({ key: visitorOf(request.headers.get("cf-connecting-ip") ?? "nobody") });
  if (!success) throw new Refusal("busy", "too many requests");
}

// The request's bytes, or a refusal as soon as there are too many.
async function bodyOf(request) {
  const parts = [];
  let size = 0;
  for await (const part of request.body ?? []) {
    size += part.length;
    if (size > BIGGEST) throw new Refusal("invalid", "too big");
    parts.push(part);
  }
  return new Blob(parts);
}

export async function jsonOf(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new Refusal("invalid", "json only");
  try {
    const value = JSON.parse(await (await bodyOf(request)).text());
    if (value && typeof value === "object") return value;
  } catch (error) {
    if (error instanceof Refusal) throw error;
  }
  throw new Refusal("invalid", "json");
}

// The same request with a body that is known to be small, for whoever has to read it as it was sent.
export const small = async (request) => new Request(request.url, { method: "POST", headers: request.headers, body: await bodyOf(request) });
