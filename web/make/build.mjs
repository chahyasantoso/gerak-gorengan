// Run after a change in menu.json: node web/make/build.mjs
// Writes menu.js (what the site's own scripts read) and the plain page in index.html.
import { readFileSync, writeFileSync } from "node:fs";

const file = (name) => new URL(`../${name}`, import.meta.url);
const menu = JSON.parse(readFileSync(file("menu.json"), "utf8"));
writeFileSync(file("menu.js"), `// Written by make/build.mjs from menu.json. Change it there.\nexport const MENU = ${JSON.stringify(menu, null, 2)};\n`);
const { render } = await import("./render.js"); // reads the menu.js just written
writeFileSync(file("index.html"), render(readFileSync(file("index.html"), "utf8"), menu));
