// The plain page: the whole site as ordinary HTML, for whoever comes without JavaScript, and what search engines and link
// previews read. `render` takes index.html and the content of menu.json and returns the new index.html. It only makes
// strings (no files, no browser), so that a server can call it too. build.mjs calls it here.
import { ITEMS as DISHES, CART, CHILLIES, CLOSE, HEAPS, LINES, PINK, PRAISE, RED, STAGE, TITLE, TOWN, VISIT, hoursIn, routeOf, rupiah } from "../content.js";
import { ADVANCE } from "../metrics.js";

const NARROW = 62; // the letters' width on a phone, as in layout.js
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const share = (n) => `${+(100 * n).toFixed(2)}%`;

// How long a line is in Anybody 900 at this width, in em.
const lengthOf = (text, wdth) =>
  [...text].reduce((sum, c) => {
    const at = (wdth - 50) / 10;
    const i = Math.min(ADVANCE[c].length - 2, Math.floor(at));
    return sum + ADVANCE[c][i] + (ADVANCE[c][i + 1] - ADVANCE[c][i]) * (at - i);
  }, 0);

// A huge line from edge to edge. styles: --p its size on a phone, --l and --w its size and letter width on a wide window, in
// hundredths of the window's width. `label` is what is read out, where that differs.
function word(tag, lines, { ink, size = 300, id = "", label = "" }) {
  const spans = lines.map((line) => {
    const text = line.text ?? line;
    const room = (STAGE.right - STAGE.left) / size;
    let [lo, hi] = [50, 150];
    for (let k = 0; k < 20; k++) lengthOf(text, (lo + hi) / 2) < room ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
    const wide = Math.min(size, (STAGE.right - STAGE.left) / lengthOf(text, lo));
    const style = `--p:${(89.5 / lengthOf(text, NARROW)).toFixed(2)};--l:${((wide / STAGE.w) * 100.5).toFixed(2)};--w:${lo.toFixed(1)}${line.ink ? `;color:${line.ink}` : ""}`;
    return `<span style="${style}"${label ? ' aria-hidden="true"' : ""}>${esc(text)}</span>`;
  });
  return `<${tag} class="kata"${id ? ` id="${id}"` : ""} style="color:${ink}">${label ? `<span class="baca">${esc(label)}</span>` : ""}${spans.join(" ")}</${tag}>`;
}

// AVIF, or WebP for an old browser. `at` is its box in its parent: left, top, width, in shares of the parent's.
function picture(name, [w, h], { alt = "", at, style = "", now = false, name: className = "" } = {}) {
  const box = at ? `left:${share(at[0])};top:${share(at[1])};width:${share(at[2])};` : "";
  return `<picture${className ? ` class="${className}"` : ""}${box || style ? ` style="${box}${style}"` : ""}><source type="image/avif" srcset="img/${name}.avif"><img src="img/${name}.webp" width="${w}" height="${h}" alt="${esc(alt)}"${now ? (now === "first" ? ' fetchpriority="high"' : "") : ' loading="lazy" decoding="async"'}></picture>`;
}

// The wok of the opening, full. Places in it are those of opening.js, in a box of 1180 x 572.
const FRYING = [
  ["tahu", 668, 50, 0.57, -14],
  ["mendoan", 1048, 170, 0.56, 30],
  ["bakwan", 880, 128, 0.62, -10],
  ["cireng", 430, 104, 0.59, 20],
  ["risoles", 830, 264, 0.6, 8],
  ["pisang", 585, 222, 0.67, 12],
];
function wok() {
  const [w, h] = [1180, 572];
  const food = FRYING.map(([id, x, y, size, turn]) => {
    const it = DISHES.find((dish) => dish.id === id);
    const wide = it.w * size;
    return picture(id, [it.w, it.h], { now: true, at: [(x - 130 - wide / 2) / w, (y + 118 - (it.h * size) / 2) / h, wide / w], style: `transform:rotate(${turn}deg) scaleY(.82)` });
  });
  return `<div class="wajan" role="img" aria-label="Enam macam gorengan di wajan penuh minyak panas">
${[picture("wok", [2000, 970], { now: "first", at: [0, 0, 1] }), ...food, picture("wok-front", [2000, 496], { now: true, at: [0, (572 - 292.6) / h, 1] })].join("\n")}
</div>`;
}

