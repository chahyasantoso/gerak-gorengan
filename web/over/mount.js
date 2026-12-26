// Puts one of the order pages (../order/view.js, ../pesanan/view.js) into an element: over another page, or alone in its own
// document (alone.js). It lives in a shadow root, so that its styles and those of the page around it do not meet.
import { orderView } from "../order/view.js";
import { listView } from "../pesanan/view.js";
import { button, make } from "../shared/dom.js";
import { followLinks } from "./links.js";
import { orderIn } from "./paths.js";

const SHARED = ["/shared/base.css", "/shared/food.css", "/over/page.css"];

function style(root, href) {
  const link = make("link", "", root);
  Object.assign(link, { rel: "stylesheet", href });
  return new Promise((resolve) => (link.onload = link.onerror = resolve));
}

// `on.leave()` is the X, `on.go(path)` a link, `on.tell({ title, tint })` what the browser shows of the page. Returns
// `{ ready, refresh, focus, close }`; `ready` resolves when the page can be seen.
export function mount(host, path, on) {
  const id = orderIn(path);
  const root = host.attachShadow({ mode: "open" });
  const styled = [...SHARED, id ? "/order/order.css" : "/pesanan/pesanan.css"].map((href) => style(root, href));
  const ending = new AbortController();
  const page = make("div", "page", root);
  followLinks(root, () => true, on.go);

  const top = make("header", "top", page);
  make("a", "mark", top, "gorengan.").href = "/";
  const close = button("", "close", page, on.leave);
  close.ariaLabel = "Tutup";
  close.title = "Tutup";

  let view = null;
  const ready = Promise.all(styled).then(() => {
    if (ending.signal.aborted) return;
    view = id ? orderView({ page, top, id, on, signal: ending.signal }) : listView({ page, on, signal: ending.signal });
    return view.ready;
  });
  return {
    ready,
    refresh: () => view?.refresh(),
    focus: () => close.focus({ preventScroll: true }),
    close: () => ending.abort(),
  };
}
