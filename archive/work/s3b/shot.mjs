// Full-size screenshots of a page at several viewports.
// node shot.mjs <url> <out prefix> <w>x<h>[@dpr] [<w>x<h>[@dpr] ...]
// playwright-core comes with gerak (C:\Data\dev\gerak), not with this repo.
import { createRequire } from "node:module";
const { chromium } = createRequire("C:/Data/dev/gerak/package.json")("playwright-core");

const [url, prefix, ...sizes] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const size of sizes) {
  const [wh, dpr = "1"] = size.split("@");
  const [width, height] = wh.split("x").map(Number);
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(dpr) });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const file = `${prefix}-${wh}.png`;
  await page.screenshot({ path: file });
  console.log(file, errors.length ? `errors: ${errors.join(" | ")}` : "no errors");
  await page.close();
}
await browser.close();