// The cart with the six heaps in it, as at the end of the zoom (gerobak.js), in the cart picture's own units.
function cart() {
  const near = (x) => 720 + (x - 720) * 0.72; // CLOSER in layout.js
  const [a, z] = [HEAPS[0], HEAPS.at(-1)];
  const [left, right] = [near(a.x) - a.w * 0.47, near(z.x) + z.w * 0.47];
  const [x0, y0, x1] = CART.inside;
  const k = ((x1 - x0) * 0.985) / (right - left);
  const heaps = [...HEAPS]
    .sort((p, q) => p.front - q.front)
    .map((heap) => {
      const x = CART.middle + (near(heap.x) - (left + right) / 2) * k;
      const foot = CART.counter + (heap.drop * 0.28 + 26) * k;
      return picture(`heap-${heap.id}`, [1100, Math.round(1100 * heap.tall)], { at: [(x - (heap.w * k) / 2) / CART.w, (foot - heap.w * heap.tall * k) / CART.h, (heap.w * k) / CART.w] });
    });
  return `<div class="gerobak" role="img" aria-label="Gerobak hijau berisi enam tumpukan gorengan">
${[picture("cart-inside", [1032, 610], { at: [x0 / CART.w, y0 / CART.h, (x1 - x0) / CART.w] }), ...heaps, picture("cart-front", [CART.w, CART.h], { at: [0, 0, 1] })].join("\n")}
</div>`;
}

const mark = '<p class="merek">gorengan.</p>';

function dish(it, look) {
  const room = (240 / 640) * Math.max(look.w, look.h); // the shadow's picture has blur room all round
  const shadow = picture(`${it.id}-shadow`, [look.w + room, look.h + room].map(Math.round), { name: "bayang", at: [-room / 2 / look.w, (54 - room / 2) / look.h, (look.w + room) / look.w] });
  const food = picture(it.id, [look.w, look.h], { alt: it.label });
  return `<section class="menu" style="background:${look.field}${look.text ? `;color:${look.text}` : ""}">
${mark}
${word("h2", [look.word], { ink: look.ink, id: it.id, label: it.label })}
<div class="makanan" style="--besar:${+(look.w / 5.4).toFixed(1)};transform:rotate(${look.turn}deg)">${shadow}${food}</div>
<div class="keterangan"><p class="harga">${rupiah(it.price)} <small>per potong</small></p><p>${esc(it.story)}</p></div>
</section>`;
}

function review(r, k) {
  const paper = ["#fffdf4", "#ffd000", "#c9f20a"][k % 3];
  return `<figure style="background:${paper}"><div role="img" aria-label="Lima bintang">★★★★★</div><blockquote>“${esc(r.quote)}”</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`;
}

function page({ shop, socials, items, reviews }) {
  const { when, times } = hoursIn(shop.hours);
  const chilli = (k) => picture(`rawit-${CHILLIES[k].img}-lit`, [680, 292], { style: `transform:rotate(${CHILLIES[k].turn}deg)` });
  return `<main class="polos" id="polos">
<section class="buka" style="background:${TITLE.field}">
${mark}
${word("h1", [TITLE.word], { ink: TITLE.ink, size: TITLE.size, label: "Gorengan" })}
<p class="kabar">Digoreng sedikit-sedikit, dari sore sampai habis.</p>
<p class="jalan"><a class="tombol" href="#pesan">Harga dan alamat</a> <a class="tombol garis" href="#${items[0].id}">Lihat menunya</a></p>
${wok()}
</section>
${DISHES.map((look) => dish(items.find((it) => it.id === look.id), look)).join("\n")}
<section class="cabe" style="background:${RED.field}">
${mark}
${word("h2", LINES, { ink: LINES[0].ink })}
<p class="kabar">${esc(RED.copy)}</p>
<div class="rawit">${[0, 1, 2, 3].map(chilli).join("")}</div>
</section>
<section class="nagih" style="background:${PINK}">
${mark}
${word("h2", [PRAISE.word], { ink: PRAISE.ink })}
<div class="pasar">${picture("market", [2264, 1274])}${cart()}</div>
<div class="ulasan">${reviews.map(review).join("\n")}</div>
</section>
<section class="pesan" id="pesan" style="background:${CLOSE.field}">
${mark}
${word("h2", [CLOSE.text], { ink: CLOSE.ink, size: CLOSE.size })}
<div class="dua">
<div>
<ul>${items.map((it) => `<li>${picture(`${it.id}-1`, [50, 42])}<span>${esc(it.label)}</span><span>${rupiah(it.price)}</span></li>`).join("\n")}</ul>
<p>Pesan dari sini butuh JavaScript. Tanpa itu, langsung saja ke gerobaknya.</p>
</div>
</div>
</section>
<section class="mampir" style="background:${VISIT.field}">
${mark}
${word("h2", [VISIT.word], { ink: VISIT.ink, size: VISIT.size })}
<div class="denah"><div class="kota">${["peta", "tempat"].map((name) => `<img src="img/${name}.svg" width="${TOWN.w}" height="${TOWN.h}" alt="" loading="lazy" decoding="async">`).join("")}</div>${cart()}</div>
<div class="alamat">
<dl><dt>Mangkal di</dt><dd>${esc(shop.address)}</dd><dt>${esc(when)}</dt><dd class="jam">${esc(times)}</dd></dl>
<p class="jalan"><a class="tombol" href="${esc(routeOf(shop))}">Rute</a> ${socials.map((it) => `<a href="${esc(it.url)}">${esc(it.name)}</a>`).join(" ")}</p>
</div>
</section>
</main>`;
}

