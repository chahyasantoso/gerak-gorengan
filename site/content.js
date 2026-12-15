// Shared by the page and the motion module. No browser globals here.
// All copy is DRAFT Bahasa Indonesia, to be rewritten by the owner.
import { HEAP_LAYOUT } from "./heaps.js";
import { HEAP_VIDEO } from "./heaps-video.js";

// Scroll is measured in "vh units" along the pinned track: v = progress * TOTAL.
export const T = {
  d1End: 60, // rest on D1, clean oil
  v2: [60, 210], // video: pieces slide in
  d2End: 270, // rest on D2, raw
  gold: [270, 370], // crossfade D2 -> D3, pieces turn golden
  d3End: 420, // rest on D3
  v4: [420, 580], // video: strainer lifts
  d4End: 640, // rest on D4
  swap: [640, 652], // piece layers appear over D4, then the empty strainer under them
  lift: [652, 690], // pieces rise toward the camera
  page: [670, 770], // section 1 slides up like a page (1:1 with the scroll), section 2 comes up from below
  travel: 676, // pisang goreng leaves the strainer for the hero spot...
  travelMs: 90, // ...and takes this long
  queue: 680, // the other five fly off the right edge, one after another
  queueEach: 8,
  queueMs: 60,
  menuOn: 790, // scrolling back above this hands the pieces back to the scroll
  menu: 860, // menu stop 1 (bakwan); each stop is a trigger, the roll then plays on its own
  stop: 80, // scroll between stops
  page2: [1240, 1340], // the menu slides up like a page, the heaps' page comes up from below
  dropAt: 1336, // the page is in place: pieces rain in and the six heaps build up (a trigger)
  heapsEnd: 1440, // rest on the heaps
  cartIn: [1440, 1480], // the heading and the price cards leave
  cart: [1480, 1780], // the camera pulls back from the case to the whole cart in the market
  end: 1840, // rest on the cart
};

// Section 4's pull-back, in camera px. Three layers, all in place from section 3 on: the market, the
// empty cart (its case frames the heaps) and the heaps. The camera backs away from `focus` (the
// market's horizon): a layer's size goes from 1 to `end`, 1 / size growing linearly, as for a flat
// layer at its own distance. Nearer layers shrink more; the heaps sit a little behind the case front.
// Once the heading and the price cards have left, one still of the full heaps (`pile`) stands in for
// them, so the pull-back scales a single picture.
const FOCUS = [960, 483];
const CART_S = 1.42; // cart image px to camera px at the start: its front posts are just off the screen
export const PULL = {
  focus: FOCUS,
  end: { market: 0.85, cart: 0.304 / CART_S, heaps: 0.228 },
  // The market plate at the start: the camera's box grown by 1 / 0.85 about the focus.
  market: {
    left: FOCUS[0] * (1 - 1 / 0.85),
    top: FOCUS[1] * (1 - 1 / 0.85),
    w: 1920 / 0.85,
    h: 1080 / 0.85,
  },
  // The cart (a 2048 px square, image px) at the start: its front opening centred (x 1025.5) and its
  // front rail's top (y 1028) on the heaps' lowest edge (1101), so the rail never shows the heaps' cut
  // bottoms. Its picture is `pad` px wider on each side, for the shadow it stands in.
  cart: {
    left: 960 - 1025.5 * CART_S,
    top: 1101 - 1028 * CART_S,
    s: CART_S,
    pad: 256,
    w: 2560,
    h: 2048,
    opening: { l: 340, t: 215, r: 1711, b: 1028 }, // the case's front opening, image px
  },
  // The still of the full heaps, in the heaps' own px (it holds all they show through the opening at
  // any size), drawn at `res` image px per camera px. Made by work/s4/pile_still.mjs.
  pile: { src: "img/pile.webp", left: -24, top: -64, w: 1968, h: 1176, res: 1.5 },
};

