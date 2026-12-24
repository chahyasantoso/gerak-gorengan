// Answers, and the headers that every answer carries.
import { Refusal } from "../rules/refusal.js";

const STATUS = { invalid: 400, forbidden: 403, unknown: 404, conflict: 409, busy: 429, full: 503 };

const ALWAYS = {
  "cache-control": "no-store",
  "cross-origin-resource-policy": "same-origin",
  "referrer-policy": "no-referrer", // an order's address is its key: it is never told to another site
  "strict-transport-security": "max-age=31536000",
  "x-content-type-options": "nosniff",
};
// The order page and the dashboard run our own files and nothing else, and no site can put them in a frame.
const PAGE = {
  "content-security-policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "cross-origin-opener-policy": "same-origin",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
  "x-robots-tag": "noindex",
};

export const json = (value, status = 200) => Response.json(value, { status, headers: ALWAYS });

export async function page(assets, path, request) {
  const file = await assets.fetch(new URL(path, request.url));
  return new Response(file.body, { status: file.status, headers: { "content-type": "text/html; charset=utf-8", ...ALWAYS, ...PAGE } });
}

// A refusal says only its kind. Anything else is our own mistake: it is logged here and kept from the visitor.
export function failure(error) {
  if (error instanceof Refusal) return json({ error: error.reason }, STATUS[error.reason]);
  console.error(error);
  return json({ error: "broken" }, 500);
}
