# Draws the map of the ending, img/peta.svg: the neighbourhood from above, flat, in the site's colors. The cart parks on it
# by itself (mampir.js), so it is not in the picture. Its size, its main street and the cart's place are in TOWN in
# content.js; keep them the same here. The names are drawn as shapes, since a picture cannot use the page's fonts.
# Needs: pip install fonttools brotli. Run: python web/make/peta.py
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

WEB = Path(__file__).resolve().parent.parent
W, H = 3000, 1300
STREET = 800  # the middle of the main street, where the cart drives
MAIN = 96  # and how wide it is

INK, PAPER, LIME, RED = "#17120c", "#fffdf4", "#c9f20a", "#e5200f"
BLUE, YELLOW, PINK = "#1f2bff", "#ffd000", "#ff5fa8"
PURPLE, TEAL, NAVY, PALE = "#6a1bd6", "#007d6d", "#12106b", "#ffb3d4"

font = instantiateVariableFont(TTFont(WEB / "font/anybody.woff2"), {"wdth": 78})
glyphs, cmap, em = font.getGlyphSet(), font.getBestCmap(), font["head"].unitsPerEm
out = []


def shape(points, color):
    out.append(f'<path fill="{color}" d="M{"L".join(f"{x} {y}" for x, y in points)}Z"/>')


def street(d, width, color=PAPER):
    out.append(f'<path fill="none" stroke="{color}" stroke-width="{width}" d="{d}"/>')


def dot(x, y, r, color):
    out.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}"/>')


# A name with its middle at (x, y); each line of it is `size` high.
def name(text, x, y, size, color, turn=0):
    d = []
    lines = text.split("\n")
    for n, line in enumerate(lines):
        k = size / em
        wide = sum(glyphs[cmap[ord(c)]].width for c in line) * k
        at, base = -wide / 2, (n - (len(lines) - 1) / 2) * size * 0.92 + 0.34 * size
        for c in line:
            glyph = glyphs[cmap[ord(c)]]
            pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
            glyph.draw(TransformPen(pen, (k, 0, 0, -k, at, base)))
            d.append(pen.getCommands())
            at += glyph.width * k
    out.append(f'<path fill="{color}" transform="translate({x} {y}) rotate({turn})" d="{"".join(d)}"/>')


# The river, under every street.
street("M1900 -20C1840 180 2010 330 1960 520S1790 760 1850 940S2010 1180 1960 1320", 92, BLUE)

# Above the main street, from left to right.
shape([(-10, 470), (196, 452), (214, 716), (-10, 716)], TEAL)
name("KEBUN\nPISANG", 100, 590, 40, LIME)
shape([(-10, 150), (168, 132), (190, 398), (-10, 418)], PURPLE)
shape([(268, 446), (520, 424), (520, 716), (290, 716)], YELLOW)
name("SD\nNEGERI", 404, 580, 46, INK)
shape([(244, 126), (520, 100), (520, 368), (264, 390)], BLUE)
shape([(588, 420), (690, 412), (690, 716), (588, 716)], NAVY)
name("KOS PUTRA", 640, 566, 34, YELLOW, -90)
shape([(588, 96), (884, 70), (902, 338), (588, 364)], TEAL)
name("SAWAH", 742, 216, 52, LIME, -5)
shape([(746, 408), (912, 392), (934, 716), (746, 716)], PURPLE)
name("POS\nRONDA", 838, 560, 40, YELLOW)
shape([(1006, 384), (1290, 358), (1312, 716), (1028, 716)], PALE)
name("LAPANGAN", 1158, 446, 40, INK, -5)
shape([(980, 62), (1268, 36), (1286, 302), (998, 330)], RED)
name("PASAR", 1132, 182, 62, LIME, -5)
shape([(1384, 350), (1560, 334), (1572, 520), (1396, 536)], BLUE)
name("MASJID", 1482, 488, 38, PAPER, -5)
shape([(1400, 592), (1576, 576), (1586, 716), (1408, 716)], YELLOW)
name("PANGKALAN\nOJEK", 1494, 652, 29, INK)
shape([(1360, 28), (1560, 10), (1574, 278), (1378, 296)], PURPLE)
shape([(1642, 326), (1800, 312), (1836, 420), (1816, 600), (1770, 716), (1660, 716)], TEAL)
name("WARUNG\nKOPI", 1734, 536, 36, PALE)
shape([(1634, 4), (1770, -8), (1784, 160), (1800, 256), (1648, 270)], YELLOW)
shape([(2076, 300), (2330, 278), (2350, 716), (1990, 716), (2064, 520)], LIME)
name("LAPANGAN\nBOLA", 2212, 520, 48, INK)
shape([(2024, -10), (2320, -10), (2326, 222), (2060, 246)], RED)
shape([(2412, 270), (2690, 246), (2710, 716), (2432, 716)], NAVY)

