// The still of the full heaps (PULL.pile in site/content.js): the page at the heaps' rest after the
// rain, everything but the heaps hidden, the heaps' own px from PULL.pile's box drawn at its `res`,
// on a transparent background. The page is served from the repository root on port 8777.
// node work/s4/pile_still.mjs <out.png>
// Then: python -I -c "from PIL import Image; Image.open('<out.png>').save('site/img/pile.webp', quality=88, method=6)"
import { createRequire } from "node:module";
import { PULL } from "../../site/content.js";

const [out] = process.argv.slice(2);
const { chromium } = createRequire("C:/Data/dev/gerak/package.json")("playwright-core");
const { left, top, w, h, res } = PULL.pile;
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: res });
await page.goto("http://127.0.0.1:8777/site/index.html", { waitUntil: "networkidle" });
await page.mouse.move(w - 4, 4);
// The heaps' rest (v 1440 of the 1840-long track), then the rain and its last drop's settling.
await page.evaluate(() => {
  const max = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo(0, Math.round((max * 1440) / 1840));
});
await page.waitForTimeout(8000);
await page.addStyleTag({
  content: `
    html, body, .stage { background: transparent !important; }
    #cam { transform: translate(${-left}px, ${-top}px) !important; }
    .s3 { overflow: visible !important; }
    #heaps { clip-path: none !important; background: none !important; }
    #cam > :not(#s3), #market, #cart, .card, .pile,
    .copy, .chrome, .dots, .flies { visibility: hidden !important; }
  `,
});
await page.waitForTimeout(300);
await page.screenshot({ path: out, omitBackground: true });
await browser.close();
