// Shared by the page and the motion module. No browser globals here.
// Distances are stage units. The composition is 1440 units wide and at least STAGE.low tall. In a
// window wider than that shape it keeps its height and gains `s` units on each side: the words, the
// heaps and the page's edges spread into them (at most STAGE.spread), the rest stays in the middle.
// What the shop itself decides (names, stories, prices, reviews, address, hours) is in menu.json. After a change there, run
// `node web/make/build.mjs`: it writes menu.js and the plain page in index.html.
import { MENU } from "./menu.js";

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
export const MAMPIR = 2170; // the cart rolling off, and in again from the other side,
export const WIPED = 2282; // where it has left, and the yellow lies over all that was there,
export const PARKED = 2360; // where it stands still on the map,
export const TOTAL = 2405; // and the page's last rest

// One stop per gorengan, in menu order: the look of each, by its `id` in menu.json. `r` is the rolling radius, `x` where it rests, `turn` its
// angle at rest, `w`/`h` its cut-out's box, `text` the small
// type's colour when it is not the page's off-white.
const DISHES = [
  {
    id: "pisang",
    word: "PISANG",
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
    field: "#007d6d",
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
    field: "#12106b",
    ink: "#ff5fa8",
    w: 400,
    h: 573,
    r: 235,
    x: 720,
    turn: 14,
  },
];
export const ITEMS = DISHES.map((dish) => ({ ...dish, ...MENU.items.find((it) => it.id === dish.id) }));
// 2000 as it is written on the site: 2.000.
export const rupiah = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");

