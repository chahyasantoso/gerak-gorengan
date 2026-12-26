# Draws the map of the ending, img/peta.svg, and the places on it, img/tempat.svg: a neighbourhood that does not exist, drawn as a street map is. First the main
# streets, the river and the railway, by hand; then every part between them is cut up into blocks by side streets, every block
# into plots, and every plot gets a house. The cart parks on the main street by itself (mampir.js), so it is not in the picture.
# Its size, its main street and the cart's place are in TOWN in content.js; keep them the same here. The main street has the name
# of the shop's address in menu.json: draw the map again when that changes. The places are a picture of their own, because on the
# page each one pops up by itself: places.js, also written here, says where each is and which part of the picture it has. The names are drawn as shapes, since a picture cannot
# use the page's fonts.
# Needs: pip install fonttools brotli shapely. Run: python web/make/peta.py
import json
import math
import random
import re
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import polygonize, split, unary_union

WEB = Path(__file__).resolve().parent.parent
W, H = 4000, 1300
MAIN_Y = 1022  # the middle of the main street where the cart drives; there it is straight
rnd = random.Random(7)

# What is what, as on any street map, in tones that go with the site's yellow, blue, lime and teal.
LAND, HOUSE, BIG = "#f7efdc", "#e9d9b4", "#dcc692"
ROAD, EDGE, MAIN, MAIN_EDGE = "#ffffff", "#dccba3", "#ffd000", "#d99a00"
WATER, GREEN, TREE = "#7db4ff", "#b9e86b", "#8fcb45"
INK, PAPER, WET = "#17120c", "#fffdf4", "#1f2bff"
RED, BLUE, TEAL, PURPLE, LEAF = "#e5200f", "#1f2bff", "#007d6d", "#6a1bd6", "#2f7a12"

out = []


# --- lines and areas

# A smooth line through the points (Catmull-Rom).
def through(points, step=14):
    p = [points[0], *points, points[-1]]
    line = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        n = max(2, int(math.dist(b, c) / step))
        for k in range(n):
            t = k / n
            line.append(tuple(0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t**3) for i in (0, 1)))
    return LineString([*line, points[-1]])


def path_of(geometry, closed=True):
    if geometry.is_empty:
        return ""
    if hasattr(geometry, "geoms"):
        return "".join(path_of(g, closed) for g in geometry.geoms)
    rings = [geometry.exterior, *geometry.interiors] if geometry.geom_type == "Polygon" else [geometry]
    d = []
    for ring in rings:
        points = [(round(x), round(y)) for x, y in ring.coords]
        if closed:
            points = points[:-1]
        d.append(f"M{points[0][0]} {points[0][1]}l")
        d.append(" ".join(f"{b[0] - a[0]} {b[1] - a[1]}" for a, b in zip(points, points[1:]) if a != b).replace(" -", "-"))
        if closed:
            d.append("z")
    return "".join(d)


def fill(geometry, color):
    out.append(f'<path fill="{color}" d="{path_of(geometry)}"/>')


def stroke(lines, width, color, more=""):
    d = "".join(path_of(line.simplify(0.7), closed=False) for line in lines)
    out.append(f'<path fill="none" stroke="{color}" stroke-width="{width}" stroke-linejoin="round" {more}d="{d}"/>')


# --- the plan

main = through([(-40, 1108), (420, 1086), (840, 1040), (1220, MAIN_Y), (1500, MAIN_Y), (2600, MAIN_Y), (3500, MAIN_Y), (4040, MAIN_Y)])
river = through([(2330, -40), (2290, 150), (2150, 330), (2070, 520), (2075, 700), (2150, 860), (2205, 1022), (2190, 1170), (2110, 1340)])
rail = through([(4040, 330), (3560, 420), (3120, 590), (2900, 800), (2790, 1022), (2720, 1340)])
second = {  # the wider streets
    "Jl. Bakwan Raya": through([(-40, 640), (420, 600), (880, 640), (1330, 700), (1700, 640), (2100, 600), (2560, 640), (3000, 500), (3500, 300), (4040, 200)]),
    "Jl. Cireng": through([(980, -40), (1010, 260), (960, 640), (1010, 1030), (1060, 1340)]),
    "Jl. Tahu Isi": through([(1885, -40), (1850, 330), (1890, 640), (1912, 1022), (1870, 1340)]),
    "Jl. Risoles": through([(2520, -40), (2560, 300), (2540, 660), (2490, 1022), (2500, 1340)]),
    "Jl. Pisang Raja": through([(-40, 250), (480, 230), (990, 270), (1450, 330), (1860, 290), (2250, 210), (2560, 270), (3060, 120), (3300, -40)]),
    "Jl. Mendoan": through([(3380, -40), (3330, 340), (3390, 700), (3360, 1022), (3400, 1340)]),
    "Jl. Wajan": through([(330, -40), (400, 260), (350, 620), (420, 1080), (380, 1340)]),
}
WIDE, SECOND, SIDE, LANE = 58, 32, 19, 11

