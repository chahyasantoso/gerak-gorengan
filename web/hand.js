// The hand that drags a piece: where it is, and how firmly it holds (`grip`, 0 to 1). A piece is its
// own path blended with its hand, so letting go takes it back to wherever that path is by then.
import { easeTo, springTo } from "gerak/moves";

export function createHand(engine, node, x, y) {
  const el = engine.element(node, { x, y, grip: 0 });
  let freeAt = 0; // when the hand has surely let go
  return {
    el,
    hold: (x, y) => {
      const now = engine.time().current;
      // A free hand goes straight to the pointer: with no grip yet, nothing on screen follows it.
      if (now >= freeAt) el.run(easeTo, { to: { x, y }, ms: 1 });
      else el.run(springTo, { to: { x, y }, stiffness: 700, damping: 46 });
      if (freeAt !== Infinity) el.run(springTo, { to: { grip: 1 }, stiffness: 500, damping: 40 });
      freeAt = Infinity;
    },
    drop: () => {
      freeAt = engine.time().current + 2500;
      el.run(springTo, { to: { grip: 0 }, stiffness: 90, damping: 9 });
    },
  };
}