// For Google: the shop and its menu. Only once the details are real, because Google may show them as they are.
function shopData({ site, shop, items }) {
  const address = { "@type": "PostalAddress", streetAddress: shop.address, addressLocality: shop.city, addressRegion: shop.region, postalCode: shop.postalCode, addressCountry: "ID" };
  const time = (t) => t.replace(".", ":");
  const prices = items.map((it) => it.price);
  const data = {
    "@context": "https://schema.org",
    "@type": "FoodEstablishment",
    name: shop.name,
    description: site.description,
    url: site.url,
    image: `${site.url}img/bagikan.jpg`,
    telephone: shop.phone ? `+${shop.phone}` : undefined,
    servesCuisine: "Gorengan",
    priceRange: `Rp${rupiah(Math.min(...prices))}–${rupiah(Math.max(...prices))}`,
    address: Object.fromEntries(Object.entries(address).filter(([, value]) => value)),
    openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: shop.hours.days, opens: time(shop.hours.open), closes: time(shop.hours.close) },
    hasMenu: {
      "@type": "Menu",
      url: site.url,
      hasMenuItem: items.map((it) => ({
        "@type": "MenuItem",
        name: it.label,
        description: it.story,
        offers: { "@type": "Offer", price: it.price, priceCurrency: "IDR" },
      })),
    },
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

// `site.real` in menu.json says that the shop's details are real and the page may be found; `site.url` is its address, with a
// slash at the end. Until then search engines are asked to stay away.
function head(menu) {
  const { site, shop } = menu;
  const open = site.real && site.url;
  const card = {
    "og:type": "website",
    "og:site_name": shop.name,
    "og:locale": "id_ID",
    "og:title": site.title,
    "og:description": site.description,
    ...(site.url && { "og:url": site.url, "og:image": `${site.url}img/bagikan.jpg`, "og:image:width": 1200, "og:image:height": 630, "og:image:alt": "Wajan penuh gorengan di bawah tulisan GORENGAN" }),
  };
  return [
    `<title>${esc(site.title)}</title>`,
    `<meta name="description" content="${esc(site.description)}">`,
    open ? "" : '<meta name="robots" content="noindex">',
    site.url ? `<link rel="canonical" href="${esc(site.url)}">` : "",
    ...Object.entries(card).map(([key, value]) => `<meta property="${key}" content="${esc(value)}">`),
    site.url ? '<meta name="twitter:card" content="summary_large_image">' : "",
    open ? shopData(menu) : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// Puts `text` between the marks <!-- isi:name --> and <!-- /isi:name -->.
function fill(html, name, text) {
  const [from, to] = [`<!-- isi:${name} -->`, `<!-- /isi:${name} -->`];
  const [a, z] = [html.indexOf(from), html.indexOf(to)];
  if (a < 0 || z < a) throw new Error(`index.html has lost its marks for "${name}"`);
  return `${html.slice(0, a + from.length)}\n${text}\n${html.slice(z)}`;
}

export function render(html, menu) {
  for (const look of DISHES) if (!menu.items.some((it) => it.id === look.id)) throw new Error(`menu.json has no "${look.id}"`);
  return fill(fill(html, "kepala", head(menu)), "polos", page(menu));
}