frame = box(-30, -30, W + 30, H + 30)
wide_lines = [main, *second.values()]
streets = {SIDE: [], LANE: []}


# Cuts an area in two across its longest side, about in the middle; `skew` turns the cut a little.
def halves(area, skew):
    corners = list(area.minimum_rotated_rectangle.exterior.coords)
    sides = sorted(((math.dist(a, b), a, b) for a, b in zip(corners[:2], corners[1:3])), key=lambda it: -it[0])
    (long, a, b), (short, *_ ) = sides
    turn = math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi / 2 + rnd.uniform(-skew, skew)
    middle = area.minimum_rotated_rectangle.centroid
    along = rnd.uniform(-0.1, 0.1) * long
    x = middle.x + along * (b[0] - a[0]) / long
    y = middle.y + along * (b[1] - a[1]) / long
    # A slight bend, as side streets have.
    reach, bend = long + short, rnd.uniform(-1, 1) * short * 0.07 * (skew > 0)
    dx, dy = math.cos(turn), math.sin(turn)
    points = [(x + dx * reach * t - dy * bend * math.cos(min(1, abs(t) * 2.6) * math.pi / 2), y + dy * reach * t + dx * bend * math.cos(min(1, abs(t) * 2.6) * math.pi / 2)) for t in (k / 24 for k in range(-24, 25))]
    line = LineString(points)
    parts = [g for g in split(area, line).geoms if g.geom_type == "Polygon"]
    return parts, line.intersection(area), long, short


def lines_in(geometry):
    return [g for g in getattr(geometry, "geoms", [geometry]) if g.geom_type == "LineString" and g.length > 20]


# The side streets: an area is cut until it is a block. The last cuts are only lanes (gang).
blocks = []


def cut(area, depth=0):
    if area.area < 30_000 or depth > 9:
        blocks.append(area)
        return
    parts, line, long, short = halves(area, 0.09)
    if len(parts) < 2:
        blocks.append(area)
        return
    streets[SIDE if area.area > 95_000 else LANE].extend(lines_in(line))
    for part in parts:
        cut(part, depth + 1)


for area in polygonize(unary_union([*wide_lines, river, rail, frame.exterior])):
    cut(area)

water = river.buffer(34)
bank = river.buffer(50)
taken = unary_union([
    main.buffer(WIDE / 2 + 7), *(line.buffer(SECOND / 2 + 5) for line in second.values()), bank, rail.buffer(20),
    *(line.buffer(SIDE / 2 + 4) for line in streets[SIDE]), *(line.buffer(LANE / 2 + 3) for line in streets[LANE]),
])

# Blocks that are something else than houses, by a point in them.
GREENS = [(1420, 500), (1560, 470), (2010, 420), (2700, 900), (700, 420), (3050, 800), (3700, 620)]
greens, houses, big = [], [], []


def plots(area, target):
    if area.area < target:
        return [area]
    parts, *_ = halves(area, 0)
    return [p for part in parts for p in plots(part, target)] if len(parts) > 1 else [area]


for whole in blocks:
    for block in getattr(whole.difference(taken), "geoms", [whole.difference(taken)]):
        if block.geom_type != "Polygon" or block.area < 500:
            continue
        if any(whole.contains(Point(p)) for p in GREENS):
            greens.append(block.buffer(-3).buffer(3))
            continue
        edge = block.exterior.buffer(9)
        grand = rnd.random() < 0.12
        for plot in plots(block, 9000 if grand else rnd.choice([1900, 2400, 3100])):
            if not plot.intersects(edge) and rnd.random() < 0.75 or rnd.random() < 0.05:
                continue  # a yard
            house = plot.buffer(-rnd.choice([3, 4, 5]), join_style=2)
            if house.geom_type != "Polygon" or house.area < 260:
                continue
            corners = list(house.minimum_rotated_rectangle.exterior.coords)[:4]
            if rnd.random() < 0.45:  # not every house is a plain box
                k = rnd.randrange(4)
                a, b, c = corners[k], corners[k - 1], corners[(k + 1) % 4]
                u, w = rnd.uniform(0.3, 0.55), rnd.uniform(0.3, 0.55)
                p, q = [(a[i] + (b[i] - a[i]) * u) for i in (0, 1)], [(a[i] + (c[i] - a[i]) * w) for i in (0, 1)]
                notch = Polygon([a, p, (p[0] + q[0] - a[0], p[1] + q[1] - a[1]), q]).buffer(0.5, join_style=2)
                house = house.difference(notch)
                if house.geom_type != "Polygon":
                    continue
            (big if grand else houses).append(house.simplify(1.5))

