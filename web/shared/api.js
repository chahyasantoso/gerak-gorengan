// How the order page and the dashboard talk to the server.
export class ApiError extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason; // see server/src/web/respond.js, or "offline"
  }
}

const PATIENCE = 15_000; // ms. A signal that is there but carries nothing is none.

export async function call(path, body) {
  const how = body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  let answer;
  try {
    // A login page in place of an answer is no answer: it is not followed.
    answer = await fetch(path, { ...how, redirect: "manual", signal: AbortSignal.timeout?.(PATIENCE) });
  } catch {
    throw new ApiError("offline");
  }
  if (answer.type === "opaqueredirect") throw new ApiError("forbidden");
  const value = await answer.json().catch(() => null);
  if (!answer.ok || !value) throw new ApiError(value?.error ?? "broken");
  return value;
}

// What to tell the visitor when it did not work.
const SAID = {
  offline: "Sinyalnya hilang. Coba lagi, ya.",
  busy: "Pelan-pelan, ya. Coba lagi sebentar lagi.",
  conflict: "Pesanan ini baru saja berubah.",
  forbidden: "Masuk dulu sebagai penjual.",
  unknown: "Pesanan ini tidak ada.",
};
export const saidOf = ({ reason }) => SAID[reason] ?? "Kompornya tidak mau menyala. Coba lagi.";
