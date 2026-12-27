// An order page in a document of its own: opened by its link, or loaded again. Another order page may lie over it.
import { makeFrame } from "./frame.js";
import { mount } from "./mount.js";
import { isSheet } from "./paths.js";
import { createSheets } from "./sheets.js";
import { createStack } from "./stack.js";

const base = location.pathname;
const page = document.getElementById("page");
const stack = createStack({ base, shows: (path) => path !== base && isSheet(path), show: (over, ms) => sheets.set(over, ms) });
const sheets = createSheets(document.body, {
  calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
  on: {
    leave: () => stack.close(),
    go: stack.go,
    cover(on) {
      page.inert = on;
      if (!on) view.refresh();
    },
  },
});
const frame = makeFrame(page, stack.leave);
const view = mount(frame.host, base, {
  go: stack.go,
  tell(says) {
    sheets.tellOwn(says);
    if (says.tint) document.body.style.background = says.tint; // also behind the page's ends, when it is pulled past them
  },
});
frame.until(view.ready);
await view.ready;
stack.start();
