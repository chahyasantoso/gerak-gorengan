// The Bungkus page as a panel over the pile: opening it, and the ways to close it (Esc, a tap on what is
// still in view beside it, a finger that pushes it out to the right). bungkus.js moves it.
import { SHUT } from "./bungkus.js";

// `parts` are what a finger can push it by. `on.slide(open)` and `on.push(share)` move it;
// `on.place(open)` puts its things in their places, before it slides in and after it has slid out.
export function createPanel({ scrim, parts, on }) {
  let open = false;
  let leaving = 0;
  const set = (to) => {
    if (to === open) return;
    open = to;
    clearTimeout(leaving);
    // Its places on the page hold until it has slid out.
    if (to) on.place(true);
    else leaving = setTimeout(() => on.place(false), SHUT + 60);
    on.slide(to);
  };
  scrim.addEventListener("click", () => set(false));
  addEventListener("keydown", (e) => e.key === "Escape" && set(false));

  let push = null;
  let pushedAt = 0;
  const move = (e) => {
    if (!push || e.pointerId !== push.id) return;
    const by = e.clientX - push.x;
    if (!push.on && by > 12 && by > Math.abs(e.clientY - push.y)) {
      push.on = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!push.on) return;
    push.by = Math.min(1, Math.max(0, by) / (innerWidth * 0.8));
    on.push(push.by);
  };
  const letGo = (e) => {
    if (!push || e.pointerId !== push.id) return;
    const { on: pushed, by } = push;
    push = null;
    if (!pushed) return;
    pushedAt = e.timeStamp;
    if (by > 0.22) set(false);
    else on.push(0);
  };
  for (const part of parts) {
    part.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" && open) push = { id: e.pointerId, x: e.clientX, y: e.clientY, by: 0, on: false };
    });
    part.addEventListener("pointermove", move);
    part.addEventListener("pointerup", letGo);
    part.addEventListener("pointercancel", letGo);
    // The end of a push is not a tap on a row or a button.
    part.addEventListener("click", (e) => {
      if (e.timeStamp - pushedAt > 80) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }
  return { set, isOpen: () => open };
}
