// Pictures of an order: the customer's own gorengan, in the wok or in the bag. Styles: food.css.
import { make, picture } from "./dom.js";

// Where up to seven pieces lie, back to front: x and y in % of the box, their turn, and their width in % of it.
const PLACES = {
  pan: { back: "wok", front: "wok-front", wide: 17, at: [[37, 34, 14], [53, 31, -20], [67, 36, 40], [30, 49, -34], [46, 50, 8], [61, 52, -12], [73, 49, 24]] },
  bag: { back: "bag-back-lit", front: "bag-front-lit", wide: 33, at: [[35, 25, 14], [55, 20, -20], [70, 27, 30], [28, 35, -30], [50, 34, 8]] },
  // The bag has fallen over, and what was in it has rolled out.
  fallen: { back: "bag-back-lit", front: "bag-front-lit", wide: 27, out: true, at: [[17, 74, -24], [30, 88, 16], [0, 88, 48]] },
};

// One of each kind first, then more of what there is most of.
export function handful(items) {
  const rounds = Math.max(0, ...items.map(({ count }) => count));
  return Array.from({ length: rounds }, (_, k) => items.filter(({ count }) => count > k).map(({ id }) => id)).flat();
}

// Fills `parent` with the picture. Returns the boxes of the pieces, which can be moved.
export function drawFood(parent, kind, items) {
  const { back, front, wide, at, out } = PLACES[kind];
  parent.replaceChildren();
  parent.className = `scene ${kind}`;
  const holder = make("div", "holder", parent);
  picture(back, "", holder);
  const lay = (into) => {
    const food = handful(items);
    return at.slice(0, food.length).map(([x, y, turn], k) => {
      const box = make("div", "piece", into);
      box.style.left = `${x}%`;
      box.style.top = `${y}%`;
      const img = picture(`${food[k]}-${1 + (k % 3)}`, "", box);
      img.style.setProperty("--wide", wide);
      img.style.setProperty("--turn", `${turn}deg`);
      return box;
    });
  };
  const inside = out ? [] : lay(holder);
  picture(front, "", holder);
  return out ? lay(parent) : inside;
}
