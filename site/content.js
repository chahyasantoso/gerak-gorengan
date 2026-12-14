// Shared by the page and the motion module. No browser globals here.
// All copy is DRAFT Bahasa Indonesia, to be rewritten by the owner.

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
  page2: [1240, 1340], // the menu slides up like a page, the glass case comes up from below
  dropAt: 1336, // the case is in place: the trays on screen fill (a trigger)
  pan: [1380, 1580], // the case moves sideways, tray 1 to tray 6 (follows the scroll)
  end: 1660, // rest on tray 6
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

// The page ends resting on tray 6 of the glass case.
export const TOTAL = T.end;

// How much faster than the page the copy moves as section 1 leaves and section 2 arrives.
export const PARALLAX = { out: 1.3, in: 1.15 };

// The hero spot on the right third, and where pieces wait off either edge (camera px).
export const HERO = { x: 1300, y: 545 };
export const OFF = { right: 2350, left: -520 };

// Frame counts of the two scrubbed clips, drawn on one canvas as one index.
export const FRAMES = { v2: 120, v4: 144 };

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

// Step index on the right edge: frying x3, the menu, the glass case.
export const DOT_BOUNDS = [-1e6, 104, 451, 730, 1290, 1e6];

// --- Section 3: the glass case. E1 (empty) and E2 (piles) are 4096x1024; on the page the case is
// CASE.w camera px wide, its top at CASE.y, and it pans left by CASE.pan over T.pan.
const F = 2900 / 4096;
export const CASE = { w: 2900, h: 725, y: 400, pan: 2900 - 1920, f: F };

// Each tray: the centre of its paper (case px), the pile tile cut from E2 (case px), and where
// five falling pieces land (offsets from the centre; back-row pieces sit higher).
const tray = (cx, tile) => ({
  cx: cx * F,
  tile: { x: tile[0] * F, y: tile[1] * F, w: tile[2] * F, h: tile[3] * F },
});
export const TRAYS = [
  tray(658, [0, 250, 955, 550]),
  tray(1192, [899, 250, 585, 550]),
  tray(1768, [1428, 250, 647, 550]),
  tray(2325, [2019, 250, 659, 550]),
  tray(2920, [2622, 250, 626, 550]),
  tray(3490, [3192, 250, 904, 550]),
];
export const LAND = [
  { dx: -92, y: 428, turn: -18 },
  { dx: 6, y: 436, turn: 24 },
  { dx: 96, y: 426, turn: -6 },
  { dx: -44, y: 380, turn: 40 },
  { dx: 52, y: 384, turn: -32 },
];
export const DROP = { top: 177, bottom: 545, scale: 0.58, squash: 0.62 }; // the glass, in case px

// Where each tray fills: on arrival when it is on screen, else when the pan brings its centre
// to x 1700 of the camera.
export const fillAt = (j) => {
  const f = Math.min(1, Math.max(0, (TRAYS[j].cx - 1700) / CASE.pan));
  return f === 0 ? T.dropAt : T.pan[0] + f * (T.pan[1] - T.pan[0]);
};

export const CASE_COPY = {
  kicker: "Etalase",
  title: "AMBIL SENDIRI.",
  body: "Ketuk tumpukan buat masuk kantong. Harga masih contoh.",
};

export const rupiah = (n) => `Rp ${n.toLocaleString("id-ID")}`;
