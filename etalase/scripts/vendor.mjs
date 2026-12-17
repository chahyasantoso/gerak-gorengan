// Copies the browser files the page needs into etalase/vendor/:
// gerak's compiled modules (core, moves, dom, three) from node_modules/gerak/dist, and
// three.js's Draco decoder. Run from the repo root after `npm install`:
//   node etalase/scripts/vendor.mjs
import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const out = join(here, "..", "vendor");
const dist = join(root, "node_modules", "gerak", "dist");

rmSync(join(out, "gerak"), { recursive: true, force: true });
const copyJs = (from, to) => {
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    const src = join(from, name);
    if (statSync(src).isDirectory()) copyJs(src, join(to, name));
    else if (name.endsWith(".js")) cpSync(src, join(to, name));
  }
};
for (const part of ["core", "moves", "dom", "three"]) copyJs(join(dist, part), join(out, "gerak", part));
console.log("vendor: gerak core, moves, dom, three");
