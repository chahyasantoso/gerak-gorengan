// The round color that takes the visitor from the menu to another place, like the red drop that ends the loading screen: it rises
// from below, pushes the menu out at the top and covers the screen. Behind it all changes. Then it goes on up, or stays as the
// ground of the page that is there now. Styles: nav.css.
import { ease } from "gerak/moves";
import { make } from "./shared/dom.js";

const SEEN = 130; // ms in which the word that was tapped shows that it was
const COVER = 520; // as in loading.js
const GONE = 620;
const STEPS = 24;
const CORNER = 0.3; // of a round end: with that much of it beyond the screen, the screen's corners are covered too

// Moves `el` along `y(u)` px, u from 0 to 1. It stays there.
function move(el, y, duration, delay = 0) {
  const ys = Array.from({ length: STEPS + 1 }, (_, k) => `0 ${y(k / STEPS)}px`);
  return el.animate({ translate: ys }, { duration, delay, fill: "both" }).finished.catch(() => {});
}

// `behind()` changes what lies behind once it cannot be seen, and may take its time. It resolves to true when what is there now
// has this same color, so that the color need not leave. `calm`: nothing moves.
export async function wipe(parent, { color, push, behind, calm }) {
  if (calm) return void (await behind());
  const box = make("div", "wipe", parent);
  box.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  const drop = make("div", "wipe-drop", box);
  drop.style.background = color;
  const tall = box.clientHeight;
  const cap = (drop.offsetHeight - tall) / 2; // how high its round end is
  const top = (u) => tall - (tall + CORNER * cap) * ease.cubicOut(u);
  const { bottom } = push.getBoundingClientRect();
  move(push, (u) => Math.min(0, top(u) - bottom), COVER, SEEN);
  await move(drop, top, COVER, SEEN);
  const line = make("p", "", box, "Sebentar...");
  line.role = "status";
  try {
    const stays = await behind();
    line.remove();
    // Its lower end was below the screen; it leaves from where that just covers all.
    const last = (CORNER - 2) * cap;
    if (!stays) await move(drop, (u) => last - (tall + CORNER * cap) * ease.quadInOut(u), GONE);
  } finally {
    box.remove();
  }
}
