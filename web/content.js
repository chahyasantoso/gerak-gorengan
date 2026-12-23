// Shared by the page and the motion module. No browser globals here.
// Distances are stage units. The composition is 1440 units wide and at least STAGE.low tall. In a
// window wider than that shape it keeps its height and gains `s` units on each side: the words, the
// heaps and the page's edges spread into them (at most STAGE.spread), the rest stays in the middle.
// Copy and prices are DRAFT.

export const STAGE = { w: 1440, low: 900, spread: 260, left: 40, right: 1400 }; // the words run from `left` to `right`
export const WORD = { size: 398, top: 118, mid: 260 }; // font size, box top, middle of the capitals
export const TITLE = { word: "GORENGAN", size: 262, top: 104, mid: 197, field: "#c9f20a", ink: "#e5200f" }; // the opening's word
export const FOOD_Y = 588; // the food's centre on a 900-unit-tall stage

// Scroll lengths in hundredths of a screen: the opening, then the way from one gorengan to the next.
export const INTRO = 340;
export const STEP = 160;
export const CABE = 1200; // where the chilli section starts,
export const PILE = 1400; // the pile,
export const PILED = 1640; // where it is ready to be picked from,
export const GEROBAK = 1690; // the zoom out to the cart,
export const REVIEWS_AT = 1875; // where the first review scrolls in under the big word,
export const REVIEW = 32; // from one review to the next,
export const BUNGKUS = 2170; // the cart rolling off,
export const TOTAL = 2390; // and the page's last rest

// One stop per gorengan, in menu order. `r` is the rolling radius, `x` where it rests, `turn` its
// angle at rest, `w`/`h` its cut-out's box, `text` the small
// type's colour when it is not the page's off-white.
export const ITEMS = [
  {
    id: "pisang",
    word: "PISANG",
    label: "Pisang goreng",
    story: "Pisang kepok matang, tepung tipis. Manis di dalam, renyah di luar.",
    price: "2.000",
    field: "#1f2bff",
    ink: "#ffd000",
    w: 540,
    h: 574,
    r: 235,
    x: 790,
    turn: 22,
  },
  {
    id: "bakwan",
    word: "BAKWAN",
    label: "Bakwan",
    story: "Kol, wortel, daun bawang. Pinggirnya kriuk, tengahnya lembut.",
    price: "1.500",
    field: "#e5200f",
    ink: "#c9f20a",
    w: 500,
    h: 487,
    r: 235,
    x: 720,
    turn: -8,
  },
  {
    id: "cireng",
    word: "CIRENG",
    label: "Cireng",
    story: "Aci digoreng sampai mengembang. Kenyal di dalam, enak dicocol sambal rujak.",
    price: "1.500",
    field: "#00917f",
    ink: "#ffb3d4",
    w: 500,
    h: 498,
    r: 240,
    x: 760,
    turn: 10,
  },
  {
    id: "tahu",
    word: "TAHU ISI",
    label: "Tahu isi",
    story: "Tahu diisi tumisan sayur, lalu dibalut tepung. Paling enak dengan cabai rawit.",
    price: "2.000",
    field: "#6a1bd6",
    ink: "#ffd000",
    w: 620,
    h: 381,
    r: 215,
    x: 730,
    turn: -10,
  },
  {
    id: "risoles",
    word: "RISOLES",
    label: "Risoles",
    story: "Dadar tipis isi ragout sayur dan ayam, dibalut tepung roti, digoreng keemasan.",
    price: "2.500",
    field: "#c9f20a",
    ink: "#1f2bff",
    text: "#17120c",
    w: 510,
    h: 493,
    r: 230,
    x: 740,
    turn: 6,
  },
  {
    id: "mendoan",
    word: "MENDOAN",
    label: "Mendoan",
    story: "Tempe tipis dalam adonan berbumbu dan daun bawang. Setengah matang, lembut.",
    price: "1.500",
    field: "#12106b",
    ink: "#ff5fa8",
    w: 400,
    h: 573,
    r: 235,
    x: 720,
    turn: 14,
  },
];

// The chilli section. `mid` is the middle of a line's capitals, from the line's top. The second line and the
// chilli after it leave room for the bag at the bottom right.
export const RED = { field: "#e5200f", copy: "Cabe rawitnya gratis. Ambil secukupnya, jangan sok kuat." };
export const LINES = [
  { text: "SATU GIGIT,", left: 40, right: 1372, top: 128, mid: 105, size: 296, ink: "#fffdf4" },
  { text: "SATU CABE.", left: 52, right: 1096, top: 530, mid: 105, size: 296, ink: "#c9f20a" },
];
// Each chilli: picture, length, where it comes to rest (its middle, on a 900-unit-tall stage), and
// how it flies in: `lane` its height, `lead` how far ahead of the red's edge. `wide` is its place off a phone.
export const CHILLIES = [
  { img: 1, w: 380, x: 520, y: 62, turn: 14, lane: 130, lead: -60 },
  { img: 2, w: 420, x: 1222, y: 412, turn: -24, lane: 455, lead: -300 },
  { img: 3, w: 300, x: 1330, y: 822, wide: { x: 1318, y: 532 }, turn: 160, lane: 700, lead: -120 },
  { img: 2, w: 400, x: 92, y: 410, turn: -38, lane: 330, lead: -230 },
  { img: 1, w: 440, x: 860, y: 832, turn: 6, lane: 590, lead: -40 },
  { img: 3, w: 380, x: 280, y: 838, turn: -12, lane: 820, lead: -210 },
];

