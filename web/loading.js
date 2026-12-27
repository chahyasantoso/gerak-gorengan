// The end of the loading screen, which itself is in index.html: waits for the page's files and tells the screen how
// far they are, then tosses the fried bakwan into the wok while a red drop wipes the screen away.
import { ease, keyframes } from "gerak/moves";

const OFFER = 9000; // ms from the start after which a visitor may go in before everything is there,
const STALL = 15000; // and without any new file after which the page opens by itself
const AGAIN = 1200; // before a file that failed is asked for once more

const { mula } = window;

// Counted from this file and not from the address of the page, which changes while an order lies over it.
export const fileUrl = (path) => new URL(path, import.meta.url).href;

// The pictures are AVIF. The same ones as WebP are there for the plain page in an old browser, and for a browser that
// says it cannot show AVIF after all: from its first failure on, WebP is asked for.
let kind = "avif";
export const pictureUrl = (name) => fileUrl(`img/${name}.${kind}`);

// A picture that is ready to be drawn. One that cannot be had is not waited for.
export async function pictureReady(img) {
  const whole = () => img.complete && img.naturalWidth > 0;
  try {
    await img.decode();
  } catch {
    if (whole()) return;
    await new Promise((resolve) => setTimeout(resolve, AGAIN));
    kind = "webp";
    img.src = img.src.replace(".avif", ".webp");
    await img.decode().catch(() => {});
  }
}

// Empties `jobs`: starts each ({ start }, which returns a promise) in order, six at a time. The order may change on the way.
export async function inTurn(jobs) {
  const lane = async () => {
    while (jobs.length) await jobs.shift().start();
  };
  await Promise.all(Array.from({ length: 6 }, lane));
}

// Resolves once all `files` (promises that never fail) are in, or the wait is over.
export function allIn(files) {
  let there = 0;
  let heard = performance.now();
  mula.to(0);
  return new Promise((resolve) => {
    const over = () => {
      clearTimeout(offer);
      clearInterval(watch);
      mula.hush();
      mula.to(1);
      resolve();
    };
    const offer = setTimeout(() => mula.offer("Sinyalnya pelan, ya?", "Masuk duluan", over), Math.max(0, OFFER - performance.now()));
    const watch = setInterval(() => performance.now() - heard > STALL && over(), 1000);
    for (const file of files)
      file.then(() => {
        heard = performance.now();
        there += 1;
        if (there === files.length) over();
        else mula.to(there / files.length);
      });
  });
}

// `wokSpot()` says where the opening's own bakwan is now ({ x, y, rotate, width } in px), or nothing when the page
// opens further down. `onOpen` is called as the site comes into sight, `onLand` when the bakwan is in the wok.
export async function leave({ engine, wokSpot, onOpen, onLand }) {
  await mula.cooked;
  const { box, fry, pan, drop, pose, calm } = mula;
  mula.stop();
  const away = () => {
    mula.free();
    box.remove();
  };
  if (calm) {
    onOpen();
    onLand();
    box.style.transition = "opacity 0.3s";
    box.style.opacity = "0";
    setTimeout(away, 320);
    return;
  }
  const [w, h] = [innerWidth, box.clientHeight];
  const cap = (drop.offsetHeight - h) / 2;
  const size = mula.size();

  // The drop: up over the screen, a moment for its word, and on.
  const COVER = 520;
  const HOLD = 800;
  const GONE = 1420;
  const red = engine.element(drop, { y: h + 40 });
  red.run(keyframes, {
    stops: [
      { at: 60, to: { y: h + 40 } },
      { at: COVER, to: { y: -cap + 14 }, ease: ease.cubicOut },
      { at: HOLD, to: { y: -cap - 14 } },
      { at: GONE, to: { y: -h - 2 * cap - 40 }, ease: ease.cubicInOut },
    ],
  });
  drop.style.visibility = "visible";

  // The bakwan: down a little into the oil, up in front of the word, and down into the wok.
  const LAND = 1560;
  const food = engine.element(fry, { ...pose, scale: 1 });
  const to = wokSpot();
  const end = to ? { x: to.x, y: to.y, rotate: to.rotate - 360, scale: to.width / size } : { x: w / 2, y: -size, rotate: -300, scale: 1 };
  food.run(keyframes, {
    smooth: true,
    stops: [
      { at: 130, to: { x: pose.x, y: pose.y + size * 0.14, rotate: pose.rotate + 8, scale: 0.94 } },
      { at: 760, to: { x: w / 2, y: innerHeight * 0.3, rotate: -150, scale: 1.12 } },
      { at: LAND, to: end },
    ],
  });
  setTimeout(() => pan.remove(), 150);
  setTimeout(() => {
    for (const el of box.children) if (el !== drop && el !== fry) el.style.display = "none";
    onOpen();
  }, COVER + 60);
  setTimeout(() => {
    onLand();
    away();
  }, LAND + 20);
  await new Promise((resolve) => setTimeout(resolve, LAND + 20));
}