shape([(2436, -10), (2690, -10), (2690, 176), (2436, 196)], YELLOW)
name("GANG\nBUNTU", 2560, 92, 44, INK, -4)
shape([(2752, 240), (3010, 220), (3010, 716), (2772, 716)], RED)
name("STASIUN", 2890, 560, 48, YELLOW, -4)
shape([(2744, -10), (3010, -10), (3010, 150), (2752, 172)], TEAL)

# Below it.
shape([(-10, 884), (240, 884), (256, 1092), (-10, 1110)], YELLOW)
name("BENGKEL", 118, 990, 42, INK)
shape([(316, 884), (630, 884), (630, 1064), (332, 1086)], RED)
name("RUMAH BU RT", 474, 972, 38, LIME)
shape([(700, 884), (936, 884), (952, 1040), (700, 1058)], BLUE)
name("LAUNDRY", 824, 966, 40, YELLOW)
shape([(1040, 884), (1322, 884), (1336, 1012), (1052, 1032)], TEAL)
name("KUCING GALAK", 1188, 956, 33, PALE)
shape([(1424, 884), (1740, 884), (1762, 980), (1434, 1004)], PURPLE)
name("SEKOLAH BALET", 1590, 940, 31, YELLOW)
shape([(1930, 884), (2340, 884), (2340, 1060), (1986, 1086)], YELLOW)
name("PEMANCINGAN", 2140, 974, 42, INK)
shape([(2420, 884), (2700, 884), (2700, 1036), (2430, 1054)], TEAL)
name("PUSKESMAS", 2562, 962, 40, PALE)
shape([(2776, 884), (3010, 884), (3010, 1010), (2776, 1030)], PURPLE)
for x, y, wide, tall, color in [(-10, 1170, 300, 150, PURPLE), (356, 1146, 280, 180, PALE), (706, 1118, 260, 200, NAVY), (1064, 1092, 290, 220, YELLOW), (1448, 1064, 330, 250, RED), (2020, 1146, 320, 180, NAVY), (2436, 1114, 264, 200, PURPLE), (2776, 1090, 240, 220, BLUE)]:
    shape([(x, y), (x + wide, y - 24), (x + wide, y + tall), (x, y + tall)], color)

# The side streets, between the blocks.
for d in [
    "M-20 445L520 396L1300 330L1900 282L3020 198",
    "M194 -20L242 440L262 820",
    "M552 -20V820",
    "M718 390V820",
    "M930 -20L960 350L984 820",
    "M1312 0L1338 330L1364 820",
    "M1590 -20L1606 300L1622 820",
    "M2368 -20V262L2392 820",
    "M-20 1140L700 1086L1380 1034L1800 1004L1960 1118L3020 1046",
    "M284 780L300 1320",
    "M664 780V1320",
    "M990 780L1022 1070V1320",
    "M1376 780L1402 1040V1320",
    "M2380 780V1320",
    "M2720 -20V262L2742 820",
    "M2738 780V1320",
]:
    street(d, 26)

# Trees, a dome and a ball.
for x, y, r in [(1062, 520, 21), (1104, 556, 27), (1056, 600, 23), (1262, 520, 25), (1284, 572, 19), (2050, 662, 24), (2090, 618, 18), (2322, 330, 22)]:
    dot(x, y, r, TEAL)
dot(1478, 412, 17, YELLOW)
dot(2212, 402, 13, PAPER)

# The main street, over the river.
street(f"M-20 {STREET}H{W + 20}", MAIN)

svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><path fill="{PINK}" d="M0 0H{W}V{H}H0Z"/>{"".join(out)}</svg>\n'
(WEB / "img/peta.svg").write_text(svg, encoding="utf-8")
print(len(svg), "bytes")