// The six pieces, in menu order.
// d4: where the piece sits in the D4 still, in 1920x1080 camera px: centre x, y,
//     scale of the box, and rotation in degrees that turns the cut-out to match.
// box: the piece's box in camera px at scale 1 (long side 300).
// hero: scale when it rests on the right third.
// price: rupiah, an example only.
export const PIECES = [
  {
    id: "pisang",
    name: "Pisang Goreng",
    story: "Pisang kepok matang dibalut tepung tipis. Manis di dalam, renyah di luar.",
    img: "img/p-pisang.webp",
    price: 2000, // DRAFT, an example price
    box: [282, 300],
    d4: { x: 1085, y: 570, scale: 0.78, rotate: -61 },
    hero: 2.0,
  },
  {
    id: "bakwan",
    name: "Bakwan",
    story: "Kol, wortel dan daun bawang dalam adonan tipis. Pinggirnya kriuk, tengahnya lembut.",
    img: "img/p-bakwan.webp",
    price: 1500, // DRAFT, an example price
    box: [300, 292],
    d4: { x: 1188, y: 368, scale: 0.91, rotate: 0 },
    hero: 1.9,
  },
  {
    id: "cireng",
    name: "Cireng",
    story: "Aci digoreng sampai mengembang. Kenyal di dalam, enak dicocol sambal rujak.",
    img: "img/p-cireng.webp",
    price: 1500, // DRAFT, an example price
    box: [300, 299],
    d4: { x: 1280, y: 608, scale: 0.8, rotate: 0 },
    hero: 1.8,
  },
  {
    id: "tahu",
    name: "Tahu Isi",
    story: "Tahu diisi tumisan sayur, lalu dibalut tepung. Paling enak dengan cabai rawit.",
    img: "img/p-tahu.webp",
    price: 2000, // DRAFT, an example price
    box: [300, 184],
    d4: { x: 1420, y: 345, scale: 0.97, rotate: -35 },
    hero: 2.0,
  },
  {
    id: "risoles",
    name: "Risoles",
    story: "Dadar tipis isi ragout sayur dan ayam, dibalut tepung roti, digoreng keemasan.",
    img: "img/p-risoles.webp",
    price: 2500, // DRAFT, an example price
    box: [300, 290],
    d4: { x: 1485, y: 690, scale: 0.88, rotate: 15 },
    hero: 2.0,
  },
  {
    id: "mendoan",
    name: "Mendoan",
    story: "Tempe tipis dalam adonan berbumbu dan daun bawang. Digoreng setengah matang, lembut.",
    img: "img/p-mendoan.webp",
    price: 1500, // DRAFT, an example price
    box: [210, 300],
    d4: { x: 1515, y: 488, scale: 1.03, rotate: 65 },
    hero: 1.9,
  },
];

// Menu stop m (1..5): scrolling past it rolls piece m in; scrolling back rolls it out again.
export const menuStop = (m) => T.menu + (m - 1) * T.stop;

// The page ends resting on the cart.
export const TOTAL = T.end;

// How much faster than the page the copy moves as section 1 leaves and section 2 arrives.
export const PARALLAX = { out: 1.3, in: 1.15 };

// The hero spot on the right third, and where pieces wait off either edge (camera px).
export const HERO = { x: 1300, y: 545 };
export const OFF = { right: 2350, left: -520 };

// Frame counts of the scrubbed clips: V2 and V4 drawn on one canvas as one index; with ?s4=clip
// (a version kept for comparison) the cart's pull-back as a clip on its own canvas over the heaps.
export const FRAMES = { v2: 120, v4: 144, clip: 144 };

