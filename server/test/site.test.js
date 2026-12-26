// The site's side: what the sign at the end says, the ticket of an order that is not paid yet, and the menu's status.
import { describe, expect, it } from "vitest";
import { signOf } from "../../web/hours.js";
import { statusOf } from "../../web/shared/words.js";
import { ticketOf } from "../../web/unpaid.js";

const DAILY = { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], open: "15.00", close: "21.00", timeZone: "Asia/Jakarta" };
const at = (time, day = 26) => Date.parse(`2026-12-${day}T${time}:00+07:00`); // the 26th is a Saturday

describe("the sign", () => {
  it.each([
    ["14:59", "TUTUP", "buka jam 15.00"],
    ["15:00", "BUKA", "sampai 21.00"],
    ["20:59", "BUKA", "sampai 21.00"],
    ["21:00", "TUTUP", "buka besok jam 15.00"],
    ["00:10", "TUTUP", "buka jam 15.00"],
  ])("at %s says %s", (time, word, line) => {
    expect(signOf(DAILY, at(time))).toEqual({ open: word === "BUKA", word, line });
  });
  it("knows the days off", () => {
    const hours = { ...DAILY, days: ["Monday", "Friday"] };
    expect(signOf(hours, at("16:00", 25)).word).toBe("BUKA");
    expect(signOf(hours, at("16:00")).line).toBe("buka Senin jam 15.00");
    expect(signOf({ ...DAILY, days: ["Saturday"] }, at("22:00")).line).toBe("buka Sabtu jam 15.00");
  });
  it("knows a stall that closes after midnight", () => {
    const hours = { ...DAILY, days: ["Friday"], open: "18.00", close: "01.30" };
    expect(signOf(hours, at("23:00", 25)).word).toBe("BUKA");
    expect(signOf(hours, at("01:29")).word).toBe("BUKA");
    expect(signOf(hours, at("01:30")).word).toBe("TUTUP");
    expect(signOf(hours, at("01:00", 25)).line).toBe("buka jam 18.00");
  });
});

describe("the ticket", () => {
  const order = (code, changes) => ({ id: `${code}222222222222`, code, status: "waiting", atCart: false, total: 8500, cancelsAt: at("17:40"), ...changes });
  it("leads to the one order that is not paid", () => {
    expect(ticketOf([order("K7P4")])).toMatchObject({ href: "/p/K7P4222222222222", big: "K7P4", total: "8.500", then: "Batal sendiri jam 17.40", act: "Bayar" });
  });
  it("leads to the list when there are more", () => {
    const more = [order("K7P4"), order("M2XQ", { total: 2000, cancelsAt: at("17:05") })];
    expect(ticketOf(more)).toMatchObject({ href: "/pesanan", big: "2 pesanan", total: "10.500", then: "Yang pertama batal sendiri jam 17.05" });
  });
  it("is not there for what is settled", () => {
    expect(ticketOf([])).toBe(null);
    expect(ticketOf([order("K7P4", { atCart: true }), order("M2XQ", { status: "frying" })])).toBe(null);
  });
});

describe("the menu's status", () => {
  const order = (code, changes) => ({ code, status: "waiting", atCart: false, ...changes });
  it.each([
    ["", []],
    ["K7P4 belum dibayar", [order("K7P4")]],
    ["2 belum dibayar", [order("K7P4"), order("M2XQ")]],
    ["M2XQ belum dibayar", [order("K7P4", { status: "frying" }), order("M2XQ")]],
    ["K7P4 menunggu", [order("K7P4", { atCart: true })]],
    ["K7P4 siap diambil", [order("K7P4", { status: "ready" }), order("M2XQ", { status: "frying" })]],
  ])("says %j", (says, orders) => expect(statusOf(orders)).toBe(says));
});