// The chilli section. `mid` is the middle of a line's capitals, from the line's top. The second line and the
// chilli after it leave room for the bag at the bottom right.
export const RED = { field: "#e5200f", copy: "Cabe rawitnya gratis. Ambil secukupnya, jangan sok kuat." };
export const LINES = [
  { text: "SATU GIGIT,", left: 40, right: 1372, top: 128, mid: 105, size: 296, ink: "#fffdf4" },
  { text: "SATU CABE.", left: 52, right: 1138, top: 530, mid: 105, size: 296, ink: "#c9f20a" },
];
// The chillies: a handful of small green cabe rawit. Each: picture, length with its stem, where it comes to rest (its
// middle, on a 900-unit-tall stage), and how it flies in: `lane` its height, `lead` how far ahead of the red's edge.
// `tall` is its place on a phone: above 100 from the top, below 700 around the space under the words (830 is its middle),
// with its own turn where it needs one.
export const CHILLIES = [
  { img: 1, w: 236, x: 478, y: 60, turn: 16, tall: [806, 84], lane: 130, lead: -60 },
  { img: 2, w: 224, x: 1212, y: 408, turn: -26, tall: [1078, 352, -66], lane: 455, lead: -300 },
  { img: 3, w: 232, x: 1322, y: 474, turn: 158, tall: [1052, 498], lane: 690, lead: -120 },
  { img: 4, w: 230, x: 84, y: 380, turn: -40, tall: [362, 350, -112], lane: 330, lead: -230 },
  { img: 3, w: 240, x: 846, y: 842, turn: 8, tall: [668, 800], lane: 590, lead: -40 },
  { img: 2, w: 228, x: 262, y: 836, turn: -14, tall: [452, 786], lane: 820, lead: -210 },
  { img: 4, w: 216, x: 652, y: 46, turn: -168, tall: [1016, 92], lane: 210, lead: -190 },
  { img: 1, w: 220, x: 170, y: 446, turn: 24, tall: [410, 506], lane: 400, lead: -90 },
  { img: 2, w: 214, x: 1010, y: 822, turn: -152, tall: [1024, 776], lane: 760, lead: -330 },
  { img: 1, w: 226, x: 1270, y: 580, turn: -6, tall: [962, 838], lane: 530, lead: -170 },
  { img: 3, w: 218, x: 420, y: 850, turn: 170, tall: [392, 846], lane: 870, lead: -80 },
  { img: 4, w: 222, x: 1226, y: 664, turn: 12, tall: [812, 846], lane: 270, lead: -350 },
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
// The bag; `mouth` is how high its rim is.
export const BAG = { scale: 0.47, mouth: 374, w: 362 };
// Until the end it is an icon at the bottom right corner, on a white disc `gap` from the edges. The disc's middle is
// `up` above the bag's foot and its radius is `r`, in the bag's own units, so that the bag's top pokes out of it.
export const FLOAT = { gap: 36, up: 118, r: 250, wide: 0.3, narrow: 0.344 };

// The cart at the end of the zoom: its picture (1920 x 1536) with `middle` and `counter` the point it is
// placed by, `foot` where its wheel stands, and `inside` its window: left, top, right, bottom. What is
// seen through the window (back posts, shelf) is drawn behind the heaps, the rest in front of them.
export const CART = { w: 1920, h: 1536, middle: 961, counter: 731, foot: 1452, inside: [447, 163, 1479, 773] };
// Behind the cart: the big word.
export const PRAISE = { word: "BIKIN NAGIH", ink: "#1f2bff" };
// The reviews scroll up in this order, left and right in turn, on these papers in turn.
const PAPERS = ["#fffdf4", "#ffd000", "#c9f20a"];
export const REVIEWS = MENU.reviews.map((r, k) => ({ ...r, paper: PAPERS[k % PAPERS.length] }));

// The ending: the word, and the map the cart parks on. On a wide window the map takes `share` of the page's width, at the
// right. The map's picture is `w` x `h` (make/peta.py draws it): `x` and `street` are where
// the cart's wheel stands on its main street.
export const VISIT = { word: "MAMPIR!", size: 262, inside: 0.06, field: "#ffd000", ink: "#e5200f" };
export const TOWN = { w: 4000, h: 1300, street: 1040, x: 1650, share: 0.58 };
// The accounts, as round stickers: the big word on each, its colours and how it is stuck on, by its `id` in menu.json.
const STICKERS = {
  instagram: { word: "IG", field: "#1f2bff", ink: "#ffd000", turn: -11 },
  tiktok: { word: "TIKTOK", field: "#e5200f", ink: "#c9f20a", turn: 9 },
};
export const SOCIALS = MENU.socials.map((it) => ({ ...it, ...STICKERS[it.id] }));

// Bungkus: the word, and where the bag stands (`up` above the bottom edge).
export const CLOSE = { text: "BUNGKUS!", size: 262, field: "#c9f20a", ink: "#e5200f", bag: { x: 655, up: 34, scale: 1.3 } };

const DAYS = { Monday: "Senin", Tuesday: "Selasa", Wednesday: "Rabu", Thursday: "Kamis", Friday: "Jumat", Saturday: "Sabtu", Sunday: "Minggu" };
const daysOf = ({ days }) => (days.length === 7 ? "setiap hari" : days.map((day) => DAYS[day]).join(", "));
// "Setiap hari, 15.00-21.00", with a dash that never starts a line.
export function hoursOf(hours) {
  const when = daysOf(hours);
  return `${when[0].toUpperCase()}${when.slice(1)}, ${hours.open}\u2060\u2013\u2060${hours.close}`;
}
// The same in two parts: "Buka setiap hari" and "15.00-21.00".
export const hoursIn = (hours) => ({ when: `Buka ${daysOf(hours)}`, times: `${hours.open}\u2013${hours.close}` });
// The way there from wherever the visitor is, in Google Maps.
export const routeOf = ({ address, city, region, postalCode }) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([address, city, region, postalCode].filter(Boolean).join(", "))}`;
export const SHOP = { address: MENU.shop.address, hours: hoursOf(MENU.shop.hours), ...hoursIn(MENU.shop.hours), route: routeOf(MENU.shop) };
