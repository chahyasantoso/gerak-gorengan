// What the page says and where the camera stands for each scene. Shared by the page and the
// motion module, so it reads no browser global.
//
// Camera stops come from blender/looks/scenes.py, so the site opens on the same framings as the
// six stills you approved. Numbers are in Blender's space (z up, the cart's front faces -y);
// `stage` turns them into three.js's (y up, the front faces +z).

/** The six scenes, top to bottom. `at` is where each sits in the page's scroll, 0 to 1. */
export const SCENES = [
  {
    id: "pembuka",
    kicker: "Etalase gorengan",
    title: "Gorengan, hangat dari gerobak.",
    body: "Enam rasa, digoreng sore ini. Gulir pelan, kita lihat dari dekat.",
    // the whole cart, turned a little, sitting right of the words
    camera: { center: [0, 0, 0.9], radius: 1.0, elev: 12, azim: -32, lens: 50, fill: 0.4, side: -1.2 },
  },
  {
    id: "putar",
    screens: 2.5, // the cart turns a full circle while the words stay
    kicker: "Etalase",
    title: "Satu gerobak, enam rasa.",
    body: "Tahu isi, pisang goreng, bakwan, cireng, risoles, mendoan. Semuanya di balik kaca.",
    camera: { center: [0.12, 0, 1.02], radius: 0.72, elev: 8, azim: 0, lens: 60, fill: 0.9, side: 0 },
  },
  {
    id: "masuk",
    kicker: "Lebih dekat",
    title: "Masuk ke balik kaca.",
    body: "Tumpukan yang masih hangat, satu baki untuk tiap rasa.",
    names: true, // the six kinds settle into a grid under the words
    camera: { center: [0.24, 0, 0.96], radius: 0.42, elev: 30, azim: 0, lens: 40, fill: 0.9, side: -0.07 },
  },
  {
    id: "satu",
    screens: 3, // the six pieces take turns on the plate while the words stay
    kicker: "Satu per satu",
    title: "Kenali tiap gorengan.",
    body: "Gulir untuk ganti gorengan. Geser ke samping untuk memutarnya.",
    pieces: true, // each kind's name and example price, one at a time, under the words
    // the enamel plate on the studio floor, in front of the cart, seen close from the front left
    camera: { center: [0.3, -2.6, 0.03], radius: 0.15, elev: 24, azim: -22, lens: 70, fill: 0.7, side: -0.08 },
  },
  {
    id: "ambil",
    screens: 1.6, // a little longer, so there is time to take a few
    kicker: "Ambil sendiri",
    title: "Pilih, ambil, masuk kantong.",
    body: "Ketuk gorengan di baki untuk memasukkannya ke kantong. Contoh harga Rp1.500 sampai Rp2.500 sebiji.",
    camera: { center: [0.24, 0, 1.0], radius: 0.45, elev: 24, azim: -18, lens: 60, fill: 0.95, side: 0 },
  },
  {
    id: "tutup",
    screens: 2.5, // the lamp goes out, the cart rolls off to the left past the words, then the name
    kicker: "Sudah malam",
    title: "Sampai besok.",
    body: "Contoh tempat: Jl. Kenanga No. 12, depan sekolah. Contoh jam buka: 15.00 sampai 22.00.",
    // once the cart has gone: the name, big, and a way back to the top
    outro: { word: "Gorengan", button: "Kembali ke atas" },
    camera: { center: [0, 0, 0.9], radius: 1.0, elev: 4, azim: 0, lens: 50, fill: 0.42, side: -1.1 },
  },
];

/** The six kinds, in tray order: trays 1 to 3 are the front row, 4 to 6 the back. */
// `price` is an example only, and the page says so; `tint` washes the studio while the kind is on the plate.
export const KINDS = [
  { id: "tahu-isi", name: "Tahu isi", price: "Rp2.000", tint: "#F2E0C2" },
  { id: "pisang-goreng", name: "Pisang goreng", price: "Rp2.000", tint: "#F5E2AE" },
  { id: "bakwan", name: "Bakwan", price: "Rp1.500", tint: "#EDE5C6" },
  { id: "cireng", name: "Cireng", price: "Rp1.500", tint: "#F0EBE2" },
  { id: "risoles", name: "Risoles", price: "Rp2.500", tint: "#F1D9BB" },
  { id: "mendoan", name: "Mendoan", price: "Rp2.000", tint: "#E3E8D0" },
];

/** How far the cart rolls at closing time, in metres (to the left, across the words), and its wheels' radius (blender/assets/gerobak.py). */
export const ROLL = -4.2;
export const WHEEL_R = 0.28;

/** Where the plate sits on the studio floor, in Blender's space; a piece rests this high on it. */
export const PLATE = [0.3, -2.6, 0];
export const PIECE_LIFT = 0.004;

/** The studio's own colour, when no piece washes it. */
export const STUDIO = "#F4F1EA";

/** How long each scene holds the camera still past its ends, in screens of scroll. */
const HOLD_SCREENS = 0.18;

/**
 * Where each scene sits in the page's scroll, 0 to 1. A scene takes `screens` screens of page
 * (one by default) and its words stay pinned through them, so it spans from where its top meets
 * the top of the view (`start`) to where its bottom meets the bottom (`end`). A one-screen scene
 * starts and ends at the same point.
 */
export const SPANS = (() => {
  let top = 0;
  const tops = SCENES.map((s) => {
    const at = top;
    top += s.screens ?? 1;
    return [at, at + (s.screens ?? 1) - 1];
  });
  const range = top - 1; // the page scrolls its height less one screen
  return tops.map(([a, b]) => ({ start: a / range, end: b / range, hold: HOLD_SCREENS / range }));
})();

/** Total height of the page, in screens. */
export const SCREENS = SCENES.reduce((n, s) => n + (s.screens ?? 1), 0);

const rad = (d) => (d * Math.PI) / 180;

/**
 * The camera pose for one stop at a screen `aspect` (width / height): the rig's target and
 * turn, the tilt, the camera's distance and lens. On a wide screen these are the sums of
 * `studio.camera` in Blender, so a stop frames the cart the way its still does.
 */
export function stage(stop, aspect) {
  const { center, radius, elev, azim, lens } = stop;
  const tall = aspect < 1;
  // On a tall screen the cart takes the whole width and sits in the upper part, over the words.
  const side = tall ? 0 : stop.side;
  const fill = tall ? Math.min(0.88, stop.fill * 2) : stop.fill;
  const half = Math.atan(18 / lens); // half the field of view across the sensor's 36 mm
  const across = tall ? Math.atan(Math.tan(half) * aspect) : half;
  const dist = radius / Math.sin(across * fill);
  const lift = tall ? 0.3 * dist * Math.tan(half) : 0;
  const a = rad(azim);
  // Blender's right-hand direction for this azimuth, (cos a, sin a, 0), shifted the target
  const bx = center[0] + Math.cos(a) * side;
  const by = center[1] + Math.sin(a) * side;
  const bz = center[2] - lift;
  return {
    rig: { x: bx, y: bz, z: -by, rotateY: azim },
    tilt: { rotateX: -elev },
    camera: { z: dist, lens },
  };
}
