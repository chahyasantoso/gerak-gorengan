// Whether the shop is open now, by its own clock and not by the visitor's. No browser globals here.
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const NAMES = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

const minutesOf = (time) => {
  const [h, m] = time.split(".").map(Number);
  return h * 60 + m;
};

// The day (0 is Monday) and the minute of it where the shop is.
function there(now, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", { weekday: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).formatToParts(now);
  const { weekday, hour, minute } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return { day: DAYS.indexOf(weekday), minute: Number(hour) * 60 + Number(minute) };
}

// What the sign says: { open, word, line }. `hours` is that of menu.json; a closing time that is not after the opening time is
// one of the next day.
export function signOf({ days, open, close, timeZone }, now = Date.now()) {
  const { day, minute } = there(now, timeZone);
  const [from, to] = [minutesOf(open), minutesOf(close)];
  const opens = (d) => days.includes(DAYS[(d + 7) % 7]);
  const late = to <= from;
  const isOpen = (opens(day) && minute >= from && (late || minute < to)) || (late && opens(day - 1) && minute < to);
  if (isOpen) return { open: true, word: "BUKA", line: `sampai ${close}` };
  const wait = [0, 1, 2, 3, 4, 5, 6, 7].find((n) => opens(day + n) && (n > 0 || minute < from));
  const when = wait === 0 ? "" : wait === 1 ? "besok " : `${NAMES[(day + wait) % 7]} `;
  return { open: false, word: "TUTUP", line: `buka ${when}jam ${open}` };
}
