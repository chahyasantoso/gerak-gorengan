// The buttons that move an order.
import { busy, button, make } from "./dom.js";
import { ACTIONS } from "./words.js";

const THINK = 4_000; // how long "Yakin?" stands

// Underlined text that asks once more before it acts.
export function sureButton(text, sure, parent, press) {
  const el = button(text, "plain", parent, () => {
    if (el.textContent === sure) return busy(el, press);
    el.textContent = sure;
    setTimeout(() => (el.textContent = text), THINK);
  });
}

export function actionButtons(order, parent, act) {
  const can = ACTIONS.filter(({ name }) => order.can.includes(name));
  if (!can.length) return;
  const row = make("div", "actions", parent);
  can.forEach(({ name, text, sure }, k) => {
    if (sure) return sureButton(text, sure, row, () => act(name));
    const el = button(text, k === 0 ? "pill" : "pill quiet", row, () => busy(el, () => act(name)));
  });
}
