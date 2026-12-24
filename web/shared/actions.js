// The seller's buttons for one order.
import { busy, button, make } from "./dom.js";
import { ACTIONS } from "./words.js";

const THINK = 4_000; // how long "Yakin?" stands

export function actionButtons(order, parent, act) {
  const can = ACTIONS.filter(({ name }) => order.can.includes(name));
  if (!can.length) return;
  const row = make("div", "actions", parent);
  can.forEach(({ name, text, sure }, k) => {
    const main = k === 0 && !sure;
    const el = button(text, sure ? "plain" : main ? "pill" : "pill quiet", row, () => {
      if (sure && el.textContent !== sure) {
        el.textContent = sure;
        setTimeout(() => (el.textContent = text), THINK);
        return;
      }
      busy(el, () => act(name));
    });
  });
}