// The pile. A heap's `x` is its middle, `drop` how far its foot stands below the screen's bottom edge
// (less than 0: above it), `tall` its height as a share of its width, `peak` where its top is, from
// its middle. `order` is the order they rise in. Tags: x, y from the bottom edge, angle.
export const PINK = "#ff5fa8";
export const PICK_WORD = { text: "AMBIL", size: 398, mid: 260, ink: "#1f2bff" };
export const HEAPS = [
  { id: "pisang", x: 96, w: 690, drop: 34, tall: 0.553, peak: -0.05, front: true, order: 3, tag: [118, -92, -5], paper: "#ffd000" },
  { id: "bakwan", x: 330, w: 740, drop: -64, tall: 0.567, peak: -0.05, front: false, order: 0, tag: [262, -330, 4], paper: "#c9f20a" },
  { id: "cireng", x: 566, w: 690, drop: 40, tall: 0.536, peak: 0.05, front: true, order: 4, tag: [560, -92, -3], paper: "#fffdf4" },
  { id: "tahu", x: 800, w: 730, drop: -64, tall: 0.55, peak: 0.03, front: false, order: 1, tag: [842, -326, 5], paper: "#ffd000" },
  { id: "risoles", x: 1010, w: 690, drop: 36, tall: 0.524, peak: 0.02, front: true, order: 5, tag: [950, -92, -4], paper: "#c9f20a" },
  { id: "mendoan", x: 1236, w: 640, drop: -50, tall: 0.639, peak: -0.05, front: false, order: 2, tag: [1196, -462, 5], paper: "#fffdf4" },
];
// The bag stands with the middle of its foot at x; `mouth` is how high its rim is.
export const BAG = { x: 1248, drop: 14, scale: 0.47, mouth: 374, w: 362 };
// Outside the pile it floats above the bottom right corner: `gap` from the edges, `share` of its size in the pile.
export const FLOAT = { gap: 40, share: 0.75 };
export const TO_PILE = [PILE + 44, PILE + 124]; // where it goes to its place in the pile,
export const FROM_PILE = [GEROBAK - 6, GEROBAK + 74]; // and, on a phone, back to floating

// The cart at the end of the zoom: its picture (1920 x 1536) with `middle` and `counter` the point it is
// placed by, `foot` where its wheel stands, and `inside` its window: left, top, right, bottom. What is
// seen through the window (back posts, shelf) is drawn behind the heaps, the rest in front of them.
export const CART = { w: 1920, h: 1536, middle: 961, counter: 731, foot: 1452, inside: [447, 163, 1479, 773] };
// Behind the cart: the big word.
export const PRAISE = { word: "BIKIN NAGIH", ink: "#1f2bff" };
// FILLERS, like the prices above and SHOP below: made-up reviews, to be replaced by real customers'
// words before the site goes live. They scroll up in this order, left and right in turn.
export const REVIEWS = [
  { quote: "Beli lima, sampai rumah tinggal dua. Bakwannya bikin nagih.", paper: "#fffdf4" },
  { quote: "Digigit sejam kemudian masih bunyi. Kriuknya awet.", paper: "#ffd000" },
  { quote: "Risolesnya selalu habis duluan. Anak-anak rebutan.", paper: "#c9f20a" },
  { quote: "Pedasnya betulan. Saya kapok, besok ke sini lagi.", paper: "#fffdf4" },
  { quote: "Cirengnya kenyal di dalam, garing di luar. Pas.", paper: "#ffd000" },
  { quote: "Tahu isinya penuh sayur. Dua potong sudah kenyang.", paper: "#c9f20a" },
].map((r) => ({ name: "Nama Pelanggan", ...r }));

// The end: the word, and where the bag stands (`up` above the bottom edge).
export const CLOSE = { text: "BUNGKUS!", size: 262, field: "#c9f20a", ink: "#e5200f", bag: { x: 655, up: 34, scale: 1.3 } };
// FILLERS: the shop's own details, to be decided. While `phone` is null the order button opens WhatsApp
// with the order written out and lets the visitor choose who gets it. `phone` is digits only, with the
// country code: "62812...".
export const SHOP = { phone: null, address: "Jl. Nama Jalan No. 1", hours: "Setiap hari, 15.00\u2060–\u206021.00" };
