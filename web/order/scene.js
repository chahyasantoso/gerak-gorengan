// The picture of the order page: the customer's own gorengan, in the wok or in the bag, and the word above them.
import { createDomWriter, createEngine, createFrameClock, easeTo, kick, oscillate, reducedMotion } from "/vendor/gerak.browser.js";
import { make } from "../shared/dom.js";
import { drawFood } from "../shared/food.js";
import { fitWord, setWord } from "../shared/word.js";

// `ground` rises when the order gets there; `in` is what the food lies in.
const LOOKS = {
  choosing: { word: "SATU LAGI", ground: "#1f2bff", in: "bag" },
  waiting: { word: "TUNGGU YA", ground: "#1f2bff", in: "bag" },
  frying: { word: "DIGORENG", ground: "#c9f20a", in: "pan" },
  ready: { word: "SIAP!", ground: "#ff5fa8", in: "bag" },
  done: { word: "SELESAI", ground: "#c9f20a", in: "bag" },
  cancelled: { word: "BATAL", ground: "#12106b", in: "fallen" },
  lost: { word: "LHO?", ground: "#12106b", in: "bag" }, // an empty one
};
const RISE = { duration: 700, easing: "cubic-bezier(0.5, 1, 0.89, 1)" };

// `onGround(color)` is told the color of the page. `signal` ends it all.
export function createScene({ word, scene, grounds, onGround, signal }) {
  const calm = reducedMotion();
  const engine = createEngine({ clock: createFrameClock(), writer: createDomWriter() });
  let rocking = []; // these never come to rest by themselves
  const settle = () => rocking.splice(0).forEach((run) => run.stop());

  // A new color rises from below with a round edge, and the old one goes once it is covered.
  function rise(color, still) {
    const old = [...grounds.children];
    const next = make("div", "", grounds);
    next.style.background = color;
    const gone = () => {
      old.forEach((el) => el.remove());
      onGround(color);
    };
    if (still) return gone();
    const from = "circle(0% at 50% 110%)";
    next.animate({ clipPath: [from, "circle(150% at 50% 110%)"] }, RISE).onfinish = gone;
  }

  function fill(kind, items) {
    settle();
    const boxes = drawFood(scene, kind, items);
    if (calm) return;
    const now = engine.time().current;
    boxes.forEach((box, k) => {
      const at = now + 80 * k;
      const el = engine.element(box, { y: -260, rotate: 0 });
      el.run(easeTo, { to: { y: 0 }, ms: 420, ease: (u) => u * u }, { at });
      el.run(kick, { speed: { y: 160, rotate: k % 2 ? 90 : -90 }, stiffness: 180, damping: 9 }, { lane: "land", at: at + 420 });
      // On the oil they rock; elsewhere they lie still.
      if (kind === "pan") rocking.push(el.run(oscillate, { by: { y: 3, rotate: 4 }, ms: 1900 + 170 * k }, { lane: "rock", at: at + 420 }));
    });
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
  addEventListener("resize", fit, { signal });
  document.fonts.ready.then(fit);
  signal.addEventListener("abort", settle);

  return {
    show(stage, items, first) {
      const look = LOOKS[stage];
      rise(look.ground, first || calm);
      write(look.word);
      fill(look.in, items);
    },
  };
}