# --- drawing

fill(box(0, 0, W, H), LAND)
for house_set, color in ((houses, HOUSE), (big, BIG)):
    out.append(f'<path fill="{color}" d="{"".join(path_of(h) for h in house_set)}"/>')
for area in greens:
    fill(area.simplify(0.8), GREEN)
trees = []
for area in greens:
    x0, y0, x1, y1 = area.bounds
    for _ in range(int(area.area / 2600)):
        p = Point(rnd.uniform(x0, x1), rnd.uniform(y0, y1))
        if area.buffer(-13).contains(p):
            trees.append(p.buffer(rnd.uniform(6, 11), 3))
fill(unary_union(trees), TREE)
fill(bank.intersection(box(0, 0, W, H)).simplify(0.8), GREEN)
fill(water.intersection(box(0, 0, W, H)).simplify(0.8), WATER)

everything = [(streets[LANE], LANE, ROAD, EDGE, 2), (streets[SIDE], SIDE, ROAD, EDGE, 2.5), (list(second.values()), SECOND, ROAD, EDGE, 3), ([main], WIDE, MAIN, MAIN_EDGE, 4)]
# All edges first, so that streets run into one another. The river is in the way of the small ones.
dry = lambda lines, small: [g for line in lines for g in lines_in(line.difference(bank))] if small else lines
for lines, width, _, edge, rim in everything[:3]:
    stroke(dry(lines, width <= SIDE), width + 2 * rim, edge)
stroke([rail], 7, "#a8976f")
stroke([rail], 15, "#a8976f", 'stroke-dasharray="3 15" ')
for lines, width, color, _, _ in everything[:3]:
    stroke(dry(lines, width <= SIDE), width, color)
stroke([main], WIDE + 8, MAIN_EDGE)
stroke([main], WIDE, MAIN)

# --- names

PLACES = [
    # Seen on a phone,
    ("Taman Rawit", 1425, 498, "tree", LEAF, "under"),
    ("Masjid", 1640, 462, "moon", TEAL, "right"),
    ("SDN 3", 1690, 526, "book", PURPLE, "right"),
    ("Warung\nKopi", 1985, 770, "cup", RED, "under"),
    ("Pangkalan Ojek", 1392, 1092, "dot", BLUE, "right"),
    ("Laundry", 1600, 1128, "dot", BLUE, "right"),
    # and also on a wide window:
    ("Pasar Wajan", 1196, 588, "bag", RED, "under"),
    ("Bengkel", 1190, 1136, "dot", BLUE, "right"),
    ("SMP 7", 800, 900, "book", PURPLE, "right"),
    ("Toko Kelontong", 830, 1108, "bag", RED, "right"),
    ("Puskesmas", 2400, 800, "cross", RED, "right"),
    ("Kos Putra", 2390, 930, "dot", BLUE, "right"),
    ("Lapangan Bola", 2620, 846, "tree", LEAF, "under"),
    ("Stasiun Wajan", 2950, 706, "train", BLUE, "right"),
    ("Musala", 3130, 930, "moon", TEAL, "right"),
    ("Apotek", 2400, 1092, "cross", RED, "right"),
    ("Pos Ronda", 2590, 1092, "dot", BLUE, "right"),
    ("Warung Sayur", 3010, 1092, "bag", RED, "right"),
    ("Kelurahan", 560, 760, "dot", BLUE, "right"),
    # and only on a very wide or a tall one.
    ("Pasar Subuh", 120, 690, "bag", RED, "right"),
    ("Taman Baca", 700, 390, "tree", LEAF, "under"),
    ("SMA 2", 1040, 380, "book", PURPLE, "right"),
    ("Masjid", 2700, 420, "moon", TEAL, "right"),
    ("Kedai Es", 2420, 400, "cup", RED, "right"),
    ("Kebun Pisang", 3690, 596, "tree", LEAF, "under"),
    ("SDN 5", 3500, 820, "book", PURPLE, "right"),
    ("Bengkel", 3720, 930, "dot", BLUE, "right"),
]

