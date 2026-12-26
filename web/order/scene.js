// The picture of the order page: the customer's own gorengan, in the wok or in the bag, and the word above them.
import { createDomWriter, createEngine, createFrameClock, easeTo, kick, oscillate, reducedMotion } from "/vendor/gerak.browser.js";
import { make, picture } from "/shared/dom.js";
import { fitWord, setWord } from "/shared/word.js";

// `ground` rises when the order gets there; `in` is what the food lies in.
export const LOOKS = {
  choosing: { word: "SATU LAGI", ground: "#1f2bff", in: "bag" },
  waiting: { word: "TUNGGU YA", ground: "#1f2bff", in: "bag" },
  frying: { word: "DIGORENG", ground: "#c9f20a", in: "pan" },
  ready: { word: "SIAP!", ground: "#ff5fa8", in: "bag" },
  done: { word: "SELESAI", ground: "#c9f20a", in: "bag" },
  cancelled: { word: "BATAL", ground: "#12106b", in: null },
  lost: { word: "LHO?", ground: "#12106b", in: null },
};
// Where up to seven pieces lie, back to front: x and y in % of the box, their turn, and their width in % of it.
const SPOTS = {
  pan: { back: "wok", front: "wok-front", wide: 17, at: [[37, 34, 14], [53, 31, -20], [67, 36, 40], [30, 49, -34], [46, 50, 8], [61, 52, -12], [73, 49, 24]] },
  bag: { back: "bag-back-lit", front: "bag-front-lit", wide: 33, at: [[35, 25, 14], [55, 20, -20], [70, 27, 30], [28, 35, -30], [50, 34, 8]] },
};
const RISE = { duration: 700, easing: "cubic-bezier(0.5, 1, 0.89, 1)" };

export function createScene({ word, scene, grounds }) {
  const calm = reducedMotion();
  const engine = createEngine({ clock: createFrameClock(), writer: createDomWriter() });

  // A new color rises from below with a round edge, and the old one goes once it is covered.
  function rise(color, still) {
    const old = [...grounds.children];
    const next = make("div", "", grounds);
    next.style.background = color;
    const gone = () => {
      old.forEach((el) => el.remove());
      document.body.style.background = color; // also behind the page's ends, when it is pulled past them
    };
    if (still) return gone();
    const from = "circle(0% at 50% 110%)";
    next.animate({ clipPath: [from, "circle(150% at 50% 110%)"] }, RISE).onfinish = gone;
  }

  function fill({ in: kind }, items) {
    scene.replaceChildren();
    scene.className = `scene ${kind ?? ""}`;
    scene.hidden = !kind;
    if (!kind) return;
    const { back, front, wide, at } = SPOTS[kind];
    picture(back, "back", scene);
    const food = handful(items);
    at.slice(0, food.length).forEach(([x, y, turn], k) => {
      const box = make("div", "food", scene);
      box.style.left = `${x}%`;
      box.style.top = `${y}%`;
      const img = picture(`${food[k]}-${1 + (k % 3)}`, "", box);
      img.style.setProperty("--w", `${(wide / 100) * scene.clientWidth}px`);
      img.style.setProperty("--turn", `${turn}deg`);
      if (calm) return;
      const el = engine.element(box, { y: -260, rotate: 0 });
      const now = engine.time().current;
      el.run(easeTo, { to: { y: 0 }, ms: 420, ease: (u) => u * u }, { at: now + 80 * k });
      el.run(kick, { speed: { y: 160, rotate: k % 2 ? 90 : -90 }, stiffness: 180, damping: 9 }, { lane: "land", at: now + 80 * k + 420 });
      // On the oil they rock; in the bag they lie still.
      if (kind === "pan") el.run(oscillate, { by: { y: 3, rotate: 4 }, ms: 1900 + 170 * k }, { lane: "rock", at: now + 80 * k + 420 });
    });
    picture(front, "front", scene);
  }

  // One of each kind first, then more of what there is most of.
  function handful(items) {
    const rounds = Math.max(...items.map(({ count }) => count));
    return Array.from({ length: rounds }, (_, k) => items.filter(({ count }) => count > k).map(({ id }) => id)).flat();
  }

  function write(text) {
    const letters = setWord(word, text);
    fit();
    if (calm) return;
    const now = engine.time().current;
    letters.forEach((node, k) =>
      engine
        .element(node, { y: 0, rotate: 0 })
        .run(kick, { speed: { y: -900, rotate: k % 2 ? 160 : -160 }, stiffness: 260, damping: 12 }, { at: now + 35 * k }),
    );
  }
  const fit = () => word.firstChild && fitWord(word, innerWidth < 800 ? 200 : innerHeight * 0.34);
  addEventListener("resize", fit);
  document.fonts.ready.then(fit);

  return {
    show(status, items, first) {
      const look = LOOKS[status];
      rise(look.ground, first || calm);
      document.querySelector("meta[name=theme-color]").content = look.ground;
      write(look.word);
      fill(look, items);
    },
  };
}
