// What an order page has around it from the first moment, whatever the network does: its ground, the X, and a line that says
// what it waits for. The page itself comes into `host` (mount.js). Styles: sheets.css.
import { saidOf } from "../shared/api.js";
import { busy, button, make } from "../shared/dom.js";

const WAITING = "Sebentar...";
const MOUNT = new URL("./mount.js", import.meta.url).href;

// `leave()` is the X. `until(ready)` takes the line away once `ready` is there, or offers another try when it fails.
export function makeFrame(parent, leave) {
  const host = make("div", "sheet-page", parent);
  const close = button("", "sheet-x", parent, leave);
  close.ariaLabel = close.title = "Tutup";
  const wait = make("div", "sheet-wait", parent);
  const line = make("p", "", wait, WAITING);
  line.role = "status";

  // A browser may remember that a script did not come, so only loading the page anew helps, once there is a signal again.
  async function again() {
    line.textContent = WAITING;
    const { ok } = await fetch(MOUNT, { cache: "no-store" }).catch(() => ({ ok: false }));
    if (ok) location.reload();
    else line.textContent = saidOf({ reason: "offline" });
  }

  return {
    host,
    focus: () => close.focus({ preventScroll: true }),
    async until(ready) {
      try {
        await ready;
        wait.remove();
      } catch {
        line.textContent = saidOf({ reason: "offline" });
        const retry = button("Coba lagi", "", wait, () => busy(retry, again));
      }
    },
  };
}