font = instantiateVariableFont(TTFont(WEB / "font/schibsted-grotesk.woff2"), {"wght": 640})
glyphs, cmap, em = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
number = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
wide_of = lambda text, size: sum(glyphs[cmap[ord(c)]].width for c in text) * size / em
used = {}


# One letter, its shape kept once for all of its kind.
def letter(c, k, x, y, turn=0):
    if c == " ":
        return ""
    used.setdefault(c, f"l{len(used)}")
    rotate = f" rotate({number(math.degrees(turn))})" if turn else ""
    return f'<use href="#{used[c]}" transform="translate({number(x)} {number(y)}){rotate} scale({k:.4f})"/>'


# Letters with an edge around them, so that they can be read over anything.
def write(letters, k, color, halo, width=7):
    marks = "".join(letters)
    out.append(f'<g fill="{halo}" stroke="{halo}" stroke-width="{round(width / k)}" stroke-linejoin="round">{marks}</g><g fill="{color}">{marks}</g>')


# Along a street, with its middle `at` units from the street's start.
def along(text, line, at, size=22, color=INK, halo=ROAD, width=7):
    k = size / em
    s = at - wide_of(text, size) / 2
    d = []
    for c in text:
        w = glyphs[cmap[ord(c)]].width * k
        a, m, b = (line.interpolate(s + t) for t in (0, w / 2, w))
        turn = math.atan2(b.y - a.y, b.x - a.x)
        down = 0.35 * size
        d.append(letter(c, k, m.x - math.cos(turn) * w / 2 - math.sin(turn) * down, m.y - math.sin(turn) * w / 2 + math.cos(turn) * down, turn))
        s += w
    write(d, k, color, halo, width)


def at_x(line, x):
    return line.project(Point(x, min(line.coords, key=lambda p: abs(p[0] - x))[1]))


def flipped(line):
    return LineString(list(line.coords)[::-1])


street = re.sub(r",?\s*(No\.?|Nomor)\s*\S+.*$", "", json.loads((WEB / "menu.json").read_text(encoding="utf-8"))["shop"]["address"])
for x in (520, 1215, 2460, 3080, 3760):
    along(street, main, at_x(main, x), 28, INK, MAIN, 6)
for name, x in [("Jl. Bakwan Raya", 640), ("Jl. Bakwan Raya", 1530), ("Jl. Bakwan Raya", 2460), ("Jl. Bakwan Raya", 3200), ("Jl. Pisang Raja", 700), ("Jl. Pisang Raja", 1500), ("Jl. Pisang Raja", 2800)]:
    along(name, second[name], at_x(second[name], x), 23)
for name, y in [("Jl. Cireng", 860), ("Jl. Cireng", 420), ("Jl. Tahu Isi", 800), ("Jl. Tahu Isi", 460), ("Jl. Risoles", 850), ("Jl. Risoles", 470), ("Jl. Mendoan", 860), ("Jl. Mendoan", 500), ("Jl. Wajan", 850), ("Jl. Wajan", 430)]:
    line = second[name]
    along(name, line, line.project(min((Point(p) for p in line.coords), key=lambda p: abs(p.y - y))), 23)
along("Kali Minyak", river, river.project(Point(2150, 860)), 25, WET, WATER, 1)
along("Kali Minyak", flipped(river), flipped(river).project(Point(2240, 240)), 25, WET, WATER, 1)
# Lanes get their names where there is room for them.
lanes = iter(["Gg. Rawit", "Gg. Tepung", "Gg. Sutil", "Gg. Kresek", "Gg. Serok", "Gg. Cocol", "Gg. Remah", "Gg. Garing", "Gg. Kompor", "Gg. Bumbu", "Gg. Kriuk", "Gg. Sambal", "Gg. Ulek", "Gg. Celemek"] * 3)
named = []
places = unary_union([box(x - 90, y - 18, x + 90, y + 66) if side == "under" else box(x - 18, y - 30, x + 190, y + 30) for _, x, y, _, _, side in PLACES])
for line in sorted(streets[SIDE], key=lambda it: it.centroid.x):
    dry_line = max(lines_in(line.difference(bank)) or [line], key=lambda it: it.length)
    middle = dry_line.interpolate(0.5, normalized=True)
    if dry_line.length < 170 or middle.distance(rail) < 80 or any(middle.distance(p) < 230 for p in named) or middle.buffer(62).intersection(dry_line).intersects(places) or not 120 < middle.x < W - 120:
        continue
    named.append(middle)
    a, b = dry_line.coords[0], dry_line.coords[-1]
    along(next(lanes), dry_line if b[0] > a[0] or abs(b[0] - a[0]) < 30 and b[1] > a[1] else flipped(dry_line), dry_line.length / 2, 18)