// The copy on the left in section 1. `in` and `out` are where its letters rise in and leave.
// The last step does not leave in place: it slides up with the page and fades.
export const STEPS = [
  {
    kicker: "Sebelum digoreng",
    title: "MINYAKNYA BERSIH.",
    body: "Minyak kami ganti tiap sore, jadi gorengan tidak hitam dan tidak bau tengik.",
    in: -100,
    out: 96,
  },
  {
    kicker: "Begitu kamu pesan",
    title: "DIGORENG PAS DIPESAN.",
    body: "Kami goreng sedikit-sedikit, jadi yang kamu terima selalu baru keluar dari wajan.",
    in: 112,
    out: 440,
  },
  {
    kicker: "Langsung ke tanganmu",
    title: "DIANGKAT PANAS-PANAS.",
    body: "Ditiriskan sebentar, lalu masuk kertas. Masih kriuk waktu sampai di tanganmu.",
    in: 462,
    out: 1e6,
  },
];

// The menu copy, one block per piece.
export const MENU = PIECES.map((p, j) => ({
  kicker: "Menu",
  count: `${j + 1} / ${PIECES.length}`,
  title: p.name.toUpperCase(),
  body: p.story,
}));

// Step index on the right edge: frying x3, the menu, the heaps, the cart.
export const DOT_BOUNDS = [-1e6, 104, 451, 730, 1290, 1460, 1e6];

// --- Section 3: six heaps (gunungan) rising from the bottom edge, in menu order, alternating front
// and back: the back ones a little bigger and raised, so the peaks read as a skyline. All in camera
// px. Each heap grows in the steps of its stop-motion clip (heaps-video.js, made by
// work/s3b/video_module.py) as cut-out pieces (heaps.js, made by work/s3b/build_heaps.py) rain onto
// it; the pieces then move under the pointer.
const HEAP = {
  w: 0.42 * 1920, // a front heap's width
  back: 1.08, // a back heap's size against a front one...
  raise: 0.32, // ...and how much higher it stands, share of a front heap's height
  sink: 0.05, // bases sit this share of the heap's height below the bottom edge
};
export const HEAP_DIR = "img/heaps/";
export const HEAPS = PIECES.map((p, j) => {
  const L = HEAP_LAYOUT.kinds[p.id];
  const back = j % 2 === 1;
  // The last heap is a back one with nothing in front of it on its right, so it stands on the
  // bottom edge too; raised, its flat base would show above the cream.
  const raised = back && j < PIECES.length - 1;
  const w = HEAP.w * (back ? HEAP.back : 1);
  const h = (w * L.h) / L.w;
  const bottom = raised ? 1080 - HEAP.raise * ((HEAP.w * L.h) / L.w) : 1080 + HEAP.sink * h;
  const left = ((j + 0.5) / PIECES.length) * 1920 - w / 2;
  const top = bottom - h;
  return {
    id: p.id,
    left,
    top,
    w,
    h,
    z: back ? 1 : 2,
    peak: { x: left + L.peak[0] * w, y: top + L.peak[1] * h },
    outline: L.outline,
    grow: growFor(p.id, L, left, top, w, h),
  };
});

// A heap starts as a low mound and grows in the steps of its clip. At each step, cut-out pieces drop
// onto the spots where the pile grows, as it grows, and stay. Each drop: its spot and step (and its
// time in the clip, ms), and one of the heap's own cut-outs, in turn: its width, turn, flip and brightness.
function growFor(id, L, left, top, w, h) {
  const V = HEAP_VIDEO[id];
  if (!V) throw new Error(`no clip for the ${id} heap`);
  let n = 0;
  const drops = V.steps.flatMap((s, k) =>
    s.drops.map((d) => {
      const q = L.pieces[n++ % L.pieces.length];
      return { step: k + 1, ms: s.ms, x: left + d.x * w, y: top + d.y * h, img: HEAP_DIR + q.file, w: q.w * w, rot: q.rot, flip: q.flip, dim: q.dim };
    }),
  );
  return { states: V.states.map((s) => HEAP_DIR + s), steps: V.steps.map((s) => s.ms), drops };
}

export const HEAP_COPY = {
  kicker: "Etalase",
  title: "AMBIL SENDIRI.",
  body: "Ketuk tumpukan buat masuk kantong. Harga masih contoh.",
};

export const rupiah = (n) => `Rp ${n.toLocaleString("id-ID")}`;
