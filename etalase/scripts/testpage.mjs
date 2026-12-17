// Makes a self-contained copy of the page for a test host that serves only text, web and
// image files: the models and the light map go in as base64 JSON next to the page.
//   node etalase/scripts/testpage.mjs <out-folder>
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, "..");
const models = join(site, "..", "models");
const out = process.argv[2];
if (!out) throw new Error("usage: node etalase/scripts/testpage.mjs <out-folder>");

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "models"), { recursive: true });
for (const part of ["styles.css", "src", "vendor", "poster"]) cpSync(join(site, part), join(out, part), { recursive: true });
const html = readFileSync(join(site, "index.html"), "utf8").replace(
  '<html lang="id">',
  '<html lang="id" data-packed="1" data-models="models/">',
);
writeFileSync(join(out, "index.html"), html);
let bytes = 0;
for (const name of readdirSync(models)) {
  if (!/\.(glb|hdr|json)$/.test(name)) continue;
  const data = readFileSync(join(models, name));
  bytes += data.length;
  writeFileSync(join(out, "models", `${name}.json`), JSON.stringify({ data: data.toString("base64") }));
}
console.log(`test page in ${out}, models ${(bytes / 1024).toFixed(0)} KB`);