SIGNS = {  # drawn in a circle of 15 around (0, 0)
    "moon": '<path d="M4-9A9.500 9.500 0 1 0 8 5 8 8 0 0 1 4-9Z"/>',
    "cross": '<path d="M-3-9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z"/>',
    "tree": '<path d="M0-10 7 1H3L8 6H2V10H-2V6H-8L-3 1H-7Z"/>',
    "cup": '<path d="M-8-6H5V-4H8Q10-4 10-1 10 3 5 3 4 7 0 7H-3Q-8 7-8 2ZM5-2V1Q8 1 8-1 8-2 7-2Z"/>',
    "train": '<path fill-rule="evenodd" d="M-7-9H7V6H4L7 10H4L2 7H-2L-4 10H-7L-4 6H-7ZM-4-6V-1H4V-6Z"/>',
    "book": '<path d="M-10-6Q-5-9-1-6V7Q-5 4-10 7ZM10-6Q5-9 1-6V7Q5 4 10 7Z"/>',
    "bag": '<path fill-rule="evenodd" d="M-8-4H-4Q-4-10 0-10T4-4H8L7 9H-7ZM-2-4H2Q2-8 0-8T-2-4Z"/>',
    "dot": '<circle r="5"/>',
}


# A place: its sign, and its name in one or two lines right of it or under it. Returns the box around it: left, top, right, bottom.
def place(text, x, y, sign, color, side, size=24):
    reach = [x - 17, y - 17, x + 17, y + 17]
    out.append(f'<g transform="translate({x} {y})"><circle r="17" fill="{PAPER}"/><circle r="15" fill="{color}"/><g fill="{PAPER}">{SIGNS[sign]}</g></g>')
    k, d = size / em, []
    lines = text.split("\n")
    for n, line in enumerate(lines):
        w = wide_of(line, size)
        at = x + 24 if side == "right" else x - w / 2
        base = y + 0.35 * size + (n - (len(lines) - 1) / 2) * size * 1.08 if side != "under" else y + 17 + size * (0.9 + n * 1.08)
        reach = [min(reach[0], at), min(reach[1], base - size), max(reach[2], at + w), max(reach[3], base + 0.3 * size)]
        for c in line:
            d.append(letter(c, k, at, base))
            at += glyphs[cmap[ord(c)]].width * k
    write(d, k, color, PAPER)
    edge = 5  # the paper around the letters
    return [math.floor(reach[0]) - edge, math.floor(reach[1]) - edge, math.ceil(reach[2]) + edge, math.ceil(reach[3]) + edge]


# Writes what was drawn since the last time as a picture.
def save(name):
    shapes = []
    for c, ident in used.items():
        pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v)))
        glyphs[cmap[ord(c)]].draw(TransformPen(pen, (1, 0, 0, -1, 0, 0)))
        shapes.append(f'<path id="{ident}" d="{pen.getCommands()}"/>')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{"".join(shapes)}</defs>{"".join(out)}</svg>\n'
    (WEB / "img" / name).write_text(svg, encoding="utf-8")
    print(name, len(svg), "bytes")
    out.clear()
    used.clear()


save("peta.svg")
rows = []
for n, it in enumerate(PLACES):
    left, top, right, bottom = place(*it)
    out.append(f'<view id="p{n}" viewBox="{left} {top} {right - left} {bottom - top}"/>')
    rows.append(f'  {{ id: "p{n}", x: {it[1]}, y: {it[2]}, left: {left - it[1]}, top: {top - it[2]}, w: {right - left}, h: {bottom - top} }}, // {it[0].replace(chr(10), " ")}\n')
save("tempat.svg")
(WEB / "places.js").write_text(f"""// Written by make/peta.py. Change it there.
// The places on the ending's map: where the sign of each stands on it, and the part of img/tempat.svg that shows it (`id`),
// `left` and `top` counted from that sign.
export const PLACES = [
{"".join(rows)}];
""", encoding="utf-8")
