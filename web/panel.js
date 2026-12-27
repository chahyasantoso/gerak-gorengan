// The Bungkus page over the page: opening it, and the ways to close it (its X, Esc, a finger that pushes it out
// to the right). bungkus.js moves it.
// While it is open the page behind it does not scroll. Its scrollbar stays, so that nothing shifts: the wheel
// and the keys are stopped here, a finger by touch-action in styles.css.
import { SHUT } from "./bungkus.js";

const SCROLLS = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);

// `parts` are what a finger can push it by. `on.slide(open, ms)` and `on.push(share)` move it;
// `on.place(open)` puts its things in their places, before it slides in and after it has slid out. `on.leave()` is the visitor
// who closes it. `isTop()`: nothing lies over it, so the keys and the wheel are its own.
export function createPanel({ shut, parts, isTop, on }) {
  let open = false;
  let leaving = 0;
  const set = (to, ms = to ? undefined : SHUT) => {
    if (to === open) return;
    open = to;
    clearTimeout(leaving);
    // Its places on the page hold until it has slid out.
    if (to) on.place(true);
    else leaving = setTimeout(() => on.place(false), ms + 60);
    on.slide(to, ms);
  };
  shut.addEventListener("click", on.leave);
  addEventListener("keydown", (e) => {
    if (!open || e.defaultPrevented || !isTop()) return;
    if (e.key === "Escape") on.leave();
    // Space still presses a button.
    else if (SCROLLS.has(e.key) && !(e.key === " " && e.target.closest?.("button"))) e.preventDefault();
  });
  addEventListener("wheel", (e) => open && isTop() && !e.ctrlKey && e.preventDefault(), { passive: false });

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
    push.by = Math.min(1, Math.max(0, by) / innerWidth);
    on.push(push.by);
  };
  const letGo = (e) => {
    if (!push || e.pointerId !== push.id) return;
    const { on: pushed, by } = push;
    push = null;
    if (!pushed) return;
    pushedAt = e.timeStamp;
    if (by > 0.22) on.leave();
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
